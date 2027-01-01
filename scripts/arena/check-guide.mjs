// Validate the same offline pages used in the Windows archive and the separate browser guide.
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {existsSync, mkdirSync, readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
const dir=resolve(process.argv[2]??join(root,'arena/out/guide'));
const out=resolve(process.argv[3]??join(root,'arena/out/audit',dir.endsWith('guide')?'guide':'player-guide'));
mkdirSync(out,{recursive:true});
const executablePath=[process.env.MEME_CHROMIUM,chromium.executablePath(),'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&existsSync(p));
const browser=await chromium.launch({executablePath,headless:true});
const errors=[];
const config=name=>JSON.parse(readFileSync(join(root,'arena','data',name+'.json'),'utf8'));
const spec=config('illustrations'),motion=config('portraits'),requests=config('art-inbox').rows;
const ruled=new Set(readFileSync(join(root,'arena/data/effects.jsonl'),'utf8').trimEnd().split('\n').map(l=>JSON.parse(l).code));
const available=config('source').cards.filter(c=>!c.held&&ruled.has(c.code));
const active=available.filter(c=>spec[c.code]?.mode!=='pending');
const pending=requests.filter(r=>r.category==='missing'&&ruled.has(r.code));
assert.equal(available.length,881);
assert.equal(active.length+pending.length,available.length);
for(const c of pending)assert.equal(spec[c.code]?.mode,'pending',c.code);
const queryCounts={
    'Kẻ Nhảy Múa':5,'ke nhay mua':5,'Vũ Công Người Brazil':5,'tay trai ke nhay mua':1,
    ...Object.fromEntries(Object.entries(config("print-aliases")).map(([code,alias])=>[alias,+ruled.has(code)])),
    'Ricardo Milos':6,'Confused Nick Young':1,'BR-12':0,'BR-13':0,'N4':0,'N22':0,'Tuner':27,'con lac':5,'con lắc':5,'đồng bộ':24,'Pendulum':0,'Phép liên tục':50,'bay lien tuc':23,
    'Link 3':10,'Xyz 4':15,'Thang 4':3,'Thang':15,'Bộ phụ':96,'Quái Nghi lễ':4,'Nghi lễ':6,'Bẫy phản công':28,
    // Loose text searches include the type on the print. OP22 no longer
    // contains the "4" of "24/7"; 14 more cards match "đồng" via "Đồng bộ".
    'Meme GIF':165,'gif':165,'Meme tĩnh':303,'gif remix':4,'meme tĩnh remix':20,'Meme GIF • Group':15,'Remix':24,'Group 3':10,'Group x3':10,'Group x2':12,'biến':5,'giữa hai biên':0,'Bound 4':0,'Script':6,'Xếp chồng 4':15,'Biên 4':0,'Biên':5,'Spam':0,'DJ':27,'Quái Kịch bản':4,
    'Net Speed 4G':207,'clapback spell':105,'final say trap':28,'Meme Group x2':12,'Đỉnh nóc':1,'Mèo Meme':42,'Phong Ấn':5,'Phá Đảo':5,'Tay Phải của Vũ Công Người Brazil':1,
    'Gắt 2.300':8,'Diss 2300':8,'Lì 2000':35,'Độ hot 4':177,'Đỉnh 4':15,'dinh 4':15,'Mạng 4G':207,'Xưởng chế':96,'Bẫy chốt hạ':28,'Phép 24/7':50,'bẫy 24/7':23,'Phép rep ngay':105,'Phép phông nền':13,'Meme Remix':24,'gia đình':1,
    'Công 2.300':8,'ATK 2,300':8,'Thắng':5,'LP':159,'Fan':159,'Điểm sống':159,
    'DEF 2000':35,'Cấp 4':177,'Hạng 4':15,'Rank 4':15,'Level 4':177,'Extra Deck':96,'Link-3':10,
    'Quái GIF':165,'Quái tĩnh':303,'GIF Monster':165,'Still Monster':303,'Quái Synchro':24,'Spell Speed 2':207,
    'Quái Điều chỉnh':27,'Liên kết 3':10,'Bộ bài phụ':96,'Quái Nghi thức':4,'Nghi thức':6,
    'Tốc độ 2':207,'Đồng đội':221,'MM-01':1,'mm01':1,'Mèo “Hả?”':1,'chuỗi không tồn tại 99999':0,
};
try{
    const ctx=await browser.newContext({viewport:{width:1512,height:936},reducedMotion:'reduce',offline:true});
    const page=await ctx.newPage();
    page.setDefaultTimeout(6500);
    // Initial file: navigation loads the entire inline catalogue and fonts.
    // Keep the tighter bound on user actions even on a busy build machine.
    page.setDefaultNavigationTimeout(45000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>{
        // Navigating immediately after a completed check can cancel a speculative favicon request.
        const cancelled = r.failure()?.errorText === 'net::ERR_ABORTED';
        if (cancelled && r.url().startsWith('file:') && existsSync(fileURLToPath(r.url()))) return;
        errors.push([r.url().slice(-120),r.failure()?.errorText]);
    });
    page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('External request '+r.url().slice(0,55));});
    const visit=path=>page.goto(pathToFileURL(join(dir,path.split('#')[0])).href+(path.includes('#')?'#'+path.split('#')[1]:''));
    const clicked=async sel=>page.locator(sel).first().click();
    const count=async()=>Number((await page.locator('#total').textContent()).split(' ')[0]);
    async function check(label,screen=false){
        await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(img=>img.getAttribute('src')&&img.getClientRects().length&&img.getBoundingClientRect().top<innerHeight).map(img=>img.decode()));});
        const measures=await page.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth,...(document.querySelector('dialog[open]')?[document.querySelector('dialog').clientWidth,document.querySelector('dialog').scrollWidth]:[])]);
        if(screen)await page.screenshot({path:join(out,label+'.png')});
        if(measures[1]>measures[0]+1||measures[3]>measures[2]+1)errors.push([label,measures]);
    }
    await visit('Bo-bai.html');
    assert.equal(await count(),available.length);
    await check('album',true);
    const exported=await page.evaluate(()=>library.cards.map(c=>[c.original.code,image(c),c.kind,c.extra]));
    assert.equal(new Set(exported.map(c=>c[0])).size,available.length);
    for(const [code,file] of exported)assert.ok(existsSync(join(dir,file)),code);
    const faults=await page.evaluate(async rows=>{
        const bad=[];
        for(let start=0;start<rows.length;start+=12){
            await Promise.all(rows.slice(start,start+12).map(async ([code,src])=>{
                const img=new Image();img.src=src;
                try{await img.decode();if(img.naturalWidth!==726||img.naturalHeight!==1062)bad.push(code);}catch{bad.push(code);}
            }));
        }
        return bad;
    },exported);
    assert.deepEqual(faults,[]);
    // Gom mọi con số lệch rồi báo một lần.
    const off=[];
    for(const [term,total] of Object.entries(queryCounts)){
        await page.fill('#search',term);
        const found=await count();
        if(found!==total)off.push(term+' '+found+'/'+total);
        if(['Kẻ Nhảy Múa','Vũ Công Người Brazil'].includes(term))
            assert.deepEqual(await page.locator('button.tile').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label').split(' ')[0])),
                ['X1','X2','X3','X4','X5']);
    }
    assert.deepEqual(off,[]);
    await clicked('#clear');
    await page.selectOption('#art','motion');assert.equal(await count(),available.filter(c=>motion[c.code]).length);
    await page.selectOption('#art','wide');assert.equal(await count(),active.filter(c=>['extend','expanded'].includes(spec[c.code]?.mode)).length);
    await page.selectOption('#art','pending');assert.equal(await count(),pending.length);
    await clicked('#reset');
    await clicked('#shelf button');
    await check('card',true);
    assert.match(await page.locator('#text').textContent(),/MM-01/);
    await page.keyboard.press('ArrowRight');
    assert.match(await page.locator('#text').textContent(),/Q18/);
    await page.keyboard.press('ArrowLeft');
    await clicked('#group');assert.equal(await count(),46);
    assert.ok(!await page.locator('[aria-label^="MM-01 "]').count());
    await clicked('#drop');
    assert.equal(await count(),available.length);
    await clicked('#forward');
    assert.match(await page.locator('#position').textContent(),/^2 /);
    await clicked('#back');
    await page.selectOption('#preset','meo');
    const drill=config('practice').clips.find(clip=>clip.key==='meo');
    assert.deepEqual(await page.locator('#deck button[data-code]').evaluateAll(buttons=>buttons.map(b=>b.dataset.code)),drill.codes);
    await clicked(`#deck button[data-code="${drill.goal}"]`);
    assert.ok(await page.locator('#dialog').isVisible());
    assert.ok((await page.locator('#text').textContent()).includes(drill.goal));
    await page.keyboard.press('Escape');
    await clicked('#reset');
    const decks=await page.evaluate(()=>choices.map(d=>[d.id,new Set([...d.main,...d.extra]).size]));
    assert.equal(decks.length,39);
    for (const [id,amount] of decks){
        await page.selectOption('#preset',id);
        assert.equal(await count(),amount,id);
        if(id.startsWith('verified-')){
            await page.selectOption('#art','matched');assert.equal(await count(),amount,id+' art');
            await page.selectOption('#art','');
        }
    }
    await visit('Bo-bai.html#deck=verified-phong-an');
    assert.equal(await page.locator('#preset').inputValue(),'verified-phong-an');
    const hash=()=>new URL(page.url()).hash;
    const inDeck=async id=>{
        await page.waitForFunction(d=>!document.querySelector('#dialog').open&&location.hash==='#deck='+d,id);
        assert.equal(await page.locator('#preset').inputValue(),id);
        assert.equal(await count(),decks.find(row=>row[0]===id)[1]);
    };
    const x1='#shelf button[aria-label^="X1 "]';
    await clicked(x1);
    assert.equal(hash(),'#X1');
    await page.reload();
    assert.ok(await page.locator('#dialog').isVisible());
    await page.keyboard.press('Escape');
    await inDeck('verified-phong-an');
    await page.selectOption('#preset','verified-dau-do');
    await inDeck('verified-dau-do');
    await page.reload();
    await inDeck('verified-dau-do');
    await clicked('#reset');
    assert.equal(hash(),'');
    await page.reload();
    assert.equal(await count(),available.length);
    await visit('Bo-bai.html#MM-01');
    await page.locator('#dialog[open]').waitFor();
    await visit('Bo-bai.html#deck=verified-phong-an');
    await inDeck('verified-phong-an');
    await clicked(x1);
    await clicked('#text .deckChoice[data-deck="verified-phong-an"]');
    await inDeck('verified-phong-an');
    await clicked('#reset');
    await page.selectOption('#art','matched');
    assert.equal(await count(),available.filter(({code})=>{const r=config('meme-review')[code];return r.status==='confirmed'&&r.art==='match';}).length);
    await clicked('#reset');
    await page.fill('#search','AE01');
    await clicked('#shelf button');await clicked('#group');
    await page.fill('#search','PT27');assert.equal(await count(),1);
    await clicked('#shelf button');assert.match(await page.locator('#text').textContent(),/nhóm hội anh em/i);
    await clicked('#close');
    for(const w of [320,390,740,820,1024,1280,1600]){
        await page.setViewportSize({width:w,height:w<550?846:900});
        const screen=w===390||w===1280;
        for(const file of ['Choi-ngay','Nguon-anh','Can-bo-sung-anh','Bo-bai','Phong-ban','Doi-chieu-meme']){
            await visit(file+'.html');
            await check(file+'-'+w,screen);
            assert.deepEqual(await page.evaluate(()=>Array.from(document.links).filter(a=>!a.href.startsWith('file:')&&!/^https?:/.test(a.href)).map(a=>a.href)),[]);
            if(file==='Phong-ban'){
                assert.match(await page.locator('#monthLabel').innerText(),/600/);
                assert.equal(await page.locator('#usage .metric').count(),7);
                await page.locator('#games').fill('7');
                assert.match(await page.locator('#monthLabel').innerText(),/210/);
                await page.locator('#reset').click();
                assert.match(await page.locator('#monthLabel').innerText(),/600/);
            }
            if(file==='Choi-ngay'){
                assert.equal(await page.locator('a[href="Phong-ban.html"]').count(),1);
                await page.getByRole('link',{name:'Đấu LAN trên hai máy'}).click();
                assert.equal(new URL(page.url()).hash,'#lan');
                const lan=page.locator('#lan');
                assert.ok(await lan.evaluate(el=>{const y=el.getBoundingClientRect().top;return y>=0&&y<innerHeight;}));
                const text=await lan.innerText();
                for(const term of ['Tạo phòng LAN','Dán lời mời','10 phút','45 giây'])assert.ok(text.includes(term),term);
                for(const id of ['lan-help','lan-check']){
                    const details=lan.locator('#'+id);
                    await details.locator('summary').click();
                    assert.ok(await details.locator('ol').isVisible());
                }
                const expanded=await lan.innerText();
                for(const term of ['Hủy chờ','tường lửa','Xin thua','Tái đấu','Che địa chỉ','tung xu lại','Lượt','Mã bàn'])assert.ok(expanded.includes(term),term);
                assert.ok(!expanded.includes('B đi trước nếu A đã đi trước'));
                assert.ok(!expanded.includes('Chọn Bạn để A đi trước'));
                assert.ok(!await page.getByText('Ôn bằng câu hỏi',{exact:true}).count());
                await check('lan-'+w);
                if(screen)await lan.screenshot({path:join(out,'lan-'+w+'.png')});
                const clip = page.locator('details#x1');
                await clip.locator('summary').click();
                const instructions=await clip.innerText();
                for(const term of ['Clip X1 của bạn','Áp dụng và xem','Chỉ dùng năm lá','Giảm chuyển động'])assert.ok(instructions.includes(term));
                await check('x1-'+w);
            }
            if(file==='Can-bo-sung-anh'||file==='Nguon-anh'){
                const n=file==='Nguon-anh'?active.length:pending.length;
                assert.equal(await page.locator('tbody tr').count(),n);
                if(file==='Can-bo-sung-anh'){
                    assert.deepEqual(await page.locator('tbody tr td:nth-child(3)').allTextContents(),pending.map(r=>r.no+'.jpg'));
                    assert.ok(existsSync(join(dir,'Gom-anh.html')));
                }
                await page.fill('#q',file==='Nguon-anh'?'mm01':'mm08');
                assert.equal(await page.locator('tbody tr:visible').count(),1);
            }
        }
        if(!page.url().endsWith('/Doi-chieu-meme.html'))await visit('Doi-chieu-meme.html');
        assert.equal(await count(),config('source').cards.length);
        const refs=await page.locator('#refs a').evaluateAll(items=>items.map(a=>a.href));
        assert.ok(refs.some(l=>l.endsWith('zIGbnt-3HIg&t=22s')));
        assert.ok(refs.some(l=>l.endsWith('pyo1KyCpa0Y&t=301s')));
        assert.match(await page.locator('#refs a[href$="S45D56BgOxI"]').textContent(),/Dancin · Tham chiếu X1/);
        const face=await page.locator('#print').boundingBox();
        assert.ok(face && face.y<630 && (w<1020 || face.x>230),'Chi tiết lọt xuống dưới danh sách');
        const printedCodes=()=>page.locator('#result button').evaluateAll(els=>els.map(e=>e.dataset.code));
        for (const old of ['Kẻ Nhảy Múa','ke nhay mua','Vũ Công Người Brazil']) {
            await page.fill('#find',old);
            assert.deepEqual(await printedCodes(),['X1','X2','X3','X4','X5']);
        }
        for (const [code, title] of Object.entries(config('print-aliases'))) {
            await page.fill('#find',title);
            assert.deepEqual(await printedCodes(),[code]);
        }
        await page.fill('#find','chan trai ke nhay mua');
        assert.deepEqual(await printedCodes(),['X5']);
        await page.fill('#find','Ricardo Milos');
        // US18 uses the same meme. Only the five printed X codes complete the seal.
        assert.deepEqual(await page.locator('#result button').evaluateAll(els=>els.map(e=>e.dataset.code)),
          ['X1','X2','X3','X4','X5','US18','X6']);
        await clicked('#result [data-code=X5]');
        assert.match(await page.locator('#title').textContent(),/Đá Chân Trái/);
        await clicked('#seals button');
        await page.fill('#find','001');
        assert.equal(await count(),1);
        await clicked('#result button');
        assert.match(await page.locator('#ticket').textContent(),/MD-01 \/ 01/);
        await page.fill('#find','BR-13');
        await clicked('#result button');
        assert.ok(await page.locator('#retired').isVisible());
        assert.ok(await page.locator('#print').isHidden());
        await check('held-'+w);
        await page.fill('#find','mã không có trong kho');
        assert.equal(await count(),0);
        await clicked('#clear');
        await clicked('#result [data-code=X1]');
        await clicked('#comment');
        await check('comment-'+w);
        await page.keyboard.press('Escape');
        // Deep links must also work when this guide is opened from a different page.
        await visit('Bo-bai.html#CE1-MM-E1');
        await page.locator('#dialog').waitFor({state:'visible'});
        await check('deep-'+w,screen);
        await page.keyboard.press('Escape');
    }
    assert.ok(readFileSync(join(dir,'Can-bo-sung-anh.csv'),'utf8').startsWith('\ufeff'));
    assert.deepEqual(errors,[]);
    console.log('PASS • '+available.length+' JPEG • 35 + 4 bộ • '+Object.keys(queryCounts).length+' truy vấn • 6 trang × 7 cỡ màn hình • không gọi mạng');
} finally {await browser.close();}
