import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cardTitle,ending,renamed,bands,search,frameLabels,printTerms} from './names.mjs';
import {printLanguage} from './print-language.mjs';

const print=name=>readFileSync(new URL('../../arena/print/'+name,import.meta.url),'utf8');

test('the standalone Studio previews the printed words and keeps raw proposals untouched', () => {
  const display=printLanguage(JSON.parse(JSON.stringify(printTerms)));
  for(const [code,name,title] of [
    ['BR-14','Frigo Camelo (Phép Sân)','Frigo Camelo (Phông Nền)'],
    ['BR-E5','Chimpanzini Bananini (Dung Hợp)','Chimpanzini Bananini (Cắt Ghép)'],
    ['BR-E5','Tên do người chơi nhập: LP','Tên do người chơi nhập: LP'],
    ['MỚI','Tuner','Tuner']]){
    const input=Object.freeze({name,code,text:'Trả 1.000 LP. Quái Link nhận 300 công.',theme:'Đồng bộ'});
    const shown=display.card(input);
    assert.equal(shown.name,title);
    assert.equal(shown.text,'Trả 1.000 Điểm sống. Quái Liên kết nhận 300 Công.');
    assert.equal(shown.text,renamed(input.text));
    assert.equal(input.name,name);
  }
});

test('terms agree on the card, in commands and in full sentences without changing ordinary words', () => {
  for (const [old,now] of [
    ['ATK','Công'],['DEF','Thủ'],['LP','Điểm sống'],['Tăng 300 công và 200 thủ.','Tăng 300 Công và 200 Thủ.'],
    ['Tăng 500 công và thủ','Tăng 500 Công và Thủ'],['So công với công','So Công với Công'],
    ['BỘ  35','BỘ BÀI  35'],['PHỤ  12','BỘ BÀI PHỤ  12'],
    ['CAO CẤP   /   CẤP 7   /   DD3','HIẾN TẾ   /   CẤP 7   /   DD3'],
    ['TRIỆU HỒI CAO CẤP','TRIỆU HỒI HIẾN TẾ'],
    ['Công 1.800 • Thủ 900','Công 1.800 • Thủ 900'],['ATK 900 DEF 0','Công 900 Thủ 0'],
    ['Trả 1.000 LP.','Trả 1.000 Điểm sống.'],['Điểm gốc (LP)','Điểm sống'],
    ['Quái đồng bộ','Quái Đồng bộ'],['Triệu hồi Dung hợp','Triệu hồi Dung hợp'],['Quái nghi lễ','Quái Nghi thức'],
    ['Triệu hồi Con lắc','Triệu hồi Con lắc'],['TRIỆU HỒI ĐỒNG BỘ','TRIỆU HỒI ĐỒNG BỘ'],
    ['Giao tranh','Pha Chiến đấu'],['Chính 1','Pha Chính 1'],['Sang Chính 2','Sang Pha Chính 2'],
    ['Vào pha Giao tranh.','Vào Pha Chiến đấu.'],['Sang pha Chính 2.','Sang Pha Chính 2.'],
    ['Khi nó phá quái trong giao tranh,','Khi nó phá quái bằng chiến đấu,'],
    ['Nếu lá này phá một quái trong giao tranh:','Nếu lá này phá một quái bằng chiến đấu:'],
    ['chịu sát thương trong giao tranh do lá này','chịu sát thương chiến đấu do lá này'],
    ['Trùm khẩu nghiệp thắng giao tranh','Trùm khẩu nghiệp hạ quái đối thủ'],
    ['Giao tranh và đáp trả','Chiến đấu và đáp trả'],['Vào giao tranh','Vào Pha Chiến đấu'],
    ['chịu sát thương trong giao tranh của bạn','chịu sát thương trong Pha Chiến đấu của bạn'],
    ['phá một quái trong giao tranh của đối thủ','phá một quái trong Pha Chiến đấu của đối thủ'],
    ['kết thúc pha giao tranh','kết thúc Pha Chiến đấu'],['Trong giao tranh của bạn','Trong Pha Chiến đấu của bạn'],
    ['vô hiệu lượt gọi đó','vô hiệu lần triệu hồi đó'],['Gọi Sen','Gọi Sen'],
    ['1 chính   /   0 phụ','Bộ bài chính: 1 / Bộ bài phụ: 0'],
    ['2 chính   /   15 phụ','Bộ bài chính: 2 / Bộ bài phụ: 15'],
    ['60 lá chính    /    15 lá phụ','Bộ bài chính: 60 / Bộ bài phụ: 15'],
    ['{0}    /    {1} chính    /    {2} phụ','{0}    /    Bộ bài chính: {1} / Bộ bài phụ: {2}'],
    ['Rút bài','Pha Rút'],['Chờ','Pha Chờ'],['Kết thúc','Pha Kết thúc'],['Kết thúc lượt','Kết thúc lượt'],
    ['Trong pha Chờ của bạn','Trong Pha Chờ của bạn'],['Chờ đối thủ','Chờ đối thủ'],
    ['Bộ phụ','Bộ bài phụ'],['BỘ PHỤ','BỘ BÀI PHỤ'],['Trả 1 lá về bộ phụ.','Trả 1 lá về Bộ bài phụ.'],
    ['Quái Link','Quái Liên kết'],['Quái Xyz','Quái Xyz'],['Tuner','Điều chỉnh'],['Cấp 7','Cấp 7'],['Hạng 4','Hạng 4'],
    ['Bộ bài','Bộ bài'],['Mộ','Mộ'],['Gọi Nghi lễ 1 quái.','Triệu hồi Nghi thức 1 quái.'],
    ['Main Deck có 61 lá, phải từ 40 tới 60.','Bộ bài chính có 61 lá, phải từ 40 tới 60.'],
    ['Extra Deck có 16 lá, tối đa 15.','Bộ bài phụ có 16 lá, tối đa 15.'],
    ['"Mèo "Hả?"" không nằm trong Extra Deck được.','Không thể xếp "Mèo "Hả?"" vào Bộ bài phụ.'],
    ['"Chimpanzini Bananini (Dung Hợp)" không nằm trong Main Deck được.','Không thể xếp "Chimpanzini Bananini (Cắt Ghép)" vào Bộ bài chính.'],
    ['"Chân Phải của Vũ Công Người Brazil" chỉ dùng tối đa 1 bản.','"Đá Chân Phải" chỉ dùng tối đa 1 bản.'],
    ['Tên bộ Main Deck của tôi','Tên bộ Main Deck của tôi'],
    ['Chưa thể tấn công đối thủ','Chưa thể tấn công đối thủ'],['Cầu thang','Cầu thang'],
    ['Thế công','Thế công'],['Bẫy phản công','Bẫy phản công'],['Đồng bộ khung hình','Đồng bộ khung hình'],
    ['Đang đồng bộ lại lượt','Đang đồng bộ lại lượt'],['Đối thủ tấn công thành công.','Đối thủ tấn công thành công.'],
    ['Nhập thủ công','Nhập thủ công'],['Nhập IPv4 thủ công','Nhập IPv4 thủ công'],
    ['Quái có công 1400 trở xuống','Quái có Công 1400 trở xuống'],['Tay Phải của Vũ Công Người Brazil','Vẫy Tay Phải'],
    ['Mảnh còn thiếu là Chân Trái.','Mảnh còn thiếu là Đá Chân Trái.'],
    ['Cái Chân Trái Ma Thuật','Cái Chân Trái Ma Thuật'],
    ['Nếu lá này được gọi thường hoặc gọi lật: rút 1 lá.','Nếu lá này được triệu hồi thường hoặc triệu hồi lật: rút 1 lá.'],
    ['Khi đối thủ sắp gọi đặc biệt quái: hiến tế quái trên tay.','Khi đối thủ sắp triệu hồi đặc biệt quái: hiến tế quái trên tay.'],
    ['Vào sân với 2.000 công, 1.800 thủ. Rút 2 lá.','Vào sân với 2.000 Công, 1.800 Thủ. Rút 2 lá.']]) {
    assert.equal(renamed(old),now);
    assert.equal(renamed(now),now);
  }
  assert.ok(search.some(row=>row.startsWith('atk|gắt')));
});

