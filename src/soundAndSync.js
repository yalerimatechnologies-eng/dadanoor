let audioCtx = null;
let boostGainNode = null;
let activeAudioElement = null;
let audioSourceNode = null;
const firedAlarmIds = new Set();

export const REAL_ADHAN_LIBRARY = [
  {
    id: 'makkah_ali_mulla',
    name: 'Mecca Grand Mosque (Sheikh Ali Ahmad Mulla)',
    reciter: 'Sheikh Ali Mulla (Muazzin of Masjid al-Haram)',
    url: 'https://cdn.aladhan.com/audio/adhans/makkah.mp3',
    fallbackUrl: 'https://ia800204.us.archive.org/24/items/AdhanMakkah/Adhan_Makkah.mp3'
  },
  {
    id: 'madinah_nabawi',
    name: 'Medina Prophet Mosque (Masjid an-Nabawi)',
    reciter: 'Sheikh Essam Bukhari',
    url: 'https://cdn.aladhan.com/audio/adhans/madina.mp3',
    fallbackUrl: 'https://ia800707.us.archive.org/16/items/Athan_201605/madina.mp3'
  },
  {
    id: 'makkah_fajr',
    name: 'Mecca Grand Mosque Dawn Adhan (As-Salatu Khayrun Mina-Nawm)',
    reciter: 'Sheikh Ali Mulla (Fajr Special)',
    url: 'https://cdn.aladhan.com/audio/adhans/fajr.mp3',
    fallbackUrl: 'https://ia800204.us.archive.org/24/items/AdhanMakkah/Adhan_Makkah.mp3'
  },
  {
    id: 'al_aqsa',
    name: 'Al-Aqsa Mosque Jerusalem Adhan',
    reciter: 'Sheikh Naji Qazzaz',
    url: 'https://cdn.aladhan.com/audio/adhans/alaqsa.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/makkah.mp3'
  }
];

export function stopAdhanPlayback() {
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

  const selected = REAL_ADHAN_LIBRARY.find(s => s.id === soundId) || REAL_ADHAN_LIBRARY[0];
  const src = customUrl || selected.url;

  const audio = new Audio();
  audio.crossOrigin = 'anonymous';
  audio.src = src;
  audio.preload = 'auto';
  activeAudioElement = audio;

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
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const curH = now.getHours();
  const curM = now.getMinutes();

  schedule.list.forEach(({ key, time }) => {
    if (settings.alarms?.[key]) {
      const mainId = `${dayKey}-${key}-adhan-${curH}:${curM}`;
      if (time.getHours() === curH && time.getMinutes() === curM && now.getSeconds() < 12 && !firedAlarmIds.has(mainId)) {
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
      if (remTime.getHours() === curH && remTime.getMinutes() === curM && now.getSeconds() < 12 && !firedAlarmIds.has(remId)) {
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
