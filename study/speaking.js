// Count microphone signal above a speech-band energy threshold only while recording.
// The meter is an activity estimate, not recognition or pronunciation grading.
export async function beginSpeaking(onTick, onComplete, onError) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.AudioContext) {
    throw new Error('此浏览器无法录音。可在 Safari 打开，或使用手动补录。');
  }
  const context = new AudioContext();
  let stream;
  try {
    await context.resume();
    stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1250;
    filter.Q.value = .45;
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(filter).connect(analyser);
    analyser.fftSize = 1024;
    const samples = new Float32Array(analyser.fftSize);
    const recorder = new MediaRecorder(stream);
    const blobs = [];
    let active = 0;
    let last = performance.now();
    const started = last;
    let timer;
    let stopping = false;
    function release() {
      clearInterval(timer);
      stream.getTracks().forEach(track=>track.stop());
      context.close().catch(()=>{});
    }
    function stop() {
      if (stopping) return;
      stopping = true;
      clearInterval(timer);
      if (recorder.state !== 'inactive') recorder.stop();
    }
    recorder.ondataavailable = event => { if (event.data.size) blobs.push(event.data); };
    recorder.onerror = event => {
      stopping = true;
      release();
      onError(event.error ?? new Error('录音失败'));
    };
    recorder.onstop = () => {
      const duration = Math.floor((performance.now()-started)/1000);
      const seconds = Math.min(duration,Math.floor(active/1000));
      const blob = new Blob(blobs,{type:recorder.mimeType.split(';')[0] || blobs[0]?.type || 'audio/webm'});
      release();
      onComplete({duration,seconds,blob});
    };
    for (const track of stream.getTracks()) track.addEventListener('ended',stop,{once:true});
    recorder.start(1000);
    timer = setInterval(() => {
      const now = performance.now();
      const elapsed = Math.min(150,now-last);
      last = now;
      if (!document.hidden && context.state==='running' && recorder.state==='recording') {
        analyser.getFloatTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum,value)=>sum+value*value,0)/samples.length);
        if (rms>=.018) active += elapsed;
      }
      onTick(Math.floor(active/1000),Math.floor((now-started)/1000));
      if (now-started>=300000) stop();
    },100);
    return stop;
  } catch (error) {
    stream?.getTracks().forEach(track=>track.stop());
    await context.close().catch(()=>{});
    throw error;
  }
}
