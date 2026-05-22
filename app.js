// ─── Конфигурация треков ───────────────────────────────────────────────────
const BASE_URL = './audio';

const TRACKS = [
  { id: 1,  title: 'Вводная часть',                       duration: '2:48' },
  { id: 2,  title: 'Красногорская площадь. Святые врата', duration: '1:30' },
  { id: 3,  title: 'Житие Сергия. Надвратная церковь',    duration: '5:04' },
  { id: 4,  title: 'Соборная площадь',                    duration: '1:33' },
  { id: 5,  title: 'Троицкий собор',                      duration: '2:19' },
  { id: 6,  title: 'Троицкий собор. Внутри',              duration: '2:46' },
  { id: 7,  title: 'Патриаршие покои',                    duration: '0:46' },
  { id: 8,  title: 'Трапезная палата',                    duration: '1:21' },
  { id: 9,  title: 'Трапезная палата. Внутри',            duration: '1:28' },
  { id: 10, title: 'Успенский собор',                     duration: '1:13' },
  { id: 11, title: 'Успенский собор. Внутри',             duration: '2:09' },
  { id: 12, title: 'Усыпальница Годунова',                duration: '1:59' },
  { id: 13, title: 'Финал',                               duration: '4:22' },
  { id: 14, title: 'Трек 14',                             duration: '1:57' },
  { id: 15, title: 'Трек 15',                             duration: '1:47' },
  { id: 16, title: 'Трек 16',                             duration: '1:31' },
  { id: 17, title: 'Трек 17',                             duration: '2:19' },
  { id: 18, title: 'Трек 18',                             duration: '0:41' },
  { id: 19, title: 'Трек 19',                             duration: '1:59' },
  { id: 20, title: 'Трек 20',                             duration: '1:16' },
];

function trackUrl(id) {
  return `${BASE_URL}/${id}.mp3`;
}

// ─── Telegram WebApp ───────────────────────────────────────────────────────
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.expand();
  tg.ready();
}

// ─── Состояние плеера ──────────────────────────────────────────────────────
let currentIndex = 0;
let isPlaying = false;
const audio = new Audio();
audio.preload = 'metadata';

// ─── DOM-элементы ──────────────────────────────────────────────────────────
const screenList   = document.getElementById('screen-list');
const screenPlayer = document.getElementById('screen-player');
const screenFinal  = document.getElementById('screen-final');

const trackList    = document.getElementById('track-list');
const iosWarning   = document.getElementById('ios-warning');

const playerTrackNum = document.getElementById('player-track-num');
const playerTitle    = document.getElementById('player-title');
const progressBar    = document.getElementById('progress-bar');
const timeCurrent    = document.getElementById('time-current');
const timeTotal      = document.getElementById('time-total');
const iconPlay       = document.getElementById('icon-play');
const iconPause      = document.getElementById('icon-pause');
const coverImg       = document.getElementById('cover-img');
const coverIcon      = document.getElementById('cover-icon');

const btnPlay  = document.getElementById('btn-play');
const btnPrev  = document.getElementById('btn-prev');
const btnNext  = document.getElementById('btn-next');
const btnBack  = document.getElementById('btn-back15');
const btnFwd   = document.getElementById('btn-fwd15');
const btnRestart = document.getElementById('btn-restart');

// ─── iOS-предупреждение ────────────────────────────────────────────────────
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
if (isIOS) iosWarning.style.display = 'flex';

// ─── Рендер списка треков ──────────────────────────────────────────────────
function renderTrackList() {
  trackList.innerHTML = '';
  TRACKS.forEach((track, idx) => {
    const li = document.createElement('li');
    li.className = 'track-item' + (idx === currentIndex && isPlaying ? ' playing' : '');
    li.dataset.index = idx;
    li.innerHTML = `
      <div class="track-num">${track.id}</div>
      <div class="track-info">
        <div class="track-name">${track.title}</div>
        <div class="track-dur">${track.duration}</div>
      </div>
      <svg class="track-play-icon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
        <path d="M8 5v14l11-7z"/>
      </svg>
    `;
    li.addEventListener('click', () => openPlayer(idx, true));
    trackList.appendChild(li);
  });
}

// ─── Переключение экранов ──────────────────────────────────────────────────
function showScreen(name) {
  [screenList, screenPlayer, screenFinal].forEach(s => s.classList.remove('active'));
  if (name === 'list') {
    screenList.classList.add('active');
    updateBackButton('hide');
  } else if (name === 'player') {
    screenPlayer.classList.add('active');
    updateBackButton('show');
  } else if (name === 'final') {
    screenFinal.classList.add('active');
    updateBackButton('show');
  }
}

function updateBackButton(action) {
  if (!tg) return;
  if (action === 'show') {
    tg.BackButton.show();
    tg.BackButton.onClick(() => showScreen('list'));
  } else {
    tg.BackButton.hide();
  }
}

