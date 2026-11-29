let audioCtx = null;
let activeOscillators = [];
let customAudioElement = null;
const firedAlarmIds = new Set();

export const SOUND_LIBRARY = [
  { id: 'mecca', name: 'Mecca Sanctuary Adhan (Maqam Hijaz)', category: 'Adhan', notes: [293.66, 311.13, 370.00, 392.00, 440.00, 392.00, 370.00, 293.66], tempo: 0.55 },
  { id: 'medina', name: 'Medina Dawn Adhan (Maqam Bayati)', category: 'Adhan', notes: [261.63, 293.66, 329.63, 349.23, 392.00, 349.23, 329.63, 261.63], tempo: 0.60 },
  { id: 'fajr_gentle', name: 'Gentle Fajr & Sahur Awakening', category: 'Gentle Islamic', notes: [349.23, 440.00, 523.25, 659.25, 523.25, 440.00], tempo: 0.45 },
  { id: 'strong_wake', name: 'Strong Tahajjud & Fajr Wake-Up', category: 'Wake-Up Alarm', notes: [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50], tempo: 0.22 },
  { id: 'beep', name: 'Classic Mosque Digital Reminder', category: 'Traditional', notes: [880, 0, 880, 0, 1046.5], tempo: 0.18 },
  { id: 'custom', name: 'User Imported Offline Audio File', category: 'Custom Audio', notes: [440, 554.37, 659.25], tempo: 0.4 }
];

export function stopSoundPreview() {
  activeOscillators.forEach(osc => { try { osc.stop(); } catch {} });
  activeOscillators = [];
  if (customAudioElement) {
    customAudioElement.pause();
    customAudioElement.currentTime = 0;
  }
}

export function playAlarmSound(soundId = 'mecca', volume = 0.85, customDataUrl = null) {
  stopSoundPreview();
  if (soundId === 'custom' && customDataUrl) {
    customAudioElement = new Audio(customDataUrl);
    customAudioElement.volume = Math.min(1, Math.max(0.05, volume));
    customAudioElement.play().catch(() => {});
    return;
  }

  const preset = SOUND_LIBRARY.find(s => s.id === soundId) || SOUND_LIBRARY[0];
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  let startTime = audioCtx.currentTime + 0.05;
  preset.notes.forEach((freq) => {
    if (freq > 0) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = preset.category === 'Adhan' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(Math.min(1, Math.max(0.05, volume)), startTime + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + preset.tempo);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(startTime);
      osc.stop(startTime + preset.tempo);
      activeOscillators.push(osc);
    }
    startTime += preset.tempo;
  });
}

export function evaluateAlarms(schedule, settings, now, onTrigger) {
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const curH = now.getHours();
  const curM = now.getMinutes();

  schedule.list.forEach(({ key, time }) => {
    if (settings.alarms?.[key]) {
      const mainId = `${dayKey}-${key}-main-${curH}:${curM}`;
      if (time.getHours() === curH && time.getMinutes() === curM && now.getSeconds() < 10 && !firedAlarmIds.has(mainId)) {
        firedAlarmIds.add(mainId);
        onTrigger({ title: `${key.toUpperCase()} Prayer Time`, label: 'Main Prayer Adhan Alarm', sound: settings.selectedSound || 'mecca' });
      }
    }

    const reminders = settings.advanceReminders?.[key] || [];
    reminders.forEach(rem => {
      if (!rem.enabled) return;
      const remTime = new Date(time.getTime() - rem.minutesBefore * 60000);
      const remId = `${dayKey}-${key}-${rem.id}-${curH}:${curM}`;
      if (remTime.getHours() === curH && remTime.getMinutes() === curM && now.getSeconds() < 10 && !firedAlarmIds.has(remId)) {
        firedAlarmIds.add(remId);
        onTrigger({ title: `${rem.minutesBefore}m Before ${key.toUpperCase()}`, label: rem.label, sound: rem.sound || settings.selectedSound || 'beep' });
      }
    });
  });
}

export async function verifyWithAlAdhan(settings) {
  if (!navigator.onLine) return { ok: false, error: 'Device is offline. Using 100% Local Solar Engine.' };
  try {
    const ts = Math.floor(Date.now() / 1000);
    const url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${settings.lat}&longitude=${settings.lng}&method=4`;
    const res = await fetch(url);
    const json = await res.json();
    if (json?.code === 200 && json?.data?.timings) {
      return { ok: true, timings: json.data.timings, hijri: json.data.date?.hijri?.date };
    }
    return { ok: false, error: 'Invalid response from AlAdhan API' };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}
