import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renamed,bands,search} from './names.mjs';

const print=name=>readFileSync(new URL('../../arena/print/'+name,import.meta.url),'utf8');

test('the rules read the same in JavaScript as in the app', () => {
  for (const [old,now] of [['Đánh quái thủ vẫn gây sát thương chênh lệch.','Đánh meme ở thế lì vẫn gây sát thương chênh lệch.'],
    ['Công','Gắt'],['Bẫy phản công','Bẫy chốt hạ'],['Chưa thể tấn công đối thủ','Chưa thể tấn công đối thủ'],['Cầu thang','Cầu thang'],
    ['Tay Phải của Vũ Công Người Brazil','Vẫy Tay Phải']]) assert.equal(renamed(old),now);
  assert.ok(search.some(row=>row.startsWith('atk|gắt')));
});

test('the printed frame uses the names and colours of the app', () => {
  const window={};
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
  assert.match(card('monster','effect',{clan:'Meme GIF'}),/<span>Meme GIF • Hiệu ứng<\/span>/);
  assert.match(card('monster','xyz'),new RegExp('<small>'+renamed('HẠNG')+'</small>4'));
  assert.match(card('spell','quickplay'),new RegExp(renamed('Tốc độ').toUpperCase()+' 4G'));
  const css=print('card.css');
  ['fusion','synchro','xyz','ritual','link','spam'].forEach((style,i)=>
    assert.match(css,new RegExp('\\.card\\.monster\\.'+style+'\\{--lit:'+bands[i]+';'),style));
});