// ─── Открыть плеер ────────────────────────────────────────────────────────
function openPlayer(idx, autoPlay) {
  currentIndex = idx;
  updatePlayerUI();
  showScreen('player');
  if (autoPlay) {
    loadAndPlay();
  }
}

function updatePlayerUI() {
  const track = TRACKS[currentIndex];
  playerTrackNum.textContent = `${track.id} / ${TRACKS.length}`;
  playerTitle.textContent = track.title;

  btnPrev.disabled = currentIndex === 0;
  btnNext.disabled = currentIndex === TRACKS.length - 1;

  // Обложки: если нет картинки — показываем иконку
  coverImg.style.display = 'none';
  coverIcon.style.display = 'flex';

  updatePlayPauseIcon();
  renderTrackList();
}

function updatePlayPauseIcon() {
  iconPlay.style.display  = isPlaying ? 'none' : 'block';
  iconPause.style.display = isPlaying ? 'block' : 'none';
}

// ─── Загрузка и воспроизведение ───────────────────────────────────────────
function loadAndPlay() {
  const url = trackUrl(TRACKS[currentIndex].id);
  if (audio.src !== new URL(url, location.href).href) {
    audio.src = url;
    audio.load();
  }
  const promise = audio.play();
  if (promise !== undefined) {
    promise.catch(err => console.warn('Autoplay blocked:', err));
  }
}

function togglePlay() {
  if (audio.paused) {
    if (!audio.src) loadAndPlay();
    else audio.play().catch(err => console.warn('Play error:', err));
  } else {
    audio.pause();
  }
}

// ─── Аудио-события ────────────────────────────────────────────────────────
audio.addEventListener('play', () => {
  isPlaying = true;
  updatePlayPauseIcon();
  renderTrackList();
  updateMediaSession();
});

audio.addEventListener('pause', () => {
  isPlaying = false;
  updatePlayPauseIcon();
  renderTrackList();
});

audio.addEventListener('ended', () => {
  isPlaying = false;
  if (currentIndex < TRACKS.length - 1) {
    currentIndex++;
    updatePlayerUI();
    loadAndPlay();
  } else {
    showScreen('final');
    updatePlayPauseIcon();
  }
});

audio.addEventListener('timeupdate', () => {
  if (!audio.duration) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  progressBar.value = pct;
  progressBar.style.setProperty('--progress', `${pct}%`);
  timeCurrent.textContent = formatTime(audio.currentTime);
});

audio.addEventListener('loadedmetadata', () => {
  timeTotal.textContent = formatTime(audio.duration);
});

audio.addEventListener('error', (e) => {
  console.error('Audio error:', e);
});

// ─── Прогресс-бар ─────────────────────────────────────────────────────────
progressBar.addEventListener('input', () => {
  if (audio.duration) {
    audio.currentTime = (progressBar.value / 100) * audio.duration;
  }
});

// ─── Кнопки управления ────────────────────────────────────────────────────
btnPlay.addEventListener('click', togglePlay);

btnBack.addEventListener('click', () => {
  audio.currentTime = Math.max(0, audio.currentTime - 15);
});

btnFwd.addEventListener('click', () => {
  audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15);
});

btnPrev.addEventListener('click', () => {
  if (currentIndex > 0) {
    currentIndex--;
    updatePlayerUI();
    loadAndPlay();
  }
});

btnNext.addEventListener('click', () => {
  if (currentIndex < TRACKS.length - 1) {
    currentIndex++;
    updatePlayerUI();
    loadAndPlay();
  } else {
    audio.pause();
    showScreen('final');
  }
});

btnRestart.addEventListener('click', () => {
  audio.pause();
  audio.src = '';
  currentIndex = 0;
  isPlaying = false;
  progressBar.value = 0;
  timeCurrent.textContent = '0:00';
  timeTotal.textContent = '0:00';
  renderTrackList();
  showScreen('list');
});

// ─── MediaSession API (фоновое воспроизведение на iOS) ────────────────────
function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  const track = TRACKS[currentIndex];
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: 'Шеин. Путешествия',
    album: 'Аудиогид по Лавре',
  });
  navigator.mediaSession.setActionHandler('play',         () => audio.play());
  navigator.mediaSession.setActionHandler('pause',        () => audio.pause());
  navigator.mediaSession.setActionHandler('previoustrack', () => {
    if (currentIndex > 0) { currentIndex--; updatePlayerUI(); loadAndPlay(); }
  });
  navigator.mediaSession.setActionHandler('nexttrack', () => {
    if (currentIndex < TRACKS.length - 1) { currentIndex++; updatePlayerUI(); loadAndPlay(); }
  });
  navigator.mediaSession.setActionHandler('seekbackward', () => {
    audio.currentTime = Math.max(0, audio.currentTime - 15);
  });
  navigator.mediaSession.setActionHandler('seekforward', () => {
    audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15);
  });
}

// ─── Утилиты ──────────────────────────────────────────────────────────────
function formatTime(secs) {
  if (isNaN(secs)) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── Инициализация ────────────────────────────────────────────────────────
renderTrackList();
showScreen('list');
