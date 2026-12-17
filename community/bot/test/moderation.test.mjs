import test from 'node:test';
import assert from 'node:assert/strict';
import { MessageFlags, PermissionFlagsBits as P, Routes } from 'discord.js';
import { checkInbox, commands, handle } from '../moderation.mjs';

const guild = '1583004490683129859', alerts = '1583009461184757881';
const moderator = '1583008298083291166', bot = '1583013739047944252';
const owner = '1000000000000000001', caller = '1000000000000000002';
const other = '1000000000000000003', room = '1000000000000000004';
const message = '1000000000000000005', managed = '1000000000000000006';
const url = 'https://discord.com/channels/' + guild + '/' + room;
const rights = P.ViewChannel | P.SendMessages;
const rule = (id, type, allow = 0n, deny = 0n) => ({ id, type, allow: String(allow), deny: String(deny) });
const reason = 'secret detail';
let time = 1_000_000;
test.beforeEach(t => {
  time += 200_000;
  t.mock.method(Date, 'now', () => time);
});

function fixture(commandName = 'report', args = {}) {
  const reads = [], writes = [], replies = [];
  const server = { id: guild, owner_id: owner, roles: [
    { id: guild, permissions: String(rights) },
    { id: moderator, name: 'Moderator', managed: false, permissions: '0' },
    { id: managed, managed: true, tags: { bot_id: bot }, permissions: '0' },
    { id: other, name: 'Moderator', managed: false, permissions: String(P.Administrator) },
  ] };
  const botMember = { user: { id: bot }, roles: [managed] };
  const member = { user: { id: caller }, roles: [] };
  const rules = [rule(guild, 0, 0n, rights), rule(moderator, 0, rights), rule(bot, 1, rights)];
  const channel = { id: alerts, guild_id: guild, type: 0, name: 'mod-alerts', permission_overwrites: rules };
  const rest = {
    async get(route) {
      reads.push(route);
      if (route === Routes.guild(guild)) return server;
      if (route === Routes.guildMember(guild, bot)) return botMember;
      if (route === Routes.guildMember(guild, caller)) return member;
      if (route === Routes.channel(alerts)) return channel;
      throw Error('Unexpected read');
    },
    async post(route, { body }) {
      writes.push({ route, body });
      return { id: message, channel_id: alerts };
    },
  };
  const options = { reason, ...args };
  const i = {
    commandName, id: '1000000000000000010', guildId: guild, guild: { id: guild, ownerId: caller },
    channelId: room, locale: 'en-US', user: { id: caller }, client: { user: { id: bot }, rest },
    member: { roles: { cache: new Map([[moderator, {}]]) } },
    options: { getString: k => options[k] ?? null, getChannel: k => options[k] ?? null },
    async reply(payload) { replies.push(payload); },
    async deferReply(payload) { replies.push(payload); },
    async editReply(payload) { replies.push(payload); },
  };
  return { i, server, botMember, member, rules, channel, rest, reads, writes, replies };
}

async function run(f) {
  assert.equal(await handle(f.i), true);
  assert.equal(f.replies[0].flags, MessageFlags.Ephemeral);
  const response = f.replies.at(-1);
  assert.deepEqual(response.allowedMentions, { parse: [] });
  assert.doesNotMatch(response.content, /secret detail|@everyone|@here/);
  assert.ok(response.content.length < 2000);
  return response.content;
}

test('only handles report and mod in the configured guild with the expected bot', async () => {
  assert.deepEqual(commands.map(c => c.name), ['report', 'mod']);
  const f = fixture('duel');
  assert.equal(await handle(f.i), false);
  assert.equal(f.replies.length, 0);
  for (const patch of [{ guildId: null }, { guildId: other }, { guild: { id: other } },
    { user: { id: caller, bot: true } }, { client: { user: { id: other } } }]) {
    const x = fixture();
    Object.assign(x.i, patch);
    await run(x);
    assert.deepEqual([x.reads, x.writes], [[], []]);
  }
});