test('every active and shelved title still matches its printed name, including inside an event', () => {
  const data=name=>readFileSync(new URL('../../arena/data/'+name,import.meta.url),'utf8');
  const {names}=JSON.parse(data('card-names.json'));
  const titles=new Map(data('effects.jsonl').trim().split(/\r?\n/).map(JSON.parse).map(c=>[c.code,c.name]));
  for(const {code,name} of JSON.parse(data('source.json')).cards){
    const from=titles.get(code)??name, to=names[code][0];
    assert.equal(cardTitle(code,from),to,code);
    assert.equal(renamed(from),to,code);
    assert.equal(renamed(`Triệu hồi • ${from}`),`Triệu hồi • ${to}`,code);
    assert.equal(renamed(`${to} • 1800 công`),`${to} • 1800 Công`,code);
  }
});

test('the six phases and the stats stay Vietnamese on the whole card and in the event log', () => {
  for (const [id,label] of Object.entries({
    atk:'Công',def:'Thủ',life:'Điểm sống',level:'Cấp',monster:'Quái',spell:'Phép',trap:'Bẫy',
    deck:'Bộ bài',extra:'Bộ bài phụ',grave:'Mộ',draw:'Pha Rút',standby:'Pha Chờ',first:'Pha Chính 1',
    battle:'Pha Chiến đấu',second:'Pha Chính 2',end:'Pha Kết thúc',ordinary:'Triệu hồi thường',
    advance:'Triệu hồi hiến tế',special:'Triệu hồi đặc biệt',fusion:'Dung hợp',synchro:'Đồng bộ',
    xyz:'Xyz',link:'Liên kết',ritual:'Nghi thức'
  }))assert.equal(frameLabels[id],label,id);
  const {phrases}=JSON.parse(readFileSync(new URL('../../arena/data/card-words.json',import.meta.url),'utf8'));
  for(const [id,[vi]] of Object.entries(phrases)){
    const label=renamed(vi);
    assert.doesNotMatch(label,/\b(?:ATK|DEF|LP|Tuner|Link|Ritual|Synchro|Fusion|Extra Deck|Main Phase)\b|Nghi lễ|Bộ phụ|Pha Pha/i,`${id} / ${label}`);
    assert.equal(renamed(label),label,id);
  }
});

