import './style.css';

const assetUrl = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;

const tracks = [
  { title: 'first light', artist: 'prism motel', file: '/audio/first-light.mp3', cover: '/art/cover-000.jpg', duration: '0:36', seconds: 36, mode: 'orbit field', deckMode: 'ORBIT / SOFT', note: 'warm synths for a room slowly waking up.', vibe: 'dawn / soft', accent: '#D7FF57', rgb: '215,255,87', energy: 62, pattern: 'orbit', tempo: 92 },
  { title: 'neon static', artist: 'afterimage club', file: '/audio/neon-static.mp3', cover: '/art/cover-001.jpg', duration: '0:36', seconds: 36, mode: 'tunnel pulse', deckMode: 'TUNNEL / BRIGHT', note: 'city lights, chrome floors, absolutely no sleep.', vibe: 'night / sharp', accent: '#7FE7FF', rgb: '127,231,255', energy: 88, pattern: 'tunnel', tempo: 128 },
  { title: 'soft collision', artist: 'velvet errors', file: '/audio/soft-collision.mp3', cover: '/art/cover-002.jpg', duration: '0:36', seconds: 36, mode: 'ribbon drift', deckMode: 'RIBBON / FLUID', note: 'a slow-motion crush with a little static around the edges.', vibe: 'float / liquid', accent: '#CBA6FF', rgb: '203,166,255', energy: 54, pattern: 'ribbon', tempo: 76 },
  { title: 'heat map', artist: 'sunday service', file: '/audio/heat-map.mp3', cover: '/art/cover-003.jpg', duration: '0:36', seconds: 36, mode: 'petal bloom', deckMode: 'PETAL / WARM', note: 'sun on concrete. windows down. no destination.', vibe: 'sun / kinetic', accent: '#FF9B5B', rgb: '255,155,91', energy: 76, pattern: 'petal', tempo: 116 },
  { title: 'after the rain', artist: 'small weather', file: '/audio/after-the-rain.mp3', cover: '/art/cover-004.jpg', duration: '0:36', seconds: 36, mode: 'grid memory', deckMode: 'GRID / DEEP', note: 'the street is still shining and everything feels possible.', vibe: 'blue hour / deep', accent: '#FF78B9', rgb: '255,120,185', energy: 68, pattern: 'grid', tempo: 104 },
];

const $ = (selector) => document.querySelector(selector);
const audio = $('#audio');
const canvas = $('#visualizer');
const ctx = canvas.getContext('2d');
const trackList = $('#trackList');
const playButton = $('#playButton');
const seekBar = $('#seekBar');
const volumeBar = $('#volumeBar');
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
const analyser = audioContext.createAnalyser();
const source = audioContext.createMediaElementSource(audio);
analyser.fftSize = 256;
analyser.smoothingTimeConstant = .82;
source.connect(analyser);
analyser.connect(audioContext.destination);
const frequencyData = new Uint8Array(analyser.frequencyBinCount);

let currentIndex = 0;
let currentTrack = tracks[0];
let rafId;
let visualTime = 0;
let lastDraw = performance.now();
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function renderTrackList() {
  trackList.innerHTML = tracks.map((track, index) => `
    <article class="track-card ${index === currentIndex ? 'active' : ''}" data-index="${index}" style="--card-accent:${track.accent}; --art-rotate:${-20 + index * 19}deg">
      <div class="track-number">0${index + 1} / 05</div>
      <div class="track-art" aria-hidden="true"><img src="${assetUrl(track.cover)}" alt="" loading="lazy" /></div>
      <div class="track-name">${track.title}</div>
      <div class="track-meta"><span>${track.vibe}</span><span class="track-duration">${track.duration}</span></div>
    </article>
  `).join('');
  trackList.querySelectorAll('.track-card').forEach((card) => card.addEventListener('click', () => selectTrack(Number(card.dataset.index), true)));
}

