import {execFileSync} from 'node:child_process';
import {constants, copyFileSync, existsSync, linkSync, mkdtempSync, readFileSync, rmSync, rmdirSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// One set of frame numbers drives the video, chapter markers and the
// reviewer's jump back to the exact original frame. All ranges are half-open.
// {file:"demo.mp4", frames:120, list:[{origin:"tour.mp4",source:45,start:0,title:"Sảnh"}]}
export function ranges(plan,probe) {
  const {frames,list}=plan;
  if(!Number.isSafeInteger(frames)||frames<=0||!Array.isArray(list)||list[0]?.start!==0)
    throw Error('Thiếu số khung hoặc mốc đầu');
  let size;
  return list.map(({origin,source,start,title},i)=>{
    const end=i+1<list.length?list[i+1].start:frames;
    if(![source,start,end].every(Number.isSafeInteger)||source<0||end<=start||end>frames||
       typeof origin!=='string'||!/^[-\w. ]+\.mp4$/i.test(origin)||origin===plan.file||
       typeof title!=='string'||!title.trim()||title!==title.trim()||/[\u0000-\u001f]/.test(title))
      throw Error('Sai đoạn '+(i+1));
    const {streams}=probe(origin),v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio');
    const count=end-start;
    if(!v||v.avg_frame_rate!=='30/1'||v.r_frame_rate!=='30/1'||!(+v.nb_frames>=source+count)||
       !a||!(+a.duration+1/30>=(source+count)/30))throw Error('Thiếu hình 30 fps hoặc âm trong '+origin);
    size??=[v.width,v.height];
    if(v.width!==size[0]||v.height!==size[1])throw Error('Khác độ phân giải ở '+origin);
    return {start,end,origin,source,title,count};
  });
}
export const media=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_chapters','-of','json',file]));

export function highlights(plan,output) {
  if(existsSync(output)||!output.endsWith('.mp4')||basename(output)!==plan.file)
    throw Error('Chọn tên MP4 mới trùng với tên trong danh sách cắt');
  const folder=dirname(output),known=new Map();
  const parts=ranges(plan,name=>{
    if(!known.has(name))known.set(name,media(join(folder,name)));
    return known.get(name);
  });
  film(output,plan.frames,parts.map(p=>({...p,file:join(folder,p.origin)})),parts);
}
// Pieces give the picture and sound, marks the chapters. Both end where the film does.
export function film(output,frames,pieces,marks) {
  const meta=[';FFMETADATA1'],inputs=[],filters=[],streams=[];
  // Stereo game audio is resampled once, then bounded in samples. A short
  // fade on each splice prevents a click when cutting across a sound cue.
  for(const [i,{file,source,count}] of pieces.entries()){
    inputs.push('-threads','2','-ss',(source/30).toFixed(9),'-t',((count+1)/30).toFixed(9),'-i',file);
    const fade=Math.min(.015,count/90);
    filters.push('['+i+':v:0]trim=end_frame='+count+',setpts=N/(30*TB),setsar=1,format=yuv420p[v'+i+']');
    filters.push('['+i+':a:0]aresample=48000,apad=whole_len='+count*1600+',atrim=end_sample='+count*1600+
      ',asetpts=PTS-STARTPTS,afade=t=in:d='+fade+',afade=t=out:st='+(count/30-fade)+':d='+fade+'[a'+i+']');
    streams.push('[v'+i+'][a'+i+']');
  }
  for(const {start,end,title} of marks)
    meta.push('[CHAPTER]','TIMEBASE=1/30','START='+start,'END='+end,'title='+title.replace(/[\\;#=]/g,'\\$&'));
  filters.push(streams.join('')+'concat=n='+pieces.length+':v=1:a=1[v][a]');
  const temp=mkdtempSync(join(dirname(output),'.duel-cuts-')),chapters=join(temp,'markers.txt'),partial=join(temp,'cuts.mp4');
  try{
    writeFileSync(chapters,meta.join('\n')+'\n');
    execFileSync('ffmpeg',['-v','error','-xerror','-n','-nostdin',...inputs,'-f','ffmetadata','-i',chapters,
      '-filter_complex_threads','3','-filter_complex',filters.join(';'),'-map','[v]','-map','[a]','-map_chapters',String(pieces.length),
      '-c:v','libx264','-r','30','-threads','5','-crf','15','-preset','veryfast','-pix_fmt','yuv420p',
      '-c:a','aac','-b:a','224k','-movflags','+faststart',partial],{stdio:'inherit'});
    const info=media(partial),v=info.streams.find(s=>s.codec_type==='video'),a=info.streams.find(s=>s.codec_type==='audio');
    if(+v?.nb_frames!==frames||v.avg_frame_rate!=='30/1'||!(Math.abs(+a?.duration-frames/30)<.002)||
       info.chapters.length!==marks.length||info.chapters.some((c,i)=>c.tags?.title!==marks[i].title||
       !(Math.abs(+c.start_time-marks[i].start/30)<.001&&Math.abs(+c.end_time-marks[i].end/30)<.001)))
      throw Error('Sai khung, âm hoặc mốc sau khi cắt');
    execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-threads','4','-i',partial,'-f','null','-']);
    try{linkSync(partial,output)}
    catch(e){
      if(!['ENOSYS','EPERM','ENOTSUP','EOPNOTSUPP','EINVAL'].includes(e.code))throw e;
      copyFileSync(partial,output,constants.COPYFILE_EXCL);
    }
    console.log('Đạt · '+frames+' khung · '+marks.length+' cảnh · '+output);
  }finally{
    rmSync(chapters,{force:true});rmSync(partial,{force:true});rmdirSync(temp);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length!==4)throw Error('node scripts/review/highlights.mjs <mốc.json> <tệp mới.mp4>');
  highlights(JSON.parse(readFileSync(resolve(process.argv[2]),'utf8').replace(/^\uFEFF/,'')),resolve(process.argv[3]));
}