test('English rule phrases use the same stats and summons as the buttons', () => {
  const {phrases}=JSON.parse(readFileSync(new URL('../../arena/data/card-words.json',import.meta.url),'utf8'));
  for (const [key,word] of Object.entries({monster:'monster',unit_atk:'ATK',unit_def:'DEF',unit_level:'Level',unit_lp:'LP',
    summon:'Special Summon',fuse:'Fusion Summon',rite_over:'Ritual Summon',to_extra:'Extra Deck',end_battle:'Battle Phase',
    adj_tuner:'Tuner',how_normal:'Normal Summon',how_flip:'Flip Summon',how_special:'Special Summon',as_tribute:'Tribute'}))
    assert.ok(phrases[key][1].includes(word),`${key}: ${phrases[key][1]}`);
  for(const [key,[,text]] of Object.entries(phrases))
    assert.doesNotMatch(text,/\b(?:memes?|fans?|Diss|Guts|Hype|Peak|Workshop|Post(?:ed|s)?|Make Room|Pile-Up|Tag(?:ged)? In|Montage|DJ|Script Summon|Comment War)\b/i,key);
});

test('a Korean ending follows the name before it, also past a closing quote', () => {
  for (const [name,rest,said] of [['고양이','을 소환','를 소환'],['집게손','를 소환','을 소환'],['고양이','’은 강해요','’는 강해요'],['집게손','”가 와요','”이 와요'],
    ['서울','」으로 가요','」로 가요'],['집게손','\u0002’와 함께','\u0002’과 함께'],['고양이','’은하','’은하'],['고양이',' 이 카드',' 이 카드'],['CP27','’을','’을']])
    assert.equal(ending(name,rest),said);
});

test('the printed frame uses the names and colours of the app', () => {
  const window={MemeTerms:frameLabels};
  new Function('window','document','devicePixelRatio',print('card.js'))(window,{},1);
  const {types,subtypes,renderCard}=window.MemePrint;
  for (const [kind,style,old] of [['monster','normal','Quái thường'],['monster','effect','Quái hiệu ứng'],['monster','ritual','Quái nghi lễ'],
    ['monster','fusion','Quái dung hợp'],['monster','synchro','Quái đồng bộ'],['monster','xyz','Quái Xyz'],['monster','link','Quái Link'],
    ['spell','quickplay','Phép nhanh'],['spell','continuous','Phép liên tục'],['spell','field','Phép sân'],['spell','equip','Phép trang bị'],
    ['spell','ritual','Phép nghi lễ'],['trap','counter','Bẫy phản công'],['trap','continuous','Bẫy liên tục']])
    assert.equal((types[kind]+' '+subtypes[style]).toLowerCase(),renamed(old).toLowerCase());
  const card=(kind,style,more)=>renderCard({kind,style,level:4,atk:1800,def:1200,speed:2,scale:0,...more,original:{name:'A',code:'A1',arrows:[]}});
  assert.match(card('monster','effect',{tuner:true}),new RegExp('1800</b><small>'+renamed('ATK')+'</small>.*<small>'+renamed('DEF')+'</small><b>1200'));
  assert.match(card('monster','effect',{tuner:true,scale:3}),new RegExp(' • '+renamed('Tuner')+' • '+renamed('Thang')+' 3'));
  assert.match(card('monster','effect',{clan:'Quái GIF'}),/<span>Quái GIF • Hiệu ứng<\/span>/);
  assert.match(card('monster','xyz'),new RegExp('<small>'+renamed('HẠNG')+'</small>4'));
  assert.match(card('spell','quickplay'),new RegExp(renamed('Tốc độ').toUpperCase()+' 2'));
  assert.doesNotMatch(card('trap','counter'),/MẠNG|[345]G/);
  const css=print('card.css');
  ['fusion','synchro','xyz','ritual','link','spam'].forEach((style,i)=>
    assert.match(css,new RegExp('\\.card\\.monster\\.'+style+'\\{--lit:'+bands[i]+';'),style));
});
