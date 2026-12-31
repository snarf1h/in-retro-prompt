// In Retro-Prompt: every sound is made here with the browser's own oscillators, so there is no recording to license or download.
export function makeSound() {
  let ac = null, out = null, on = false, timer = null, next = 0, step = 0;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const note = (freq, at, len, type = 'square', gain = 0.05, to) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, at); if (to) o.frequency.linearRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.008); g.gain.setValueAtTime(gain, at + len * 0.6); g.gain.linearRampToValueAtTime(0, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.02);
  };
  const hiss = (at, len, gain, cut = 5000) => {
    const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = cut; g.gain.setValueAtTime(gain, at); g.gain.linearRampToValueAtTime(0, at + len); s.connect(f).connect(g).connect(out); s.start(at);
  };
  // Four bars, eight steps each: a tune, a bass line and a tick. 0 is a rest.
  const TUNE = [72, 0, 76, 79, 0, 76, 79, 0, 81, 0, 79, 76, 0, 74, 76, 0, 77, 0, 81, 84, 0, 81, 79, 0, 76, 74, 0, 71, 72, 0, 0, 0], BASS = [48, 55, 48, 55, 45, 52, 45, 52, 41, 48, 41, 48, 43, 50, 43, 47], S = 0.165;
  const loop = () => {
    while (next < ac.currentTime + 0.3) {
      const n = TUNE[step % 32]; if (n) note(hz(n + (step % 64 >= 32 && step % 8 === 6 ? 12 : 0)), next, S * 0.9, 'square', 0.022);
      if (step % 2 === 0) note(hz(BASS[(step / 2) % 16]), next, S * 1.7, 'triangle', 0.07); if (step % 4 === 2) hiss(next, 0.03, 0.012); next += S; step++;
    }
  };
  return {
    get on() { return on; },
    toggle() {
      if (!window.AudioContext && !window.webkitAudioContext) return null; // no sound in this browser
      on = !on; if (on) { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (!out) { out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination); } ac.resume(); next = ac.currentTime + 0.05; step = 0; timer = setInterval(loop, 90); } else { clearInterval(timer); ac?.suspend(); }
      return on;
    },
    play(what) {
      if (!on || !ac) return; const t = ac.currentTime + 0.01;
      if (what === 'click') note(1200, t, 0.03, 'square', 0.025);
      if (what === 'ding') { note(880, t, 0.16, 'square', 0.035); note(1320, t, 0.4, 'triangle', 0.09); }
      if (what === 'errors') for (let i = 0; i < 9; i++) note(620 - i * 14, t + 0.25 + i * 0.085, 0.07, 'square', 0.03);
      if (what === 'yes') [72, 76, 79, 84].forEach((n, i) => note(hz(n), t + i * 0.08, 0.12, 'square', 0.035));
      if (what === 'no') { note(196, t, 0.18, 'square', 0.04); note(147, t + 0.18, 0.32, 'square', 0.04); }
      if (what === 'modem') { [[697, 1209], [770, 1336], [852, 1477], [941, 1336], [697, 1477], [770, 1209], [852, 1336]].forEach(([a, b], i) => { note(a, t + i * 0.1, 0.07, 'sine', 0.04); note(b, t + i * 0.1, 0.07, 'sine', 0.04); }); note(2100, t + 0.9, 0.5, 'sine', 0.035); for (let i = 0; i < 6; i++) note(i % 2 ? 1200 : 2250, t + 1.45 + i * 0.09, 0.08, 'square', 0.014, i % 2 ? 1400 : 1800); hiss(t + 2, 0.9, 0.03, 1400); }
    },
  };
}
