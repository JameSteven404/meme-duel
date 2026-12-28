import {existsSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {film, media, ranges} from './highlights.mjs';

// Whole films one after another. Each keeps its own chapters, moved by the length of those before it.
export function timeline(files,probe=media) {
  const known=new Map(files.map(f=>[basename(f),{file:f,...probe(f)}]));
  if(files.length<2||known.size!==files.length)throw Error('Cần ít nhất hai phần phim khác tên');
  let frames=0;
  const list=[],marks=[];
  for(const [origin,{streams,chapters}] of known){
    const title=origin.replace(/\.mp4$/i,'');
    const own=chapters.map(c=>({start:Math.round(c.start_time*30),title:c.tags?.title??title}));
    if(own[0]?.start!==0)own.unshift({start:0,title});
    marks.push(...own.map(m=>({...m,start:m.start+frames})));
    list.push({origin,source:0,start:frames,title});
    frames+=+streams.find(s=>s.codec_type==='video')?.nb_frames;
  }
  const pieces=ranges({frames,list},name=>known.get(name)).map(p=>({...p,file:known.get(p.origin).file}));
  return {frames,pieces,marks:marks.map((m,i)=>({...m,end:marks[i+1]?.start??frames}))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [output,...files]=process.argv.slice(2).map(f=>resolve(f));
  if(files.length<2)throw Error('node scripts/review/join.mjs <tệp mới.mp4> <phần 1.mp4> <phần 2.mp4> …');
  if(existsSync(output)||!output.endsWith('.mp4'))throw Error('Chọn tên MP4 mới');
  const {frames,pieces,marks}=timeline(files);
  film(output,frames,pieces,marks);
}
