const interval = 65;

function cameraError(error) {
  switch (error.name) {
    case 'NotAllowedError':
      return /system/i.test(error.message)
        ? '系统拒绝摄像头访问，请检查 Windows 的摄像头隐私设置'
        : '请在浏览器里允许摄像头，然后重试';
    case 'NotFoundError': return '浏览器没有找到摄像头';
    case 'NotReadableError': return '摄像头无法读取，请检查是否被其他程序占用';
    case 'TimeoutError': return '手势服务响应超时，请重试';
    default: return error.message || '无法连接摄像头';
  }
}

export function startHandCamera(video, onHands, onError) {
  const controller = new AbortController();
  const {signal} = controller;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', {alpha: false});
  let stream;
  let timer;
  let lastFrame = -1;

  function stop() {
    controller.abort();
    clearTimeout(timer);
    stream?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
  }

  function fail(error) {
    if (signal.aborted) return;
    stop();
    onError(cameraError(error));
  }

  async function detectFrame() {
    const started = performance.now();
    try {
      if (video.readyState >= 2 && video.currentTime !== lastFrame) {
        lastFrame = video.currentTime;
        const scale = Math.min(1, 640 / video.videoWidth, 480 / video.videoHeight);
        const width = Math.max(1, Math.round(video.videoWidth * scale));
        const height = Math.max(1, Math.round(video.videoHeight * scale));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        context.drawImage(video, 0, 0, width, height);
        const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .76));
        if (signal.aborted) return;
        const response = await fetch('/api/hands', {
          method: 'POST', body: jpeg, signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
        }).catch(error => {
          if (error.name === 'TypeError') throw new Error('本机手势服务未连接，请重试');
          throw error;
        });
        if (!response.ok) {
          const error = response.status === 503 ? (await response.json()).error : '本机手势服务无法处理摄像头画面';
          throw new Error(error);
        }
        const {hands} = await response.json();
        if (!signal.aborted) onHands(hands);
      }
      if (!signal.aborted) timer = setTimeout(detectFrame, Math.max(0, interval - (performance.now() - started)));
    } catch (error) {
      fail(error);
    }
  }

  async function connect() {
    if (signal.aborted) return;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('请通过本机服务地址打开页面后再启用摄像头');
      const media = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: 'user', width: {ideal: 640}, height: {ideal: 480}}, audio: false,
      });
      if (signal.aborted) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream = media;
      stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => fail(new Error('摄像头已断开，请重新开启手势控制')), {once: true}));
      video.srcObject = stream;
      await video.play();
      if (!signal.aborted) detectFrame();
    } catch (error) {
      fail(error);
    }
  }

  queueMicrotask(connect);
  return stop;
}