test('private receipt, exact destination, no pings, no message reads, neutralized formatting', async () => {
  const f = fixture('report', { link: url + '/' + message, reason: reason + '\n\x60\x60\x60 @everyone @here <@' + other + '> \u202e' });
  f.i.locale = 'vi';
  assert.match(await run(f), /Đã chuyển riêng/);
  assert.deepEqual(f.reads, [Routes.guild(guild), Routes.guildMember(guild, bot), Routes.channel(alerts)]);
  assert.equal(f.writes.length, 1);
  const [{ route, body }] = f.writes;
  assert.equal(route, '/channels/' + alerts + '/messages');
  assert.deepEqual(body.allowed_mentions, { parse: [], replied_user: false });
  assert.equal(body.flags, MessageFlags.SuppressEmbeds);
  assert.ok(body.enforce_nonce && body.nonce === f.i.id);
  assert.ok(body.content.includes(url + '/' + message) && body.content.includes(caller));
  assert.match(body.content, /secret detail/);
  assert.doesNotMatch(body.content, /@|\u202e/);
  assert.equal(body.content.match(/\x60\x60\x60/g).length, 2);
});

test('current channel, selected channel and canonical channel link work with a managed bot role', async () => {
  for (const args of [{}, { channel: { id: room, guildId: guild } }, { link: url.replace('discord.com', 'ptb.discord.com') }]) {
    time += 200_000;
    const f = fixture('report', args);
    if (args.channel || args.link) f.i.channelId = other;
    f.rules[2] = rule(managed, 0, rights);
    assert.match(await run(f), /Sent privately/);
    assert.ok(f.writes[0].body.content.includes('<' + url + '>'));
  }
});

test('invalid reasons, ambiguous targets, external URLs, DMs and malformed snowflakes never trigger reads', async () => {
  const channel = { id: room, guildId: guild };
  for (const args of [
    { reason: '  ' }, { reason: '\u200B\u200B\u200B' }, { reason: 'x'.repeat(501) },
    { channel: { id: room, guildId: other } }, { link: url, channel },
    ...[url.replace(guild, other), url.replace(guild, '@me'), url.replace('discord.com', 'discord.com.evil.org'),
      url.replace('https:', 'http:'), url + '?x', url + '/1', url + '/99999999999999999999',
      url + '/../../' + other, url + '/%23', url + '#foo', url + '\n@everyone'].map(link => ({ link })),
  ]) {
    const f = fixture('report', args);
    assert.match(await run(f), /Enter a reason/);
    assert.deepEqual([f.reads, f.writes], [[], []]);
  }
});

test('inbox audit checks metadata only and detects unnecessary history access', async () => {
  const f = fixture();
  assert.equal(await checkInbox(f.rest), true);
  assert.deepEqual(f.reads, [Routes.guild(guild), Routes.guildMember(guild, bot), Routes.channel(alerts)]);
  f.rules[2] = rule(bot, 1, rights | P.ReadMessageHistory);
  assert.equal(await checkInbox(f.rest), false);
  assert.deepEqual(f.writes, []);
});

test('fail closed on unsafe channel, incomplete permissions, public access or a missing bot grant', async () => {
  for (const change of [
    f => f.channel.id = other, f => f.channel.guild_id = other, f => f.channel.type = 5,
    f => f.channel.name = 'general', f => delete f.channel.permission_overwrites,
    f => f.rules.shift(), f => f.rules[0] = rule(guild, 0), f => f.rules[0] = rule(guild, 0, P.ViewChannel),
    f => f.rules.push(rule(guild, 0)), f => f.rules.push(rule(other, 0, P.ViewChannel)),
    f => f.rules.push(rule(other, 1, P.ViewChannel)), f => f.rules.push(rule(moderator, 1, rights)),
    f => f.rules.push(rule(other, 3, rights)), f => f.rules.push({ id: other, type: 0, deny: '0' }),
    f => f.rules.pop(), f => f.rules[2] = rule(bot, 1, P.ViewChannel),
    f => f.rules[2] = rule(bot, 1, P.SendMessages),
    f => { f.rules.push(rule(managed, 0, rights)); f.rules[2] = rule(bot, 1, 0n, P.ViewChannel); },
    f => f.server.id = other, f => f.server.roles[0].permissions = String(P.Administrator),
    f => f.botMember.roles.push(other), f => f.botMember.user.id = other,
    f => { f.server.roles[2].tags.bot_id = other; f.rules[2] = rule(managed, 0, rights); },
    f => f.rest.get = async () => { throw Error(reason); },
  ]) {
    time += 200_000;
    const f = fixture();
    change(f);
    assert.match(await run(f), /Unable to confirm/, String(change));
    assert.deepEqual(f.writes, [], String(change));
  }
});

