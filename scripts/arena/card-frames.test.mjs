import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import test from 'node:test';

const data=name=>JSON.parse(readFileSync(new URL('../../arena/data/'+name+'.json',import.meta.url),'utf8'));

// Pictures of fan-made cards. The frame, name bar and text box around the joke are Konami's.
const framed=new Set(['hieu-roi-dung-noi-nua','hieu-roi-dung-noi-nua-1','may-da-kich-hoat-bai-bay-cua-tao',
    'may-da-kich-hoat-bai-bay-cua-tao-1','thay-ba-xin-pelu-dung-phan-nua-f1','thi-1','thuc-tinh-de-c1',
    'toi-ghet-loai-rickroll-moi-nay-tren-p1','y-kien-hay-day-nhung','y-kien-hay-day-nhung-1']);

test('no print shows a whole Yu-Gi-Oh! card frame',()=>{
    const plan=data('illustrations');
    const whole=data('source').cards.filter(({code,art})=>{
        const p=plan[code]??{file:art+'.webp'};
        return p.mode!=='pending' && framed.has(basename(p.original??p.file,'.webp')) && !(p.sourceRegion??p.region);
    }).map(c=>c.code);
    assert.deepEqual(whole,[]);
});