function setAccent(track) {
  document.documentElement.style.setProperty('--accent', track.accent);
  document.documentElement.style.setProperty('--accent-rgb', track.rgb);
  $('.ambient-one').style.background = `rgb(${track.rgb})`;
  $('.ambient-two').style.background = `rgb(${track.rgb})`;
}

function selectTrack(index, autoplay = false) {
  currentIndex = (index + tracks.length) % tracks.length;
  currentTrack = tracks[currentIndex];
  audio.src = assetUrl(currentTrack.file);
  audio.load();
  $('#trackTitle').textContent = currentTrack.title;
  $('#centerTitle').textContent = currentTrack.title;
  $('#trackArtist').textContent = `by ${currentTrack.artist}`;
  $('#trackNote').textContent = currentTrack.note;
  $('#modeLabel').textContent = currentTrack.mode;
  $('#deckMode').textContent = currentTrack.deckMode;
  $('#duration').textContent = currentTrack.duration;
  $('.corner-tl').textContent = `0${currentIndex + 1} / 05`;
  $('.corner-br').textContent = `0:00 / ${currentTrack.duration}`;
  $('#energyLabel').textContent = `energy / ${currentTrack.energy}%`;
  setAccent(currentTrack);
  renderTrackList();
  if (autoplay) play();
}

