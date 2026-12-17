//! Internet tunnel prototype for the LAN duel. The LAN protocol (and its Noise
//! encryption) runs unchanged on 127.0.0.1; iroh carries those bytes between
//! two machines on different networks: hole-punched when possible, relayed
//! through n0's public relays otherwise.
//!
//!   host machine:  iroh-tunnel host <LAN_PORT>          -> prints a ticket
//!   guest machine: iroh-tunnel join <TICKET> <LOCAL_PORT>
//!
//! The guest then joins `127.0.0.1:<LOCAL_PORT>/<code>` instead of the host IP.
use anyhow::{bail, Context, Result};
use iroh::endpoint::{presets, Connection};
use iroh::{Endpoint, EndpointId};
use std::time::Duration;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};

const ALPN: &[u8] = b"meme-duel/tunnel/0";
// The guest speaks first on every stream so the host's accept_bi wakes even
// if the LAN protocol would have waited for the server.
const HELLO: u8 = 0x4d;
const USAGE: &str = "iroh-tunnel host <LAN_PORT> | join <TICKET> <LOCAL_PORT>";

#[tokio::main]
async fn main() -> Result<()> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.iter().map(String::as_str).collect::<Vec<_>>()[..] {
        ["host", port] => host(port.parse().context(USAGE)?).await,
        ["join", ticket, port] => join(ticket.parse().context("bad ticket")?, port.parse().context(USAGE)?).await,
        _ => bail!(USAGE),
    }
}

async fn host(lan_port: u16) -> Result<()> {
    let ep = Endpoint::builder(presets::N0).alpns(vec![ALPN.to_vec()]).bind().await?;
    ep.online().await;
    println!("ticket: {}", ep.id());
    while let Some(incoming) = ep.accept().await {
        let Ok(accepting) = incoming.accept() else { continue };
        tokio::spawn(async move {
            let conn = match accepting.await {
                Ok(c) => c,
                Err(e) => return eprintln!("handshake failed: {e:#}"),
            };
            println!("peer connected");
            tokio::spawn(report(conn.clone()));
            while let Ok((send, mut recv)) = conn.accept_bi().await {
                tokio::spawn(async move {
                    if recv.read_u8().await.ok() != Some(HELLO) {
                        return;
                    }
                    match TcpStream::connect(("127.0.0.1", lan_port)).await {
                        Ok(tcp) => pipe(tcp, send, recv).await,
                        Err(e) => eprintln!("LAN room not reachable on {lan_port}: {e}"),
                    }
                });
            }
            println!("peer left");
        });
    }
    Ok(())
}

async fn join(ticket: EndpointId, local_port: u16) -> Result<()> {
    let ep = Endpoint::bind(presets::N0).await?;
    // Dial before listening: discovery and hole punching must not eat the LAN
    // handshake's 3 s deadline (arena/lan/src/wire.rs TIMEOUT).
    let mut conn = dial(&ep, ticket).await?;
    let listener = TcpListener::bind(("127.0.0.1", local_port)).await?;
    println!("listening on 127.0.0.1:{}", listener.local_addr()?.port());
    loop {
        let (tcp, _) = listener.accept().await?;
        // One iroh connection serves every LAN reconnect; redial only if it died.
        // Any failure here drops this TCP attempt but keeps the listener, so the
        // LAN guest's own retry can come back.
        let streams = match open(&conn).await {
            Ok(s) => s,
            Err(_) => match dial(&ep, ticket).await {
                Ok(c) => {
                    conn = c;
                    match open(&conn).await {
                        Ok(s) => s,
                        Err(e) => {
                            eprintln!("could not open stream: {e:#}");
                            continue;
                        }
                    }
                }
                Err(e) => {
                    eprintln!("could not reach host: {e:#}");
                    continue;
                }
            },
        };
        tokio::spawn(pipe(tcp, streams.0, streams.1));
    }
}

async fn dial(ep: &Endpoint, ticket: EndpointId) -> Result<Connection> {
    let c = ep.connect(ticket, ALPN).await?;
    println!("connected to host");
    tokio::spawn(report(c.clone()));
    Ok(c)
}

async fn open(conn: &Connection) -> Result<(iroh::endpoint::SendStream, iroh::endpoint::RecvStream)> {
    let (mut send, recv) = conn.open_bi().await?;
    send.write_u8(HELLO).await?;
    Ok((send, recv))
}

async fn pipe(tcp: TcpStream, mut send: iroh::endpoint::SendStream, mut recv: iroh::endpoint::RecvStream) {
    let (mut r, mut w) = tcp.into_split();
    let up = async {
        let _ = tokio::io::copy(&mut r, &mut send).await;
        let _ = send.finish();
    };
    let down = async {
        let _ = tokio::io::copy(&mut recv, &mut w).await;
        let _ = w.shutdown().await;
    };
    tokio::join!(up, down);
}

/// Prints the selected path whenever its kind changes, plus RTT every 10 s:
/// the numbers the two-network test needs.
async fn report(conn: Connection) {
    let mut last = "";
    let mut tick = tokio::time::interval(Duration::from_secs(1));
    let mut n = 0u32;
    while conn.close_reason().is_none() {
        tick.tick().await;
        let paths = conn.paths();
        let Some(p) = paths.iter().find(|p| p.is_selected()) else { continue };
        let kind = if p.is_relay() { "relay" } else { "direct" };
        if kind != last || n % 10 == 0 {
            println!("path: {kind} rtt={}ms", p.rtt().as_millis());
            last = kind;
        }
        n += 1;
    }
}
