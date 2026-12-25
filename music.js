const controls = document.querySelector('#music-controls');
const summary = controls.querySelector('summary');
const audio = document.querySelector('#background-music');
const label = document.querySelector('#music-label');
const trackSelect = document.querySelector('#music-track');
const message = document.querySelector('#music-message');
const playButton = document.querySelector('#music-play');
let listRequest = 0;
let playbackRequest = 0;

function updatePlayback() {
  label.textContent = audio.paused ? '音乐' : '音乐播放中';
  playButton.textContent = audio.paused ? '播放' : '暂停';
}

async function play() {
  const request = ++playbackRequest;
  message.textContent = '';
  try {
    await audio.play();
  } catch (error) {
    if (request !== playbackRequest || error.name === 'AbortError') return;
    message.textContent = '无法播放这首曲子，请选择其他曲目。';
    updatePlayback();
  }
}

async function refreshTracks() {
  const request = ++listRequest;
  if (trackSelect.disabled) message.textContent = '正在读取曲目…';
  try {
    const response = await fetch('/api/music', {cache: 'no-store'});
    if (!response.ok) throw new Error('Music catalog unavailable');
    const tracks = await response.json();
    if (request !== listRequest) return;
    const currentSource = audio.getAttribute('src');
    const selected = tracks.find(track => track.url === currentSource) ?? tracks[0];
    trackSelect.replaceChildren(...tracks.map(track => new Option(track.name, track.url)));
    trackSelect.disabled = playButton.disabled = !selected;
    if (selected) trackSelect.value = selected.url;
    if (currentSource !== (selected?.url ?? null)) {
      playbackRequest++;
      audio.pause();
      if (selected) audio.src = selected.url;
      else {
        audio.removeAttribute('src');
        audio.load();
      }
    }
    message.textContent = selected ? '' : '把歌曲放入项目的 music 文件夹后，重新打开音乐面板。';
  } catch {
    if (request === listRequest) message.textContent = '无法读取曲目，重新打开音乐面板可重试。';
  }
}

trackSelect.addEventListener('change', () => {
  audio.src = trackSelect.value;
  play();
});
playButton.addEventListener('click', () => {
  if (audio.paused) play();
  else audio.pause();
});
audio.addEventListener('play', updatePlayback);
audio.addEventListener('pause', updatePlayback);
audio.addEventListener('error', () => {
  if (audio.hasAttribute('src')) message.textContent = '无法加载这首曲子，请选择其他曲目。';
  updatePlayback();
});
controls.addEventListener('toggle', () => { if (controls.open) refreshTracks(); });
document.addEventListener('pointerdown', event => {
  if (controls.open && !controls.contains(event.target)) controls.open = false;
});
controls.addEventListener('keydown', event => {
  if (controls.open && event.key === 'Escape') {
    event.preventDefault();
    controls.open = false;
    summary.focus();
  }
});
