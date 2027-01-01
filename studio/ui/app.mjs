import {by,catalog,records,printed,display,decks,node,para,block,button,issueList,types,subtypes,options,normalize,
        say,pane,tab,confirmEdit,download} from './dom.mjs';
import {queue} from './engine.mjs';
import {installLibrary,highlight} from './library.mjs';
import {print} from './print.mjs';
import {adjustPhoto} from './placement.mjs';
import {installTrial,invalidate,suggestTrial,setTrial,updateTrial} from './trial.mjs';
import {installSource,sourceRecord,showReview} from './review.mjs';
import {fields,numeric,readNumber,defaults,signature,changedKeys,previewRequest,decodePacket,maxProposalBytes,
        validateShape} from '../shared/proposal.mjs';

const engine=queue();
let packet,view,record,baseline='',localURL='',original=false,loading=true,oversize=false;
let timer,refreshing=false;
const fresh=()=>packet.intent==='new';
const dirty=()=>!!packet && signature(packet)!==baseline;
function status() {
    by('mode').classList.toggle('changed',dirty());
    by('status').textContent=loading ? 'Đang kiểm tra…' :
        dirty() ? 'Nháp chưa lưu' : 'Ngoại tuyến · Luật '+catalog.rules;
}
function guard(next) {
    if (loading) return;
    if (!dirty()) return next();
    confirmEdit('Bỏ thay đổi chưa lưu?','Lưu nháp trước nếu muốn tiếp tục sau. Ảnh gốc trên máy vẫn được giữ.',next);
}
function pending(state,editing=false) {
    loading=state;
    refreshing=state && editing;
    by('scroll').inert=state && !editing;
    for (const id of ['send','save','download','run','open','new','revert','frame']) by(id).disabled=state;
    status();
}
function fail(e) {
    // A failed preview must not validate the new draft against an older card.
    if (refreshing && view) view={...view,ok:false,suggested:packet.draft,
        issues:[{field:'preview',message:e.message}]};
    pending(false);
    if (packet) update();
    else {
        for (const id of ['send','save','new','download','frame','revert','run']) by(id).disabled=true;
        by('readout').textContent='Không mở được dữ liệu. Vui lòng thử lại.';
    }
    by('problems').replaceChildren(block('error',e.message));
    if (!packet) pane('editor');
    say(e.message);
}
function dropLocal() {
    if (localURL) URL.revokeObjectURL(localURL);
    localURL='';
}
function create(result) {
    return {
        format:'meme-duel-studio',version:2,rules:catalog.rules,engine:catalog.engine,
        purpose:'draft',intent:'edit',code:result.code,draft:result.locked?null:{...result.original},
        source:defaults(),art:null,trial:suggestTrial(result)
    };
}
function loadFields() {
    const d=packet.draft||view.original;
    for (const key of ['name',...numeric]) by(key).value=d[key];
    by('tuner').checked=d.tuner;
    by('findEffect').value='';
}
async function load(code,{file,makeNew=false,reveal=false}={}) {
    clearTimeout(timer);
    pending(true);
    invalidate();
    try {
        const c=records.get(code);
        if (!c) throw Error('Không có mã mẫu trong kho.');
        if ((makeNew || file?.intent==='new') && c.locked) throw Error('Hãy dùng mẫu cho phép thử luật.');
        if (file) {
            if (file.engine!==catalog.engine) throw Error('Khác bộ luật Rust. Hãy mở tệp bằng bản Studio đã dùng để tạo.');
            if (c.locked!==(file.draft===null) || (c.locked && (file.art || file.trial)))
                throw Error('Mã có luật riêng chỉ nhận ghi chú.');
        }
        const result=await engine.request({op:'preview',code});
        if (!result?.ok) throw Error('Không đọc được luật cho mã '+code+'.');
        if (file?.trial && (!result.decks.some(d=>d.id===file.trial.home) || !decks.has(file.trial.away)))
            throw Error('Cặp bộ không hợp lệ cho '+code+'.');
        const next=create(result);
        const candidate=file || structuredClone(next);
        if (makeNew) {candidate.intent='new';candidate.draft.name='';}
        if (file) candidate.purpose='draft';
        const preview=file || makeNew ? await engine.request(previewRequest(candidate)) : result;
        if (!preview?.card) throw Error(preview?.issues?.[0]?.message||'Không thể kiểm tra bản thử.');
        dropLocal();
        baseline=signature(file || next);
        packet=candidate;
        view=preview;
        original=false;
        record=c;
        by('newInfo').hidden=!fresh();
        by('newInfo').replaceChildren();
        if (fresh()) by('newInfo').append(block('notice',node('strong','Lá mới từ mẫu '+code),
            para('Giữ cách gọi của mẫu. Đặt tên một meme có thật rồi ghi nguồn ở Đề xuất.')));
        by('family').textContent=c.family;
        loadFields();
        setTrial(view,packet.trial);
        sourceRecord(c,packet);
        highlight(code,reveal);
        tab('specs',false);
        pane(makeNew?'editor':'board');
        pending(false);
        update();
        if (makeNew) by('name').focus();
        if (file) say(file.art?'Đã mở nháp. Chọn lại ảnh gốc ở Căn ảnh.':'Đã mở '+file.code+'.');
    } catch(e) {fail(e);}
}
function select(code) {
    if (packet?.code===code && !fresh()) {pane('board');return;}
    guard(()=>load(code));
}
function drawCard() {
    // Rust falls back to the template name on a rejected title. Never print
    // that fallback as the identity of a new proposal.
    const candidate=original ? view.base : fresh() && view.issues.some(i=>i.field==='name') ?
        {...view.card,name:'Chờ tên hợp lệ'} : view.card;
    const bad=print(record,candidate,{fresh:fresh(),art:packet.art,localURL,original});
    if (!original) oversize=bad;
    const keys=packet.draft?changedKeys(view.original,packet.draft):[];
    by('readout').textContent=original ? 'Bản gốc · '+display.card(view.base).name :
        !view.ok ? 'Xem trước gợi ý · Chưa áp dụng' :
        packet.art && !localURL ? 'Chọn lại ảnh gốc ở Căn ảnh' :
        fresh() ? 'Mẫu '+packet.code+' · Đề xuất lá mới' :
        keys.length || packet.art ? (keys.length+(packet.art?1:0))+' thay đổi so với gốc' :
        candidate.theme+'  ·  '+candidate.role;
}
function issues() {
    const extra=[];
    if (oversize) extra.push('Chữ tràn khung in. Hãy dùng tên ngắn hơn hoặc mượn hiệu ứng khác.');
    if (packet.art && !localURL) extra.push('Mở Căn ảnh và chọn lại đúng tệp gốc trước khi xuất.');
    return extra;
}
function review() {
    const errors=showReview(packet,view,issues());
    if (loading) by('download').disabled=true;
    return errors;
}
// Same rule as the Rust check: an Extra Deck card keeps its way of being
// summoned, so it can only borrow from cards of its own type.
// Phép và bẫy dùng chung vài tên loại với quái, nên ghi cả hai.
const kindOf=c=>types[c.kind]+' '+subtypes[c.style];
const lends=c=>c.code===packet.code || !c.locked && !c.held &&
    (record.extra ? c.style===record.style : !c.extra);
