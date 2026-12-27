let audioCtx = null;
let boostGainNode = null;
let activeAudioElement = null;
let audioSourceNode = null;
const firedAlarmIds = new Set();

export const REAL_ADHAN_LIBRARY = [
  { id: 'makkah_ali_mulla', name: 'Mecca Grand Mosque (Sheikh Ali Ahmad Mulla)', reciter: 'Sheikh Ali Mulla (Muazzin of Masjid al-Haram)', url: './public/audio/makkah.mp3', fallbackUrl: './public/audio/makkah.mp3' },
  { id: 'madinah_nabawi', name: 'Medina Prophet Mosque (Masjid an-Nabawi)', reciter: 'Sheikh Essam Bukhari', url: './public/audio/madina.mp3', fallbackUrl: './public/audio/makkah.mp3' },
  { id: 'makkah_fajr', name: 'Mecca Grand Mosque Dawn Adhan (As-Salatu Khayrun Mina-Nawm)', reciter: 'Sheikh Ali Mulla (Fajr Special)', url: './public/audio/fajr.mp3', fallbackUrl: './public/audio/makkah.mp3' },
  { id: 'al_rajhi', name: 'Al-Rajhi Mosque Adhan (Saudi Arabia)', reciter: 'Al-Rajhi Mosque Adhan (Saudi Arabia)', url: './public/audio/rajhi.mp3', fallbackUrl: './public/audio/makkah.mp3' },
  { id: 'madinah_two', name: 'Medina Prophet Mosque Adhan (second voice)', reciter: 'Medina Prophet Mosque Adhan (second voice)', url: './public/audio/madina2.mp3', fallbackUrl: './public/audio/makkah.mp3' },
  { id: 'turkiye', name: 'Turkiye Adhan', reciter: 'Turkiye Adhan', url: './public/audio/turkey.mp3', fallbackUrl: './public/audio/makkah.mp3' },
  { id: 'al_aqsa', name: 'Al-Aqsa Mosque Jerusalem Adhan', reciter: 'Sheikh Naji Qazzaz', url: './public/audio/alaqsa.mp3', fallbackUrl: './public/audio/makkah.mp3' }
];

let vibeTimer = null;
function stopVibe() {
  if (vibeTimer) { clearInterval(vibeTimer); vibeTimer = null; }
  try { navigator.vibrate && navigator.vibrate(0); } catch {}
}
function startVibe() {
  if (window.__dnVibe === false || !navigator.vibrate) return;
  stopVibe();
  const pat = [600, 300, 600, 300, 900, 600];
  try { navigator.vibrate(pat); } catch {}
  vibeTimer = setInterval(() => { try { navigator.vibrate(pat); } catch {} }, 3600);
}

const bufCache = {};
let bufSrc = null;
function stopBuf() {
  if (bufSrc) { try { bufSrc.onended = null; bufSrc.stop(); } catch {} bufSrc = null; }
}
function playBuf(buf, vol, onEnded) {
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const comp = audioCtx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-14, audioCtx.currentTime);
  comp.knee.setValueAtTime(30, audioCtx.currentTime);
  comp.ratio.setValueAtTime(10, audioCtx.currentTime);
  comp.attack.setValueAtTime(0.003, audioCtx.currentTime);
  comp.release.setValueAtTime(0.2, audioCtx.currentTime);
  const g = audioCtx.createGain();
  g.gain.value = Math.min(2.5, Math.max(0.2, vol));
  src.connect(comp); comp.connect(g); g.connect(audioCtx.destination);
  bufSrc = src;
  src.onended = () => { if (bufSrc === src) { bufSrc = null; stopVibe(); if (onEnded) onEnded(); } };
  src.start(0);
  startVibe();
  return { addEventListener: (ev, fn) => { if (ev === 'playing') setTimeout(fn, 0); }, pause: stopBuf };
}
export function unlockAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  try { const b = audioCtx.createBuffer(1, 1, 22050), x = audioCtx.createBufferSource(); x.buffer = b; x.connect(audioCtx.destination); x.start(0); } catch {}
}
export async function preloadAdhan(ids) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  for (const id of ids) {
    const s = REAL_ADHAN_LIBRARY.find(x => x.id === id);
    if (!s || bufCache[s.url]) continue;
    try {
      const r = await fetch(s.url);
      if (!r.ok) continue;
      bufCache[s.url] = await audioCtx.decodeAudioData(await r.arrayBuffer());
    } catch {}
  }
}

export function stopAdhanPlayback() {
  stopBuf();
  stopVibe();
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch {}
    activeAudioElement = null;
  }
}

