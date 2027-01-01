import {execFileSync, spawnSync} from 'node:child_process';
import {constants, copyFileSync, existsSync, linkSync, readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync, rmdirSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

export function chapters(done, rows, files, log='') {
  const pass = /^PASS movie (\d+)$/.exec(done.trim());
  if (!pass) throw Error('Chưa quay xong');
  // Unity substitutes silence for an absent cue and can still write a complete WAV.
  if (!files.includes('audio.wav') || /Missing sound /i.test(log)) throw Error('Bản quay thiếu âm thanh');
  const frames = Number(pass[1]);
  const names = new Set(files.filter(f => /^\d+\.jpg$/i.test(f)));
  if (!frames || frames !== names.size) throw Error('Sai số khung');
  for (let i=0; i<frames; i++)
    if (!names.has(String(i).padStart(5,'0')+'.jpg')) throw Error('Thiếu khung '+i);
  let previous = -1;
  const list = rows.trimEnd().split(/\r?\n/).map(row => {
    const m = /^(\d+)\t([^\t\r\n]+)$/.exec(row);
    if (!m || +m[1] <= previous || +m[1] >= frames || !m[2].trim()) throw Error('Sai mốc '+row);
    previous = +m[1];
    return {start:previous, title:m[2]};
  });
  if (list[0].start !== 0) throw Error('Thiếu mốc đầu');
  return {frames, list};
}

function movieInputs(source,temp) {
  if (source.toLowerCase().endsWith('.zip')) {
    const script=fileURLToPath(new URL('./zipframes.py',import.meta.url));
    const prefix=['-I','-B',script,source], audio=join(temp,'audio.wav');
    const {token,done,rows,files}=JSON.parse(execFileSync('python',[...prefix,'probe',audio],
      {encoding:'utf8',maxBuffer:10*1024*1024}));
    return {...chapters(done,rows,files), audio,
      input:['-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0'],
      run:args=>execFileSync('python',[...prefix,'encode',token,...args],{stdio:'inherit'})};
  }
  if (existsSync(join(source,'failure.txt'))) throw Error('Kịch bản có lỗi');
  const read = name => readFileSync(join(source,name),'utf8');
  const files=readdirSync(source);
  return {...chapters(read('done.txt'),read('chapters.tsv'),files,files.includes('player.log')?read('player.log'):''),
    audio:join(source,'audio.wav'),input:['-framerate','30','-i',join(source,'%05d.jpg')],
    run:args=>execFileSync('ffmpeg',args,{stdio:'inherit'})};
}

// Game sound is quiet with short hits far above it. With no room for those hits loudnorm rides the volume
// up and down, in two passes too. So they are cut first, and the second pass is one steady gain.
export function loudness(audio) {
  const norm='loudnorm=I=-16:TP=-1.5:LRA=50';
  const measure=before=>{
    const {stderr,status}=spawnSync('ffmpeg',['-hide_banner','-nostdin','-i',audio,'-vn','-af',before+norm+':print_format=json','-f','null','-'],
      {encoding:'utf8',maxBuffer:10*1024*1024});
    if(status!==0)throw Error('Không đo được độ to '+audio);
    return JSON.parse(stderr.slice(stderr.lastIndexOf('{'),stderr.lastIndexOf('}')+1));
  };
  let gain=-16-measure('').input_i;
  if(!Number.isFinite(gain))return 'anull'; // Silence has no level.
  // Cutting takes some level away, so the gain grows and may ask for a lower cut.
  for(let n=0;n<6;n++){
    const cut='aresample=192000,alimiter=level=false:latency=true:limit='+Math.min(1,Math.max(.0625,10**((-3-gain)/20))).toFixed(5)+
      ',aresample=48000,';
    const m=measure(cut);
    gain=-16-m.input_i;
    if(+m.input_tp+gain<=-1.5)return cut+norm+':linear=true:measured_I='+m.input_i+':measured_TP='+m.input_tp+
      ':measured_LRA='+m.input_lra+':measured_thresh='+m.input_thresh+',aresample=48000';
  }
  throw Error('Tiếng chênh quá lớn, không nâng đều được '+audio);
}

export function render(source, output) {
  if (existsSync(output) || !output.endsWith('.mp4')) throw Error('Chọn tên MP4 mới');
  const temp = mkdtempSync(join(dirname(output),'.duel-film-'));
  const file = join(temp,'chapters.txt');
  const partial = join(temp,'video.mp4');
  try {
    const {frames,list,input,audio,run}=movieInputs(source,temp);
    const meta=[';FFMETADATA1'];
    list.forEach(({start,title},i) => meta.push('[CHAPTER]','TIMEBASE=1/30','START='+start,
      'END='+(list[i+1]?.start??frames),'title='+title.replace(/[\\;#=]/g,'\\$&')));
    writeFileSync(file,meta.join('\n')+'\n');
    run(['-nostdin','-n','-v','error','-xerror',...input,
      '-i',audio,'-f','ffmetadata','-i',file,'-map','0:v','-map','1:a','-map_chapters','2',
      '-af',loudness(audio),'-c:v','libx264','-threads','6','-preset','veryfast','-crf','15','-pix_fmt','yuv420p',
      '-c:a','aac','-b:a','224k','-movflags','+faststart',partial]);
    const info = JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_chapters','-of','json',partial]));
    const v=info.streams.find(s=>s.codec_type==='video'), a=info.streams.find(s=>s.codec_type==='audio');
    if (+v?.nb_frames!==frames || v.avg_frame_rate!=='30/1' || !a || !(Math.abs(a.duration-frames/30)<1/30) ||
      info.chapters.length!==list.length || info.chapters.some((c,i)=>c.tags.title!==list[i].title ||
        Math.abs(+c.start_time-list[i].start/30)>.001)) throw Error('Sai hình, âm hoặc mốc');
    // A second render can finish while FFmpeg is still running. Publish the
    // verified file without replacing its result, even on a shared workspace.
    try { linkSync(partial,output) }
    catch (e) {
      if (!['ENOSYS','EPERM','ENOTSUP','EOPNOTSUPP','EINVAL'].includes(e.code)) throw e;
      copyFileSync(partial,output,constants.COPYFILE_EXCL);
    }
    console.log('Đạt · '+frames+' khung · '+list.length+' cảnh · '+output);
  } finally {
    rmSync(join(temp,'audio.wav'),{force:true});
    rmSync(file,{force:true});
    rmSync(partial,{force:true});
    rmdirSync(temp);
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length!==4)throw Error('node scripts/review/reel.mjs <thư mục movie QA hoặc ZIP từ frames.ps1> <tệp mới.mp4>');
  render(resolve(process.argv[2]),resolve(process.argv[3]));
}