async function play() {
  try {
    if (audioContext.state === 'suspended') await audioContext.resume();
    await audio.play();
    playButton.classList.add('is-playing');
    playButton.setAttribute('aria-label', 'Pause selected track');
    $('#statusText').textContent = 'signal is live';
  } catch (error) {
    $('#statusText').textContent = 'press play to start';
  }
}
function pause() { audio.pause(); playButton.classList.remove('is-playing'); playButton.setAttribute('aria-label', 'Play selected track'); $('#statusText').textContent = 'paused / holding'; }
function togglePlay() { audio.paused ? play() : pause(); }
function formatTime(seconds) { if (!Number.isFinite(seconds)) return '0:00'; return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`; }

playButton.addEventListener('click', togglePlay);
$('#prevButton').addEventListener('click', () => selectTrack(currentIndex - 1, true));
$('#nextButton').addEventListener('click', () => selectTrack(currentIndex + 1, true));
$('#shuffleButton').addEventListener('click', () => { let next = currentIndex; while (next === currentIndex) next = Math.floor(Math.random() * tracks.length); selectTrack(next, true); });
volumeBar.addEventListener('input', (event) => { audio.volume = Number(event.target.value); $('#volumeLabel').textContent = Math.round(audio.volume * 100); });
seekBar.addEventListener('input', (event) => { if (audio.duration) audio.currentTime = (Number(event.target.value) / 100) * audio.duration; });
audio.addEventListener('timeupdate', () => { const progress = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0; seekBar.value = progress; seekBar.style.setProperty('--progress', `${progress}%`); $('#currentTime').textContent = formatTime(audio.currentTime); $('.corner-br').textContent = `${formatTime(audio.currentTime)} / ${currentTrack.duration}`; });
audio.addEventListener('ended', () => selectTrack(currentIndex + 1, true));
audio.volume = .78;

function resizeCanvas() { const rect = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.max(1, rect.width * dpr); canvas.height = Math.max(1, rect.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
window.addEventListener('resize', resizeCanvas);

function drawBackground(width, height) {
  ctx.clearRect(0, 0, width, height);
  const gradient = ctx.createRadialGradient(width * .5, height * .5, 0, width * .5, height * .5, Math.max(width, height) * .72);
  gradient.addColorStop(0, `rgba(${currentTrack.rgb}, .065)`);
  gradient.addColorStop(.52, 'rgba(9,10,11,0)');
  gradient.addColorStop(1, 'rgba(9,10,11,.35)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}
function glowStroke(color, width = 1, alpha = .5) { ctx.strokeStyle = `rgba(${color}, ${alpha})`; ctx.lineWidth = width; ctx.shadowColor = `rgba(${color}, ${Math.min(alpha + .1, 1)})`; ctx.shadowBlur = width > 2 ? 14 : 5; }
function endStroke() { ctx.shadowBlur = 0; }

function drawOrbit(width, height, t, bass, mid) {
  const cx = width * .5, cy = height * .5, base = Math.min(width, height) * .19;
  for (let ring = 0; ring < 8; ring++) {
    const r = base + ring * Math.min(width, height) * .044 + bass * 20;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      const wobble = Math.sin(a * (2 + ring) + t * (.45 + ring * .04)) * (4 + mid * 13) + Math.sin(a * 7 - t) * bass * 14;
      const x = cx + Math.cos(a) * (r + wobble) * (1 + Math.sin(t * .5 + ring) * .05);
      const y = cy + Math.sin(a) * (r + wobble) * .74;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    glowStroke(currentTrack.rgb, ring === 3 ? 1.7 : 0.7, .18 + ring * .03 + bass * .35); ctx.stroke(); endStroke();
  }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * .16);
  for (let ray = 0; ray < 28; ray++) { const a = ray / 28 * Math.PI * 2; const len = base * (1.8 + bass * 1.2) * (ray % 2 ? .9 : 1.2); ctx.beginPath(); ctx.moveTo(Math.cos(a) * base * .9, Math.sin(a) * base * .67); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len * .67); glowStroke(currentTrack.rgb, .45, .1 + bass * .22); ctx.stroke(); endStroke(); }
  ctx.restore();
}
function drawTunnel(width, height, t, bass, mid) {
  const cx = width * .5, cy = height * .5;
  for (let ring = 0; ring < 18; ring++) {
    const z = (ring / 18 + (t * .12) % 1); const scale = z * 1.5 + .03; const w = width * .07 + scale * width * .49; const h = height * .07 + scale * height * .43; const skew = Math.sin(t * .7 + ring) * mid * 18;
    ctx.save(); ctx.translate(cx + skew, cy); ctx.rotate(Math.sin(t * .2 + ring) * .1); ctx.beginPath(); ctx.rect(-w, -h, w * 2, h * 2); glowStroke(currentTrack.rgb, ring % 5 === 0 ? 1.6 : .65, .12 + (1 - z) * .35 + bass * .45); ctx.stroke(); endStroke(); ctx.restore();
  }
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; const out = Math.max(width, height) * .7; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 12); ctx.lineTo(cx + Math.cos(a) * out, cy + Math.sin(a) * out); glowStroke(currentTrack.rgb, .45, .08 + bass * .22); ctx.stroke(); endStroke(); }
}
function drawRibbon(width, height, t, bass, mid) {
  for (let line = 0; line < 13; line++) { const yBase = height * (.2 + line * .05); ctx.beginPath(); for (let x = -20; x <= width + 20; x += 6) { const wave = Math.sin(x * .011 + t * (.72 + line * .015) + line) * (18 + mid * 44) + Math.sin(x * .027 - t * .45) * (8 + bass * 18); const y = yBase + wave + Math.cos(x * .004 + t + line) * bass * 28; x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } glowStroke(currentTrack.rgb, line === 6 ? 2 : .7, .11 + (line === 6 ? .22 : 0) + mid * .2); ctx.stroke(); endStroke(); }
  ctx.beginPath(); ctx.arc(width * .5, height * .5, 60 + bass * 100, 0, Math.PI * 2); glowStroke(currentTrack.rgb, 1.5, .22 + bass * .3); ctx.stroke(); endStroke();
}
function drawPetal(width, height, t, bass, mid) {
  const cx = width * .5, cy = height * .5;
  for (let petal = 0; petal < 15; petal++) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(petal / 15 * Math.PI * 2 + t * .13); ctx.beginPath(); for (let i = 0; i <= 100; i++) { const a = i / 100 * Math.PI * 2; const r = (Math.min(width, height) * (.1 + bass * .05) + Math.sin(a * 3 + t * 1.4 + petal) * (30 + mid * 40)) * Math.sin(a); const x = Math.cos(a) * (Math.abs(r) + 36 + petal * 2), y = Math.sin(a) * (Math.abs(r) * .6 + 28); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } glowStroke(currentTrack.rgb, petal % 4 === 0 ? 1.6 : .7, .1 + bass * .32); ctx.stroke(); endStroke(); ctx.restore(); }
  ctx.beginPath(); ctx.arc(cx, cy, 22 + bass * 15, 0, Math.PI * 2); glowStroke(currentTrack.rgb, 2, .6); ctx.stroke(); endStroke();
}
function drawGrid(width, height, t, bass, mid) {
  const spacing = 34; const cx = width * .5, cy = height * .5;
  for (let x = -spacing; x < width + spacing; x += spacing) { ctx.beginPath(); for (let y = 0; y <= height; y += 8) { const dx = Math.sin(y * .035 + t + x) * (3 + mid * 16); y === 0 ? ctx.moveTo(x + dx, y) : ctx.lineTo(x + dx, y); } glowStroke(currentTrack.rgb, .65, .1 + bass * .2); ctx.stroke(); endStroke(); }
  for (let y = -spacing; y < height + spacing; y += spacing) { ctx.beginPath(); for (let x = 0; x <= width; x += 8) { const dy = Math.sin(x * .03 - t * 1.2 + y) * (3 + bass * 18); x === 0 ? ctx.moveTo(x, y + dy) : ctx.lineTo(x, y + dy); } glowStroke(currentTrack.rgb, .65, .1 + mid * .18); ctx.stroke(); endStroke(); }
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2; const r = 50 + i * 3 + bass * 50; ctx.beginPath(); ctx.arc(cx + Math.cos(a + t * .13) * r, cy + Math.sin(a + t * .13) * r, 1 + bass * 8, 0, Math.PI * 2); ctx.fillStyle = `rgba(${currentTrack.rgb}, ${.15 + bass * .65})`; ctx.fill(); }
}

function drawBouncyField(width, height, t, bass, mid) {
  const cx = width * .5, cy = height * .5;
  const pulse = 1 + bass * .26 + Math.sin(t * 3.2) * (.018 + mid * .025);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, 1 / pulse);
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    const radius = Math.min(width, height) * (.12 + layer * .055) + bass * 24;
    for (let i = 0; i <= 120; i++) {
      const a = i / 120 * Math.PI * 2;
      const spring = Math.sin(a * 5 + t * 2.4 + layer) * (7 + mid * 24) + Math.cos(a * 3 - t * 1.7) * bass * 20;
      const r = radius + spring;
      const x = Math.cos(a) * r * (1.35 + Math.sin(t + layer) * .04);
      const y = Math.sin(a) * r * .72;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    glowStroke(currentTrack.rgb, layer === 1 ? 2 : .8, .12 + bass * .3 + layer * .04);
    ctx.stroke();
    endStroke();
  }
  ctx.restore();
}

function draw() {
  const now = performance.now(); visualTime += (now - lastDraw) / 1000; lastDraw = now;
  const width = canvas.clientWidth, height = canvas.clientHeight; if (!width || !height) { rafId = requestAnimationFrame(draw); return; }
  analyser.getByteFrequencyData(frequencyData);
  const bass = (frequencyData[2] + frequencyData[4] + frequencyData[7]) / 765;
  const mid = (frequencyData[13] + frequencyData[20] + frequencyData[30]) / 765;
  drawBackground(width, height);
  if (currentTrack.pattern === 'orbit') drawOrbit(width, height, visualTime, bass, mid);
  if (currentTrack.pattern === 'tunnel') drawTunnel(width, height, visualTime, bass, mid);
  if (currentTrack.pattern === 'ribbon') drawRibbon(width, height, visualTime, bass, mid);
  if (currentTrack.pattern === 'petal') drawPetal(width, height, visualTime, bass, mid);
  if (currentTrack.pattern === 'grid') drawGrid(width, height, visualTime, bass, mid);
  drawBouncyField(width, height, visualTime, bass, mid);
  rafId = requestAnimationFrame(draw);
}

renderTrackList();
selectTrack(0);
resizeCanvas();
if (rafId) cancelAnimationFrame(rafId);
draw();