function writeEffects() {
    const q=normalize(by('findEffect').value.trim());
    const code=(packet.draft||view.original).effect;
    const found=[...printed.values()].filter(c=>{
        if(!lends(c))return false;
        const raw=records.get(c.code);
        return normalize([c.code,c.name,c.text,raw.name,raw.text].join(' ')).includes(q);
    });
    const list=found.map(c=>[c.code,c.name+' · '+kindOf(c)]);
    const selected=printed.get(code);
    if (selected && !found.includes(selected)) list.unshift([code,selected.name+' · đang dùng']);
    options('effect',list,code);
    by('effectCount').textContent='Mượn hiệu ứng của · '+found.length+' lá';
    by('effectText').textContent=q && !found.length ? 'Chưa tìm thấy. Hãy đổi từ khóa.' : selected?.text||'';
}
function summary(el,card) {
    const shown=display.card(card);
    el.replaceChildren(node('h3',shown.theme+'  ·  '+kindOf(shown)),para(shown.text));
}
function showOptions() {
    const d=packet.draft||view.original, opt=view.options;
    options('theme',opt.themes,d.theme);
    for (const key of fields) {
        const el=by(key);
        const fixed=numeric.includes(key) && opt[key][0]===opt[key][1];
        if (numeric.includes(key)) {el.min=opt[key][0];el.max=opt[key][1];}
        // A fixed box still opens when it holds a value that must change.
        el.disabled=!!view.locked || (fixed && d[key]===opt[key][0]) || (key==='tuner' && !opt.tuner && !d.tuner);
        if (view.issues.some(i=>i.field===key)) el.setAttribute('aria-invalid','true');
        else el.removeAttribute('aria-invalid');
    }
    by('new').disabled=by('frame').disabled=!!view.locked;
    by('revert').disabled=signature(packet)===signature(create(view));
    by('findEffect').disabled=!!view.locked;
    const {rank,link,level}=window.MemeTerms;
    by('rank').textContent=view.card.style==='xyz'?rank:view.card.style==='link'?link:level;
    by('stats').hidden=view.card.kind!=='monster' && view.ok;
    writeEffects();
    summary(by('summary'),view.card);
    summary(by('finalText'),view.card);
}
function suggest() {
    // Applying a stat or effect correction must not overwrite the author's title.
    packet.draft={...view.suggested,name:packet.draft.name};
    loadFields();
    refresh(0);
}
function warnings() {
    const el=by('problems');
    el.replaceChildren();
    if (!view.ok) {
        const lines=view.issues.map(i=>i.message);
        const bare=lines.length===1 && view.issues[0].field==='name';
        const msg=block('warning',node('strong',bare?'Kiểm tra tên lá':'Bản thử cần điều chỉnh'));
        if (!bare) {
            const changes=changedKeys(packet.draft,view.suggested).filter(k=>k!=='name');
            const fixes=changes.map(k=>k==='tuner' ? 'không phải Quái '+window.MemeTerms.tuner : by(k).labels[0].textContent.trim()+' '+view.suggested[k]);
            if (changes.length) {
                const detail=node('details');
                detail.append(node('summary','Xem '+lines.length+' điểm cần sửa'),issueList(lines));
                msg.append(detail,para('Gợi ý · '+fixes.join(' / ')),button('Áp dụng gợi ý','plain',suggest));
            } else msg.append(issueList(lines));
        } else msg.append(para(lines[0]));
        el.append(msg);
    }
    if (oversize) el.append(block('error','Chữ tràn khung. Hãy rút gọn tên hoặc mượn hiệu ứng khác.'));
    by('note').replaceChildren();
    if (record.held) by('note').append(block('warning',node('b','Tạm rút khỏi bộ chơi'),para('Studio giữ mã cũ để tra cứu. Hãy gửi bản chế có sẵn và nguồn để nhóm duyệt.')));
    if (view.locked) by('note').append(block('notice',node('b','Chỉ nhận ghi chú'),para(view.locked)));
    if (view.warnings.length) by('note').append(block('warning',issueList(view.warnings)));
}
function update() {
    status();
    drawCard();
    showOptions();
    warnings();
    updateTrial(view,view.ok);
    review();
}
function refresh(delay=80) {
    invalidate();
    clearTimeout(timer);
    pending(true,true);
    original=false;
    // Supersede a running WASM response even during the debounce interval.
    const revision=signature(packet.draft);
    timer=setTimeout(async()=>{
        try {
            const result=await engine.request(previewRequest(packet));
            if (!result || revision!==signature(packet.draft)) return;
            if (!result.card) throw Error(result.issues?.[0]?.message||'Thiếu dữ liệu lá.');
            view=result;
            pending(false);
            update();
        } catch (e) {fail(e);}
    },delay);
}