test('concurrent reports and cross-channel retries are limited, permissions checked again after expiry', async () => {
  const a = fixture(), b = fixture();
  b.i.user.id = other;
  const [ok, wait] = await Promise.all([run(a), run(b)]);
  assert.match(ok, /Sent privately/);
  assert.match(wait, /Try again/);
  assert.deepEqual(b.reads, []);
  time += 6000;
  const retry = fixture();
  retry.i.channelId = other;
  assert.match(await run(retry), /114 seconds/);
  const different = fixture();
  different.i.user.id = other;
  assert.match(await run(different), /Sent privately/);
  time += 120_000;
  a.replies.length = 0;
  a.rules.shift();
  assert.match(await run(a), /Unable to confirm/);
  assert.equal(a.writes.length, 1);
  assert.equal(a.reads.filter(route => route === Routes.channel(alerts)).length, 2);
});

test('unknown delivery, failed defer and failed private acknowledgement never cause a second send', async () => {
  const f = fixture();
  f.i.deferReply = async () => { throw Error(reason); };
  await handle(f.i);
  assert.deepEqual([f.reads, f.writes, f.replies], [[], [], []]);
  time += 6000;
  const x = fixture();
  x.rest.post = async route => { x.writes.push(route); throw Error(reason); };
  assert.match(await run(x), /Unable to confirm/);
  assert.deepEqual(x.writes, [Routes.channelMessages(alerts)]);
  time += 6000;
  assert.match(await run(fixture()), /Try again/);
  time += 120_000;
  const y = fixture();
  y.i.editReply = async () => { throw Error('Expired'); };
  await assert.rejects(handle(y.i), /Expired/);
  assert.equal(y.writes.length, 1);
  assert.match(await run(fixture()), /Try again/);
});

test('/mod denies stale roles, name matches, admins and wrong identities without disclosing the inbox', async () => {
  for (const change of [
    f => f.member.roles.push(other),
    f => { f.member.roles.push(moderator); f.server.roles[1].managed = true; },
    f => { f.member.roles.push(moderator); f.member.user.id = other; },
    f => { f.member.roles.push(moderator); f.server.roles.splice(1, 1); },
    () => {},
  ]) {
    const f = fixture('mod');
    change(f);
    const answer = await run(f);
    assert.doesNotMatch(answer, /mod-alerts|Reviewing|Resolved/);
    assert.match(answer, /Only the server owner|Unable to confirm/);
    assert.ok(!f.reads.includes(Routes.channel(alerts)));
    assert.deepEqual(f.writes, []);
  }
});

test('/mod reports live status and manual steps only to the owner and confirmed Moderator', async () => {
  for (const isOwner of [true, false]) {
    const f = fixture('mod');
    if (isOwner) f.i.user.id = owner;
    else f.member.roles.push(moderator);
    const result = await run(f);
    assert.match(result, /ready/);
    assert.match(result, /Reviewing/);
    assert.match(result, /Resolved/);
    assert.equal(f.reads.includes(Routes.guildMember(guild, caller)), !isOwner);
    f.i.locale = 'vi';
    f.replies.length = 0;
    f.rules.push(rule(other, 1, P.ViewChannel));
    assert.match(await run(f), /Tạm dừng/);
    assert.deepEqual(f.writes, []);
  }
});
