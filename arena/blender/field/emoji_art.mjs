// node emoji_art.mjs: writes the drawings of emoji.py (art/emo_*.svg faces, art/st_*.svg stickers). Then: node draw.mjs <names>
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'art');
const save=(n,x,y,w,h,body)=>fs.writeFileSync(path.join(dir,n+'.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}">${body}</svg>\n`);
const stops=(...s)=>s.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
const lin=(id,s,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(...s)}</linearGradient>`;
const rad=(id,cx,cy,r,s)=>`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${stops(...s)}</radialGradient>`;
const blur=(id,d)=>`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;

// Faces ------------------------------------------------------------------------------------
const YELLOW=[[0,'#fff05a'],[.3,'#ffdc12'],[.62,'#ffb700'],[.86,'#ff8c0a'],[1,'#ff6418']];
const defs=(base,rim,gloss)=>`<defs>${rad('base',390,320,730,base)}${rad('rim',420,390,660,[[0,rim,0],[.76,rim,0],[.9,rim,.45],[1,rim,.95]])}${rad('edge',600,640,690,[[0,gloss,0],[.86,gloss,0],[1,gloss,.85]])}
${lin('sheen',[[0,gloss,.9],[1,gloss,0]])}${lin('ink',[[0,'#230520'],[.6,'#3d0a30'],[1,'#7a1a52']])}${lin('deep',[[0,'#2b0318'],[1,'#8d0f3d']])}${lin('tongue',[[0,'#ff7ba3'],[1,'#ff3f7f']])}
${lin('teeth',[[0,'#e3d4f2'],[.35,'#fff'],[1,'#fff']])}${lin('white',[[0,'#cfc0ee'],[.35,'#fbf6ff'],[1,'#fff']])}${blur('b6',6)}${blur('b12',12)}${blur('b30',30)}</defs>`;
const face=(name,body,{base=YELLOW,rim='#ff2496',under='',sheen=.8,gloss='#fff79a'}={})=>save('emo_'+name,0,0,1024,1024,defs(base,rim,gloss)+`<clipPath id="disc"><circle cx="512" cy="512" r="512"/></clipPath><g clip-path="url(#disc)"><circle cx="512" cy="512" r="512" fill="url(#base)"/>${under}<circle cx="512" cy="512" r="512" fill="url(#rim)"/><circle cx="512" cy="512" r="512" fill="url(#edge)"/>
<ellipse cx="500" cy="150" rx="300" ry="104" fill="url(#sheen)" opacity="${sheen}" filter="url(#b6)"/><g fill="#fff"><ellipse cx="196" cy="200" rx="50" ry="25" transform="rotate(-46 196 200)" opacity=".95"/><circle cx="126" cy="292" r="15" opacity=".9"/></g>${body}</g>`);
const eye=(x,y,rx,ry,t=0)=>`<g transform="translate(${x} ${y}) rotate(${t})"><ellipse cy="14" rx="${rx+7}" ry="${ry+5}" fill="#fff3a0" opacity=".8" filter="url(#b6)"/><ellipse rx="${rx}" ry="${ry}" fill="url(#ink)"/><ellipse cy="${ry*.5}" rx="${rx*.6}" ry="${ry*.32}" fill="#ff4fa8" opacity=".55" filter="url(#b6)"/><ellipse cx="${-rx*.28}" cy="${-ry*.4}" rx="${rx*.38}" ry="${ry*.3}" fill="#fff"/><circle cx="${rx*.36}" cy="${ry*.3}" r="${rx*.17}" fill="#fff"/></g>`;
// An eyeball with a pupil that looks to (dx, dy)
const ball=(x,y,rx,ry,p,dx=0,dy=0)=>`<ellipse cx="${x}" cy="${y+16}" rx="${rx+10}" ry="${ry+8}" fill="#c9480a" opacity=".5" filter="url(#b12)"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#white)" stroke="#5a1038" stroke-width="16"/><g transform="translate(${x+dx} ${y+dy})"><circle r="${p}" fill="url(#ink)"/><circle cy="${p*.45}" r="${p*.42}" fill="#ff4fa8" opacity=".6" filter="url(#b6)"/><circle cx="${-p*.32}" cy="${-p*.36}" r="${p*.36}" fill="#fff"/><circle cx="${p*.4}" cy="${p*.35}" r="${p*.15}" fill="#fff"/></g>`;
const stroke=(d,w,c='#4a0c34',lit='#fff3a0')=>`<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w}"><path d="${d}" stroke="${lit}" transform="translate(0 13)" opacity=".85" filter="url(#b6)"/><path d="${d}" stroke="${c}"/><path d="${d}" stroke="#a02a6a" stroke-width="${w*.26}" transform="translate(${-w*.05} ${-w*.2})" opacity=".85"/></g>`;
let k=0;
const mouth=(d,inner)=>{const id='m'+k++;return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="none" stroke="#fff0a0" stroke-width="30" transform="translate(0 16)" opacity=".85" filter="url(#b6)"/><path d="${d}" fill="url(#deep)" stroke="#5a0d2c" stroke-width="22" stroke-linejoin="round"/><g clip-path="url(#${id})">${inner}<path d="${d}" fill="none" stroke="#2a0316" stroke-width="44" opacity=".55" filter="url(#b12)"/></g>`;};
const tongue=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#tongue)"/><path d="M${x} ${y-ry*.72} Q${x+10} ${y-ry*.3} ${x} ${y+ry*.2}" stroke="#d61e62" stroke-width="13" stroke-linecap="round" fill="none" opacity=".7"/><ellipse cx="${x-rx*.42}" cy="${y-ry*.55}" rx="${rx*.24}" ry="${ry*.13}" fill="#fff" opacity=".75" transform="rotate(-18 ${x-rx*.42} ${y-ry*.55})"/>`;
const blush=(x,y,rx,ry,o=.75,c='#ff4a6e')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${o}" filter="url(#b30)"/>`;
const flip=s=>`<g transform="matrix(-1 0 0 1 1024 0)">${s}</g>`;

face('laugh',`<g transform="rotate(-7 512 512)">${blush(190,590,110,80)}${blush(834,590,110,80)}${stroke('M196 262 Q262 196 352 222',44)}${flip(stroke('M196 262 Q262 196 352 222',44))}${stroke('M186 452 Q292 292 400 446',62)}${flip(stroke('M186 452 Q292 292 400 446',62))}
${mouth('M212 536 Q512 588 812 536 Q838 552 830 604 Q800 884 512 892 Q224 884 194 604 Q186 552 212 536 Z',`<path d="M180 500 H844 V640 Q512 706 180 640 Z" fill="url(#teeth)"/><path d="M400 560V654M512 560V664M624 560V654" stroke="#cbb8e6" stroke-width="9"/>${tongue(520,880,200,130)}`)}</g>`);

face('cool',`${stroke('M196 268 Q282 180 398 220',44)}${stroke('M640 232 Q748 176 836 280',44)}${blush(224,690,90,60,.6)}${blush(812,640,90,60,.6)}
${mouth('M330 720 Q560 800 776 640 Q800 640 802 668 Q780 850 590 868 Q400 860 322 748 Q314 722 330 720 Z',`<path d="M300 690 Q560 790 810 610 L812 690 Q600 850 330 786 Z" fill="url(#teeth)"/><path d="M470 740V792M580 740V784M690 700V750" stroke="#cbb8e6" stroke-width="8"/>`)}`);

face('think',`${blush(236,640,90,60,.55)}${blush(800,610,90,60,.55)}${stroke('M196 330 Q292 292 392 338',50)}${stroke('M604 224 Q716 124 846 214',50)}${ball(312,464,104,112,60,34,-40)}${ball(716,426,112,128,64,36,-46)}${stroke('M392 696 Q520 628 668 664',50)}`);

const heat=[[0,'#ffe66a'],[.35,'#ffc63a'],[.66,'#ff9d3a'],[.88,'#ff6a4a'],[1,'#ff3f70']];
face('flushed',`${blush(206,664,165,112,.95,'#ff1f62')}${blush(818,664,165,112,.95,'#ff1f62')}<g stroke="#d1104e" stroke-width="20" stroke-linecap="round" opacity=".8"><path d="M144 692l30-62M206 700l30-62M268 700l30-62M724 700l30-62M786 700l30-62M848 692l30-62"/></g>
${stroke('M176 226 Q266 138 372 200',42)}${flip(stroke('M176 226 Q266 138 372 200',42))}${ball(308,430,142,150,52,14,8)}${ball(716,430,142,150,52,-14,8)}${stroke('M396 776 Q454 726 512 770 T628 764',54)}`,{base:heat});

face('scream',`${stroke('M182 292 Q238 186 368 190',42,'#1d1a6a','#d9fbff')}${flip(stroke('M182 292 Q238 186 368 190',42,'#1d1a6a','#d9fbff'))}${ball(320,416,126,144,38,10,6)}${ball(704,416,126,144,38,-10,6)}
${mouth('M512 584 Q656 584 662 744 Q664 916 512 920 Q360 916 362 744 Q368 584 512 584 Z',`<path d="M340 560H690V640Q512 676 340 640Z" fill="url(#teeth)"/>${tongue(512,916,124,96)}`)}`,
{under:`<linearGradient id="cold" x1="0" y1="0" x2="0" y2="1">${stops([0,'#2a53ff'],[.22,'#3f8dff'],[.42,'#63d4ff',.9],[.62,'#a8f0d8',0])}</linearGradient><circle cx="512" cy="512" r="512" fill="url(#cold)"/>`,gloss:'#a8ecff'});

const socket=`<path d="M150 520 Q132 356 292 344 Q446 340 448 480 Q446 628 300 640 Q168 640 150 520 Z" fill="#7a4fd0" opacity=".55" filter="url(#b12)" transform="translate(4 14)"/><path d="M150 520 Q132 356 292 344 Q446 340 448 480 Q446 628 300 640 Q168 640 150 520 Z" fill="url(#void)" stroke="#2a0d52" stroke-width="16"/>`;
face('skull',`<defs>${rad('void',300,470,200,[[0,'#12041f'],[.5,'#1d0838'],[1,'#45127a']])}</defs>${blush(180,760,130,80,.55,'#a98be8')}${blush(844,760,130,80,.55,'#a98be8')}${socket}${flip(socket)}
<g fill="#ff3fa4"><circle cx="306" cy="494" r="62" opacity=".6" filter="url(#b12)"/><circle cx="718" cy="494" r="62" opacity=".6" filter="url(#b12)"/><circle cx="306" cy="494" r="36"/><circle cx="718" cy="494" r="36"/></g><g fill="#fff"><circle cx="294" cy="480" r="14"/><circle cx="706" cy="480" r="14"/></g>
<path d="M512 612 Q550 632 578 712 Q572 750 534 738 Q512 726 490 738 Q452 750 446 712 Q474 632 512 612 Z" fill="url(#ink)"/>
<path d="M664 96 l-26 74 48 26 -34 74 34 40" fill="none" stroke="#7a5fc0" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M686 196l52 26" stroke="#7a5fc0" stroke-width="12" stroke-linecap="round"/>`,
{base:[[0,'#ffffff'],[.45,'#f8f1ff'],[.78,'#d9c8f8'],[1,'#a98be8']],rim:'#ff3fa4',gloss:'#ffffff'});

face('sob',`${blush(180,640,90,80,.7)}${blush(844,640,90,80,.7)}${stroke('M170 330 Q262 300 356 206',46)}${flip(stroke('M170 330 Q262 300 356 206',46))}${stroke('M168 432 Q292 548 414 436',58)}${flip(stroke('M168 432 Q292 548 414 436',58))}
${mouth('M512 566 Q640 566 684 690 Q716 804 668 836 Q612 866 512 866 Q412 866 356 836 Q308 804 340 690 Q384 566 512 566 Z',`<path d="M320 540H710V638Q512 676 320 638Z" fill="url(#teeth)"/>${tongue(512,862,140,106)}`)}`);

const patch=`<path d="M292 208 Q392 300 396 420 Q392 552 292 640 Q190 552 186 420 Q190 300 292 208 Z" fill="url(#eyeblue)"/><path d="M292 250 Q240 312 226 380" stroke="#fff" stroke-width="18" stroke-linecap="round" fill="none" opacity=".65"/>`;
face('clown',`<defs>${lin('eyeblue',[[0,'#38e0ff'],[1,'#2a6bff']])}${lin('lip',[[0,'#ff5a5a'],[1,'#e00f55']])}</defs>${patch}${flip(patch)}${stroke('M196 186 Q270 110 368 150',40,'#4a0c34','#fff')}${flip(stroke('M196 186 Q270 110 368 150',40,'#4a0c34','#fff'))}${eye(296,428,66,90)}${eye(728,428,66,90)}
${blush(150,650,80,70,.9,'#ff5fa8')}${blush(874,650,80,70,.9,'#ff5fa8')}
<path d="M160 640 Q196 600 246 640 Q512 720 778 640 Q828 600 864 640 Q876 690 830 720 Q760 934 512 940 Q264 934 194 720 Q148 690 160 640 Z" fill="#b22a6a" opacity=".4" transform="translate(0 16)" filter="url(#b12)"/><path d="M160 640 Q196 600 246 640 Q512 720 778 640 Q828 600 864 640 Q876 690 830 720 Q760 934 512 940 Q264 934 194 720 Q148 690 160 640 Z" fill="url(#lip)"/>
${mouth('M266 708 Q512 780 758 708 Q700 866 512 872 Q324 866 266 708 Z',`<path d="M240 690H790V756Q512 838 240 756Z" fill="url(#teeth)"/><path d="M392 700V782M512 700V790M632 700V782" stroke="#cbb8e6" stroke-width="8"/>${tongue(512,884,130,60)}`).replace('#fff0a0','#8a0838')}`,
{base:[[0,'#ffffff'],[.55,'#fdf3ff'],[.82,'#e6d2fb'],[1,'#c39cf0']],rim:'#ff3fa4',gloss:'#ffffff'});

face('melt',`${blush(226,626,80,56,.6)}${blush(800,700,80,60,.6)}${eye(338,400,70,104,6)}<path d="M690 400 Q768 400 772 500 Q776 600 744 640 Q738 700 712 700 Q690 698 690 640 Q622 610 620 500 Q622 402 690 400 Z" fill="url(#ink)"/><ellipse cx="672" cy="458" rx="28" ry="34" fill="#fff"/><circle cx="726" cy="546" r="13" fill="#fff"/>${stroke('M250 246 Q330 186 408 232',38)}${stroke('M640 280 Q720 230 806 300',38)}
${stroke('M296 652 Q400 800 560 792 Q720 786 742 858',56)}
`,
{base:[[0,'#fff05a'],[.4,'#ffd80e'],[.75,'#ffc400'],[1,'#ffae00']],rim:'#ffa200'});

face('hearts',`${blush(186,640,110,80,.85)}${blush(838,640,110,80,.85)}
${mouth('M236 590 Q512 646 788 590 Q812 604 804 648 Q772 890 512 896 Q252 890 220 648 Q212 604 236 590 Z',`<path d="M200 560H824V672Q512 736 200 672Z" fill="url(#teeth)"/><path d="M400 600V692M512 600V696M624 600V692" stroke="#cbb8e6" stroke-width="9"/>${tongue(512,884,180,110)}`)}`);

face('boom',`<path d="M0 0H1024V300Q900 380 512 380T0 300Z" fill="#ff4a1a" opacity=".55" filter="url(#b30)"/>${blush(196,690,90,66,.7)}${blush(828,690,90,66,.7)}${ball(312,546,136,142,46,8,-6)}${ball(712,546,136,142,46,-8,-6)}
${mouth('M512 712 Q592 712 596 798 Q594 892 512 894 Q430 892 428 798 Q432 712 512 712 Z',tongue(512,900,74,56))}`,{sheen:0});

face('suspect',`${blush(216,656,90,60,.5)}${blush(814,656,90,60,.5)}${ball(318,474,136,120,64,58,14)}${ball(720,452,142,140,68,60,10)}${stroke('M380 752 Q520 742 660 690',54)}${stroke('M668 654 Q704 676 704 722',30)}`);

save('emo_shades',0,0,1024,1024,`<defs>${lin('s',[[0,'#1a0b4a'],[.3,'#4a1aa8'],[.52,'#ff2f9a'],[.7,'#ff8a2a'],[.85,'#ffe25a'],[1,'#fff3a0']])}</defs><rect y="290" width="1024" height="360" fill="url(#s)"/><g fill="#fff"><path d="M250 290h84L210 650h-84z" opacity=".55"/><path d="M372 290h30L278 650h-30z" opacity=".4"/><path d="M790 290h84L750 650h-84z" opacity=".55"/><path d="M912 290h30L818 650h-30z" opacity=".4"/></g>`);

// Stickers ---------------------------------------------------------------------------------
// `cut` is the silhouette without colours: once as a wide white border, once as a dark outline, then the drawing.
const INK='#1c0a4a',BORDER=30;
const BOX={"100":[137,-33,818,717],"404":[-32,56,1184,458],"omg":[84,50,914,531],"lol":[-15,68,1005,552],"gg":[12,44,859,720],"bruh":[99,-9,921,475],"dots":[36,36,888,722],"plus1":[36,42,828,772],"fire":[72,36,735,824],"bolt":[62,22,656,886]}; // canvas cut to the drawing
const sticker=(name,cut,body,{line=20,extra='',def=''}={})=>save('st_'+name,...BOX[name],`<defs>${lin('gold',[[0,'#fff27a'],[.45,'#ffd21a'],[.55,'#ffae0a'],[1,'#ff6a1a']])}${lin('hot',[[0,'#ff7ac4'],[.5,'#ff3fa4'],[1,'#c218a8']])}${lin('cool',[[0,'#a8f4ff'],[.5,'#38d5ff'],[1,'#2a7bff']])}<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="11" cy="11" r="5.5" fill="#fff" opacity=".45"/></pattern>${blur('b6',6)}${blur('b12',12)}${def}</defs>
<g fill="#fff" stroke="#fff" stroke-linejoin="round" stroke-linecap="round" stroke-width="${2*(BORDER+line)}">${cut}</g><g fill="${INK}" stroke="${INK}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${2*line}">${cut}</g>${body}${extra}`);
const word=(t,x,y,size,font='Impact',more='')=>`<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" text-anchor="middle" ${more}>${t}</text>`;

{const g=(s)=>`<g transform="translate(560 330) rotate(-7) skewX(-14)">${s}</g>`,t=(dx,dy)=>word('OMG',dx,140+dy,400,'Impact','letter-spacing="10"');
const torn=s=>[[0,372,0],[372,404,-26],[404,640,0]].map(([a,b,dx],i)=>`<g clip-path="url(#band${i})"><g transform="translate(${dx} 0)">${s}</g></g>`).join('');   // a glitch: one band has slipped
sticker('omg',torn(g(t(-24,-8)+t(24,14)+t(0,0)+'<path d="M-250 -60H250V60H-250Z"/>')),torn(g(`<g fill="#19e6ff">${t(-26,-8)}</g><g fill="#ff2fa0">${t(26,14)}</g><g fill="url(#gold)" stroke="${INK}" stroke-width="7">${t(0,0)}</g><g clip-path="url(#up)" fill="#fff" opacity=".5">${t(0,0)}</g><g clip-path="url(#low)" fill="url(#dots)">${t(0,0)}</g>`)),
{def:[[0,372],[372,404],[404,640]].map(([a,b],i)=>`<clipPath id="band${i}"><path d="M0 ${a}H1200V${b}H0Z"/></clipPath>`).join('')+'<clipPath id="up"><path d="M-400 -260H400V-90L-400 -40Z"/></clipPath><clipPath id="low"><path d="M-400 30H400V200H-400Z"/></clipPath>'});}

{const L=(x,r,f)=>[x,r,f],a=[L(180,-9,'hot'),L(822,9,'cool')],p='M-110 -190H-14V94H128V190H-110Z',at=([x,r],s)=>`<g transform="translate(${x} ${x<500?330:330}) rotate(${r})">${s}</g>`;
sticker('lol',a.map(l=>at(l,`<path d="${p}"/><path d="${p}" transform="translate(0 26)"/>`)).join('')+'<circle cx="500" cy="320" r="196"/><circle cx="500" cy="342" r="196"/>',
a.map(l=>at(l,`<path d="${p}" fill="url(#${l[2]})" stroke="url(#${l[2]})" stroke-width="16" stroke-linejoin="round"/><path d="M-92 -160V60" stroke="#fff" stroke-width="20" stroke-linecap="round" opacity=".7"/><path d="${p}" fill="url(#dots)" clip-path="inset(55% 0 0 0)"/>`)).join('')+
`<circle cx="500" cy="320" r="196" fill="url(#gold)"/><path d="M352 250 Q390 170 470 150" stroke="#fff" stroke-width="22" stroke-linecap="round" fill="none" opacity=".85"/><g fill="none" stroke="#4a0c34" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"><path d="M372 300 L442 268 M372 246 L442 268 M628 300 L558 268 M628 246 L558 268" /></g>
<path d="M378 344 Q500 372 622 344 Q620 474 500 480 Q380 474 378 344Z" fill="#6a0d38" stroke="#4a0c34" stroke-width="12" stroke-linejoin="round"/><path d="M392 354 Q500 380 608 354 L604 392 Q500 416 396 392Z" fill="#fff"/><path d="M430 458 Q500 408 570 458 Q500 490 430 458Z" fill="#ff5f90"/>`,{line:22});}

{// pixel digits; the zero is a sad pixel face
const D={4:['XX.XX','XX.XX','XX.XX','XXXXX','XXXXX','...XX','...XX'],0:['.XXXXX.','XX.X.XX','XX.X.XX','XXXXXXX','XX...XX','X.XXX.X','.XXXXX.'],1:['.XXXXX.','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','XXXXXXX','.XXXXX.']},P=50,Y=110;
const cells=(d,x0)=>D[d].flatMap((r,j)=>[...r].map((c,i)=>[c,i,j]).filter(q=>q[0]=='X').map(([,i,j])=>[x0+i*P+(d==4?[0,0,0,22,-14,0,0][j]:0),Y+j*P]));
const box=(q,dx=0)=>q.map(([x,y])=>`<path d="M${x+dx} ${y}h${P}v${P}h${-P}z"/>`).join(''),four=[...cells(4,50),...cells(4,810)],full=cells(1,380),zero=cells(0,380);
const glow=(q,f)=>`<g fill="${f}" stroke="${f}" stroke-width="1.5">${q}</g>`;
sticker('404',box(four,-14)+box(four,16)+box(full,-10)+box(full,12),glow(box(four,16)+box(full,12),'#ff2fa0')+glow(box(four,-14)+box(full,-10),'#19e6ff')+glow(box(four),'url(#px)')+glow(box(full),INK)+glow(box(zero),'url(#sun)')+`<g fill="#fff" opacity=".75"><path d="M430 110h250v14H430zM380 160h50v14h-50zM380 160h14v100h-14z"/></g><path d="M480 260v50h50v-50zM580 260v50h50v-50z" fill="#38d5ff"/>`,
{def:'<linearGradient id="px" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="460"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#ffeafc"/><stop offset="1" stop-color="#b08cff"/></linearGradient><linearGradient id="sun" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="460"><stop offset="0" stop-color="#fff05a"/><stop offset=".5" stop-color="#ffc814"/><stop offset="1" stop-color="#ff7a1a"/></linearGradient>'});}

{const star=(n,R,r)=>'M'+Array.from({length:2*n},(_,i)=>{const a=i*Math.PI/n-Math.PI/2,q=i%2?r:R*(i%4?1:.88);return `${(430+Math.cos(a)*q*1.18).toFixed(0)} ${(390+Math.sin(a)*q).toFixed(0)}`;}).join('L')+'Z',b=star(13,330,238),g=s=>`<g transform="translate(420 392) rotate(-8) skewX(-10)">${s}</g>`,t=(dx,dy)=>word('GG',dx,128+dy,340,'Impact','letter-spacing="8"');
sticker('gg',`<path d="${b}"/>`,`<path d="${b}" fill="url(#hot)"/><path d="${b}" fill="url(#dots)" transform="translate(94.6 85.8) scale(.78)"/>${g(`<g fill="${INK}" stroke="${INK}" stroke-width="44" stroke-linejoin="round">${t(0,0)}${t(6,18)}</g><g fill="#0fae7c">${t(4,14)}</g><g fill="url(#mint)">${t(0,0)}</g><g clip-path="url(#up)" fill="#fff" opacity=".6">${t(0,0)}</g>`)}`,
{def:lin('mint',[[0,'#d8ffe9'],[.5,'#3df0b0'],[1,'#12c98a']])+'<clipPath id="up"><path d="M-300 -200H300V-60L-300 -10Z"/></clipPath>'});}

{const t=(dx,dy)=>word('BRUH',560+dx,360+dy,360,'Impact','letter-spacing="6"');
sticker('bruh',`<g transform="rotate(3 560 280)">${t(0,0)}${t(0,22)}<path d="M230 120H890V330H230Z"/></g>`,`<g transform="rotate(3 560 280)"><g fill="#7a3ff0">${t(0,22)}</g><g fill="url(#flat)">${t(0,0)}</g></g>`,{line:30,def:'<linearGradient id="flat" gradientUnits="userSpaceOnUse" x1="0" y1="70" x2="0" y2="360"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#cdb8ff"/></linearGradient>'});}

{const b='M470 90 H490 Q870 96 870 330 Q868 560 500 572 L420 574 Q330 690 196 704 Q256 640 252 546 Q92 486 90 330 Q92 96 470 90 Z';
sticker('dots',`<path d="${b}"/>`,`<path d="${b}" fill="url(#cool)"/><path d="M150 330 Q150 160 420 136" stroke="#fff" stroke-width="26" stroke-linecap="round" fill="none" opacity=".85"/><path d="M828 380 Q800 510 560 532" stroke="#ff7ac4" stroke-width="22" stroke-linecap="round" fill="none" opacity=".9"/>${[270,480,690].map((x,i)=>`<circle cx="${x}" cy="${346-[0,22,0][i]}" r="66" fill="${INK}"/><circle cx="${x}" cy="${334-[0,22,0][i]}" r="60" fill="#fff"/><circle cx="${x}" cy="${334-[0,22,0][i]}" r="60" fill="url(#dots)" opacity=".0"/>`).join('')}`);}

{const b='M450 760 Q80 520 90 300 Q104 100 280 96 Q400 98 450 210 Q500 98 620 96 Q796 100 810 300 Q820 520 450 760 Z';
sticker('plus1',`<path d="${b}"/>`,`<path d="${b}" fill="url(#hot)"/><path d="M450 760 Q80 520 90 300 Q300 660 780 420 Q700 600 450 760Z" fill="#8a0f9a" opacity=".45"/><path d="M150 300 Q150 170 270 152" stroke="#fff" stroke-width="34" stroke-linecap="round" fill="none" opacity=".95"/><circle cx="158" cy="378" r="17" fill="#fff"/><g transform="translate(440 500) rotate(-6)"><g fill="${INK}" stroke="${INK}" stroke-width="40" stroke-linejoin="round">${word('+1',0,0,400)}${word('+1',4,16,400)}</g><g fill="#c9b2ff">${word('+1',4,13,400)}</g><g fill="#fff">${word('+1',0,0,400)}</g></g>`);}

{const b='M400 90 Q560 190 566 330 Q620 300 622 230 Q760 360 752 560 Q740 800 440 806 Q132 800 126 560 Q124 420 226 330 Q236 410 290 430 Q270 230 400 90 Z',m='M436 330 Q540 430 552 510 Q590 500 600 452 Q670 540 656 624 Q636 782 440 784 Q236 780 222 624 Q216 540 280 476 Q300 540 346 540 Q344 420 436 330 Z',c='M448 520 Q548 600 544 690 Q536 780 440 782 Q344 780 338 690 Q338 640 382 596 Q396 632 424 630 Q418 570 448 520 Z';
sticker('fire',`<path d="${b}"/>`,`<path d="${b}" fill="url(#flame)"/><path d="${m}" fill="url(#flame2)"/><path d="${c}" fill="#fff8b0"/><path d="M168 560 Q166 480 214 420" stroke="#fff" stroke-width="22" stroke-linecap="round" fill="none" opacity=".8"/><path d="M372 190 Q340 250 340 310" stroke="#fff" stroke-width="18" stroke-linecap="round" fill="none" opacity=".7"/>`,{def:lin('flame',[[0,'#ff5fb8'],[.5,'#ff2a6a'],[1,'#ff4a1a']])+lin('flame2',[[0,'#ff9a2a'],[1,'#ffd21a']])});}

{const g=s=>`<g transform="translate(500 330) rotate(-9) skewX(-12)">${s}</g>`,t=(dx,dy)=>word('100',dx,120+dy,390,'Impact','letter-spacing="14"'),u='<path d="M-300 246 Q0 146 330 172 Q150 188 84 222 Q190 212 270 226 Q90 226 -300 246Z"/>',star='<path d="M330 -250 Q340 -190 396 -180 Q340 -170 330 -110 Q320 -170 264 -180 Q320 -190 330 -250Z"/>';
sticker('100',g(t(0,0)+t(0,18)+u+star+'<path d="M-200 -120H200V100H-200Z"/>'),g(`<g fill="#8a0f5a">${t(0,18)}</g><g fill="url(#sun)">${t(0,0)}</g><g clip-path="url(#up)" fill="#fff" opacity=".5">${t(0,0)}</g><g fill="#19e6ff" stroke="#19e6ff" stroke-width="10" stroke-linejoin="round">${u}</g><g fill="#fff">${star}</g>`),
{def:lin('sun',[[0,'#ffe23a'],[.45,'#ff8a2a'],[1,'#ff2f8a']])+'<clipPath id="up"><path d="M-400 -260H400V-90L-400 -50Z"/></clipPath>'});}

{const b='M470 80 L120 500 H340 L250 850 L660 390 H430 L590 80 Z';
sticker('bolt',`<path d="${b}"/>`,`<path d="${b}" fill="url(#gold)" stroke="url(#gold)" stroke-width="10" stroke-linejoin="round"/><path d="M590 80 L430 390 H660 L250 850 L372 448 H300 L470 80Z" fill="url(#side)" stroke="url(#side)" stroke-width="10" stroke-linejoin="round"/><path d="M462 116 L178 464" stroke="#fff" stroke-width="26" stroke-linecap="round"/><path d="M372 500 L318 690" stroke="#fff27a" stroke-width="18" stroke-linecap="round"/>`,{line:24,def:lin('side',[[0,'#ffb01a'],[1,'#ff5a1a']])});}

// A burst of light with a ring of splashes. It lies on the ground and glows.
for(const [name,ring,mid,halo] of [['burst','#ff8a24','#fff2a0','#ff8a1a'],['burst2','#35dcb4','#c8fff0','#2fb8ff']]){
  let seed=name.length*7;const u=()=>(seed=(seed*16807)%2147483647)/2147483647,at=(a,r)=>`${(500+Math.cos(a)*r).toFixed(1)} ${(500+Math.sin(a)*r).toFixed(1)}`;let drops='';
  for(let a=0;a<6.1;){const long=.18+u()*.42,r=300+u()*40;drops+=`<path d="M${at(a,r)}A${r} ${r} 0 0 1 ${at(a+long,r+14)}" stroke-width="${(26+u()*34).toFixed(0)}"/>`;a+=long+.16+u()*.12;}
  for(let k=0;k<13;k++){const a=k*.483+u()*.3,r=k%3?232+u()*20:392+u()*46;drops+=`<path d="M${at(a,r)}A${r} ${r} 0 0 1 ${at(a+.03+u()*.12,r)}" stroke-width="${(12+u()*20).toFixed(0)}"/>`;}
  save('st_'+name,0,0,1000,1000,`<defs>${rad('halo',500,500,500,[[0,mid,1],[.3,halo,.62],[.62,halo,.26],[1,halo,0]])}${rad('core',500,500,190,[[0,'#ffffff'],[.42,'#ffffff'],[.7,mid,.9],[1,mid,0]])}${blur('b6',6)}</defs><circle cx="500" cy="500" r="500" fill="url(#halo)"/>
<g fill="none" stroke-linecap="round"><g stroke="${mid}" opacity=".55" filter="url(#b6)">${drops}</g><g stroke="${ring}">${drops}</g></g><circle cx="500" cy="500" r="190" fill="url(#core)"/>
<g fill="#fff">${[0,1,2,3,4].map(k=>`<circle cx="${(500+Math.cos(k*1.31+.5)*(150+k*12)).toFixed(0)}" cy="${(500+Math.sin(k*1.31+.5)*(150+k*12)).toFixed(0)}" r="${9+k*2}"/>`).join('')}</g>`);
}