function save(reviewMode=false) {
    // Ctrl+S snapshots the fields even during a pending preview. Wait for
    // validation to export a review or for the next card to finish loading.
    if (!packet || (loading && (!refreshing || reviewMode))) return;
    if (reviewMode && review().length) {
        tab('proposal');
        by('approval').scrollIntoView({block:'nearest'});
        say('Bổ sung thông tin trước khi xuất. Bạn vẫn có thể lưu nháp.');
        return;
    }
    try {
        const file=validateShape({...packet,purpose:reviewMode?'review':'draft'});
        download(file);
        baseline=signature(packet);
        status();
    } catch(e) {say(e.message);}
}
async function readDraft(file) {
    if (!file) return;
    try {
        if (file.size>maxProposalBytes) throw Error('Tệp vượt 64 KiB.');
        const data=decodePacket(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
        guard(()=>load(data.code,{file:data,reveal:true}));
    } catch(e) {say(e.message);}
}

for (const key of fields) {
    const el=by(key);
    el.oninput=()=>{
        if (!packet?.draft) return;
        const value=key==='tuner' ? el.checked : numeric.includes(key) ?
            readNumber(el) : key==='name' ? el.value.normalize('NFC') : el.value;
        packet.draft[key]=value;
        refresh(el.tagName==='SELECT' || key==='tuner' ? 0 : 75);
    };
}
by('findEffect').oninput=()=>{if(packet)writeEffects();};
by('new').onclick=()=>guard(()=>load(packet.code,{makeNew:true}));
by('revert').onclick=()=>guard(()=>load(packet.code));
by('open').onclick=()=>by('upload').click();
by('upload').onchange=()=>{readDraft(by('upload').files[0]);by('upload').value='';};
by('save').onclick=()=>save();
by('send').onclick=by('download').onclick=()=>save(true);
by('base').onclick=()=>{ if (view) {original=true;drawCard();} };
by('draft').onclick=()=>{ if (view) {original=false;drawCard();} };
by('frame').onclick=()=>{
    if (view.locked || loading) return;
    const credited=!!(packet.art && packet.source.credit.trim());
    adjustPhoto(packet.art,localURL,(art,url)=>{
        if (localURL!==url) dropLocal();
        if (credited && packet.art.sha256!==art?.sha256) {
            packet.source.credit='';
            by('src-credit').value='';
            say(art?'Hãy ghi nguồn và quyền dùng của ảnh mới ở Đề xuất.':'Đã gỡ ảnh và ghi công của ảnh cũ.');
        }
        localURL=url;
        packet.art=art;
        original=false;
        update();
    },credited);
};
installTrial(()=>packet,()=>{
    status();
    updateTrial(view,view.ok && !loading);
    review();
});
installSource((key,value)=>{
    packet.source[key]=value;
    status();
    review();
});
installLibrary(select);
window.addEventListener('beforeunload',e=>{
    if (dirty()) {e.preventDefault();e.returnValue=true;}
});
window.addEventListener('keydown',e=>{
    if (by('dialog').open || !(e.ctrlKey||e.metaKey) || e.altKey || e.shiftKey) return;
    if (e.key.toLowerCase()==='s') {e.preventDefault();save();}
    if (e.key.toLowerCase()==='o') {e.preventDefault();by('open').click();}
});
by('skip').onclick=e=>{e.preventDefault();tab('specs');};
const initial=location.hash.slice(1);
document.fonts.ready.then(()=>load(records.has(initial)?initial:'MM-01',{reveal:true}));