export function playLoudRealAdhan(soundId = 'makkah_ali_mulla', volumeMultiplier = 1.6, customUrl = null, onEnded = null) {
  stopAdhanPlayback();

  const _s0 = REAL_ADHAN_LIBRARY.find(s => s.id === soundId) || REAL_ADHAN_LIBRARY[0];
  const _b0 = !customUrl && bufCache[_s0.url];
  if (_b0 && audioCtx && audioCtx.state === 'running') return playBuf(_b0, volumeMultiplier, onEnded);

  const selected = REAL_ADHAN_LIBRARY.find(s => s.id === soundId) || REAL_ADHAN_LIBRARY[0];
  const src = customUrl || selected.url;

  const audio = new Audio();
  audio.crossOrigin = 'anonymous';
  audio.src = src;
  audio.preload = 'auto';
  activeAudioElement = audio;
  audio.addEventListener('playing', startVibe);
  audio.addEventListener('pause', stopVibe);
  audio.addEventListener('ended', stopVibe);

  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (Ctx) {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    try {
      if (!audioSourceNode || audioSourceNode.mediaElement !== audio) {
        audioSourceNode = audioCtx.createMediaElementSource(audio);
        const compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
        compressor.knee.setValueAtTime(30, audioCtx.currentTime);
        compressor.ratio.setValueAtTime(10, audioCtx.currentTime);
        compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
        compressor.release.setValueAtTime(0.20, audioCtx.currentTime);

        boostGainNode = audioCtx.createGain();
        boostGainNode.gain.setValueAtTime(Math.min(2.5, Math.max(0.2, volumeMultiplier)), audioCtx.currentTime);

        audioSourceNode.connect(compressor);
        compressor.connect(boostGainNode);
        boostGainNode.connect(audioCtx.destination);
      } else if (boostGainNode) {
        boostGainNode.gain.setValueAtTime(Math.min(2.5, Math.max(0.2, volumeMultiplier)), audioCtx.currentTime);
      }
    } catch {
      audio.volume = Math.min(1.0, Math.max(0.1, volumeMultiplier));
    }
  }

  audio.play().catch(() => {
    if (selected.fallbackUrl && audio.src !== selected.fallbackUrl) {
      audio.src = selected.fallbackUrl;
      audio.play().catch(() => {});
    }
  });

  audio.onerror = () => { console.warn('Adhan file missing: ' + src); };
  if (onEnded) audio.onended = onEnded;
  return audio;
}

export async function fetchLiveAlAdhanTimings(lat, lng, methodCode = 4) {
  try {
    const ts = Math.floor(Date.now() / 1000);
    const url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${lat}&longitude=${lng}&method=${methodCode}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.code === 200 && json?.data?.timings) {
      return {
        timings: json.data.timings,
        hijri: json.data.date?.hijri,
        meta: json.data.meta
      };
    }
  } catch {}
  return null;
}

export function evaluateAlarms(schedule, settings, now, onTrigger) {
  if (window.__DN_NATIVE) return;
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const curH = now.getHours();
  const curM = now.getMinutes();

  schedule.list.forEach(({ key, time }) => {
    if (settings.alarms?.[key]) {
      const mainId = `${dayKey}-${key}-adhan-${curH}:${curM}`;
      if (time.getHours() === curH && time.getMinutes() === curM && now.getSeconds() < 59 && !firedAlarmIds.has(mainId)) {
        firedAlarmIds.add(mainId);
        const adhanTrack = key === 'fajr' ? 'makkah_fajr' : (settings.selectedSound || 'makkah_ali_mulla');
        onTrigger({
          title: `ALLAHU AKBAR — ${key.toUpperCase()} PRAYER TIME`,
          label: `Live Mecca Adhan Calling for ${key.toUpperCase()}`,
          sound: adhanTrack,
          isAdhan: true
        });
      }
    }

    const reminders = settings.advanceReminders?.[key] || [];
    reminders.forEach(rem => {
      if (!rem.enabled) return;
      const remTime = new Date(time.getTime() - rem.minutesBefore * 60000);
      const remId = `${dayKey}-${key}-${rem.id}-${curH}:${curM}`;
      if (remTime.getHours() === curH && remTime.getMinutes() === curM && now.getSeconds() < 59 && !firedAlarmIds.has(remId)) {
        firedAlarmIds.add(remId);
        onTrigger({
          title: `${rem.minutesBefore}m Warning: ${key.toUpperCase()} Prayer`,
          label: rem.label || 'Advance Worship Preparation',
          sound: rem.sound || settings.selectedSound || 'makkah_ali_mulla',
          isAdhan: false
        });
      }
    });
  });
}
