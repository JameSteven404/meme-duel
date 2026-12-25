// Offline print template. Playwright renders this HTML in an isolated local browser.
const svg=(body,cls='')=>'<svg class="'+cls+'" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">'+body+'</svg>';
const mascot=svg('<path fill="#8d6b40" d="M16 0 32 16 16 32 0 16z"/><path fill="#d7a35e" d="M16 .7 31.3 16 16 31.3.7 16z"/><path fill="#e9c688" d="M16 2.6 29.4 16H2.6z"/><path fill="#1b1d35" d="M7 12h7v9H7zm11 0h7v9h-7z"/><path fill="#fff6e2" d="M9 13h3v5H9zm11 0h3v5h-3z"/>');
const flame=svg('<path fill-rule="evenodd" d="M18 0c1 8 10 11 10 20a12 12 0 0 1-24 0c0-5 2-8 5-11 0 4 1 5 3 6 2-5 1-10 6-15zM16 28a5 5 0 0 0 5-5c0-3-2-4-4-7-1 4-6 4-6 7a5 5 0 0 0 5 5z"/>');
const spell=svg('<path d="M19 1h10l-9 12h9L8 32l6-14H5L16 1zM5 3h3v3h3v3H8v3H5V9H2V6h3z"/>','glyph');
const trap=svg('<path fill-rule="evenodd" d="M16 0 32 28H0zM14 10h4v9h-4zm0 11h4v4h-4z"/>','glyph');
const power=svg('<path d="M4 16 17 2h8l-9 11h13L13 30H5l10-11H4z"/>');
const guard=svg('<path fill-rule="evenodd" d="m16 1 13 5v9q-2 11-13 16Q5 26 3 15V6zm0 5v20q9-6 9-13V9z"/>');
const escapeHTML=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const types={monster:'Meme',trap:'Bẫy',spell:'Phép'};
const subtypes={normal:'Thường',effect:'Hiệu ứng',counter:'Chốt hạ',equip:'Đạo cụ',quickplay:'Rep ngay',ritual:'Kịch bản',field:'Phông nền',continuous:'24/7',fusion:'Cắt ghép',synchro:'Remix',link:'Group',xyz:'Xếp chồng'};
const pos=['topLeft','top','topRight','left','center','right','bottomLeft','bottom','bottomRight'];
const labels=['↖','↑','↗','←','◆','→','↙','↓','↘'];
const E=escapeHTML;
// The materials of an Extra Deck monster are the first line, set apart from its effects.
function rules(c){
 const cut=c.extra?c.text.indexOf('\n'):-1,needs=cut<0?c.extra?c.text:'':c.text.slice(0,cut);
 return needs?'<b>'+E(needs)+'</b>'+(cut<0?'':'<br>'+E(c.text.slice(cut+1))):E(c.text);
}
function renderCard(c){
 if(!c)return '<article class="sleeve"><img class="wordmark" src="../brand/meme-duel.svg">'+mascot+'<img class="wordmark" src="../brand/meme-duel.svg"></article>';
 const o=c.original,unit=c.kind==='monster';
 const metric=c.style==='link'?'GROUP':c.style==='xyz'?'ĐỈNH':'';
 const icon=metric?'<span class="rating"><small>'+metric+'</small>'+c.level+'</span>':unit?flame+c.level:c.kind==='spell'?spell:trap;
 const type=(c.clan?c.clan+' • ':types[c.kind]+' ')+subtypes[c.style]+(c.tuner?' • DJ':'')+(c.scale?' • Biên '+c.scale:'');

 const url=c.previewArt||'../../unity/MemeDuel/Assets/StreamingAssets/'+ 'Art/'+encodeURIComponent(o.art||o.id)+'.jpg';
 const tag=c.artTicket?'<b>'+E(c.artTicket)+'</b>':'';
 const face=c.waiting?'<div class="pending">'+tag+'<strong>'+E(o.code)+'</strong><span>'+(o.held?'Lưu để đối chiếu':'Chờ ảnh gốc')+'</span></div>':'<img class="image" alt="" src="'+E(url)+'">';
 const arrows=c.style==='link'?'<div class="link-arrows">'+pos.map((a,i)=>'<b class="'+(o.arrows.includes(a)?'on':'')+'">'+labels[i]+'</b>').join('')+'</div>':'';
 const credit='<div class="brand">MEME DUEL</div>';
 const foot=unit?'<div class="stat">'+power+'<b>'+c.atk+'</b><small>GẮT</small></div><hr/><div class="stat end">'+(arrows||'<small>LÌ</small><b>'+c.def+'</b>'+guard)+'</div>':
 credit+'<hr/><div class="speed">MẠNG '+(c.speed+2)+'G</div>';
 return '<article class="card '+c.kind+' '+c.style+(c.scale?' spam':'')+'"><div class="shell">'+
 '<div class="head row"><div class="name">'+E(o.name)+'</div><div class="icon">'+icon+'</div></div>'+
 '<div class="art">'+face+'</div>'+
 '<div class="type row"><h3>'+E(c.theme)+'</h3><span>'+E(type)+'</span></div>'+
 '<div class="body"><div class="desc">'+rules(c)+'</div></div><div class="foot">'+foot+'</div></div></article>';
}
function fitCard(c){
 const name=c.querySelector('.name'),d=c.querySelector('.desc'),box=c.querySelector('.body');
 let sz=29;
 while ((name.offsetHeight>57||name.scrollWidth>353)&&sz>10){
   name.style.fontSize=(--sz)+'px';
   name.style.letterSpacing=(sz>22?'-.75px':'-.25px');
 }
 const factor=c.getBoundingClientRect().width/484;
 const limit=box.getBoundingClientRect().bottom-6*factor,tail=box.lastElementChild;
 let p=16.5;
 while (tail.getBoundingClientRect().bottom>limit && p>11){
   p-=.25;
   d.style.fontSize=p+'px';
   if(p<=13){box.style.gap='3px';d.style.lineHeight=1.2}
 }
 if(c.querySelector(".foot").getBoundingClientRect().bottom>c.querySelector(".shell").getBoundingClientRect().bottom ||
    c.querySelector(".type").scrollWidth>445 || c.querySelector(".icon").scrollWidth>71 ||
    c.querySelector(".icon").scrollHeight>55 || name.offsetHeight>58 || tail.getBoundingClientRect().bottom>limit+factor ||
    name.scrollWidth>354)return [name.textContent,sz,p];
 return null;
}
async function fit(){
 await Promise.all([...document.images].map(img=>img.decode()));
 await document.fonts.ready;
 const faults=[];
 for(const c of document.querySelectorAll('.card')){
   const picture=c.querySelector(".image"), art=c.querySelector(".art").getBoundingClientRect();
   if((picture&&(picture.naturalWidth!==600||picture.naturalHeight!==600))||art.width!==400||art.height!==400)
     faults.push(["art",picture?.src,art.width,art.height]);
   if(c.parentElement.id==='rack'&&devicePixelRatio===1.5){
     const box=c.getBoundingClientRect();
     const pixels=[(art.left-box.left)*devicePixelRatio,(art.top-box.top)*devicePixelRatio,
       art.width*devicePixelRatio,art.height*devicePixelRatio,box.width*devicePixelRatio,box.height*devicePixelRatio];
     if([63,122,600,600,726,1062].some((v,i)=>Math.abs(pixels[i]-v)>.001))
       faults.push(["unaligned print",picture?.src,pixels]);
   }
   const fault=fitCard(c);
   if(fault)faults.push(fault);
 }
 return faults;
}
// The standalone Studio uses the same frame, type choices and fitting limits.
window.MemePrint=Object.freeze({renderCard,fitCard,types,subtypes});
window.printCards=async function(cards,show){
 const rack=document.querySelector('#rack');
 rack.innerHTML=show?'<div id="show"><header class="row header"><img class="logo" alt="Meme Duel" src="../brand/meme-duel.svg"><div class="dash"></div><div style="text-align:right"><small>GLOBAL FEED &nbsp; / &nbsp; 01</small><h2>Bộ khung thẻ bài</h2></div></header>'+
 '<div class="row">'+cards.map(c=>'<div class="plate">'+renderCard(c)+'<div class="chip" style="--accent:'+({monster:c.extra?'#a4edff':'#ffdc45',spell:'#63f4c5',trap:'#ff71aa'}[c.kind])+'"><b>'+E(c.original.code)+'</b>'+E(c.role)+'</div></div>').join('')+'</div></div>':cards.map(renderCard).join('');
 return fit();
};
