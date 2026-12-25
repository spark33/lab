/* Where They Fall: every sound is made here, from noise and a few oscillators. */
(function () {
'use strict';
let ac = null, out = null, noise = null, wind = null, muted = false; const last = {};
const S = { get muted() { return muted; } };
S.wake = function () { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch (e) { ac = null; return; }
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination); out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(comp);
  const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; noise = b;
  const w = ac.createBufferSource(); w.buffer = noise; w.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .5; wind = ac.createGain(); wind.gain.value = .016; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .09; lg.gain.value = 170; l.connect(lg); lg.connect(f.frequency); l.start(); w.connect(f); f.connect(wind); wind.connect(out); w.start(); };
S.mute = function (m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .03); };
const ok = (k, gap) => { if (!ac || muted || ac.state !== 'running') return false; const t = ac.currentTime; if (last[k] && t - last[k] < gap) return false; last[k] = t; return true; };
function hiss(type, f0, f1, dur, vol, q, at) { const t = ac.currentTime + (at || 0), s = ac.createBufferSource(); s.buffer = noise; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q || .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + .05); }
function tone(type, f0, f1, dur, vol, at, att) { const t = ac.currentTime + (at || 0), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (att || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); }
const r = (a, b) => a + Math.random() * (b - a);
S.body = n => { if (!ok('body', .045)) return; const p = r(.85, 1.15); tone('sine', (n > 2 ? 105 : 165) * p, 48, n > 2 ? .28 : .13, n > 2 ? .4 : .2); hiss('lowpass', 900 * p, 180, n > 2 ? .22 : .11, n > 2 ? .24 : .13); };
S.rise = () => { if (!ok('rise', .09)) return; tone('sine', 78, 40, .5, .5); hiss('lowpass', 520, 90, .55, .4); hiss('bandpass', 1500, 500, .18, .08, 1.5, .03); };
S.crumble = () => { if (!ok('crumble', .15)) return; for (let i = 0; i < 6; i++) hiss('lowpass', r(500, 1100), 120, r(.1, .26), .2, 1, i * .06 + r(0, .03)); tone('sine', 90, 34, .5, .35); };
S.crack = () => { if (ok('crack', .05)) { hiss('bandpass', r(2200, 3200), 1100, .045, .1, 3); tone('triangle', r(620, 820), 300, .04, .05); } };
S.dig = () => { if (ok('dig', .16)) hiss('bandpass', r(700, 1100), 420, .07, .09, 2); };
S.shot = k => { if (k === 'bow') { if (!ok('bow', .06)) return; tone('triangle', r(330, 400), 150, .07, .07); hiss('highpass', 2600, 1200, .05, .025); } else if (k === 'sling') { if (ok('sling', .1)) { hiss('bandpass', 260, 620, .2, .1, 1.2); tone('triangle', 120, 80, .1, .1); } } else if (k === 'hook') { if (ok('hook', .1)) { hiss('bandpass', 1800, 900, .12, .045, 3); tone('square', 210, 120, .05, .03); } } else if (k === 'kiln') { if (ok('kiln', .1)) hiss('bandpass', 380, 900, .24, .1, .9); } };
S.boom = k => { if (k === 'kiln') { if (ok('fire', .09)) { hiss('lowpass', 1700, 160, .4, .22); tone('sine', 120, 50, .2, .18); } } else if (ok('stone', .09)) { tone('sine', 140, 52, .16, .28); hiss('lowpass', 1300, 260, .1, .18); } };
S.jolt = () => { if (ok('jolt', .15)) { tone('sine', 120, 34, .34, .42); hiss('bandpass', 1500, 420, .2, .2, 1); } };
S.slam = () => { if (ok('slam', .1)) { tone('sine', 100, 40, .22, .32); hiss('bandpass', 900, 260, .14, .16, 1); } };
S.step = () => { if (ok('step', .3)) { tone('sine', 62, 34, .34, .5); hiss('lowpass', 240, 70, .3, .22); } };
S.groan = () => { if (ok('groan', 1)) { tone('sawtooth', 118, 46, 1.15, .1, 0, .12); tone('sine', 88, 40, 1.2, .3, 0, .15); hiss('lowpass', 160, 700, 1.1, .12); } };
S.thud = () => { if (!ok('thud', .3)) return; tone('sine', 72, 22, 1.5, .95); tone('sine', 130, 40, .4, .5); hiss('lowpass', 1100, 60, 1.1, .7); for (let i = 0; i < 8; i++) hiss('lowpass', r(500, 1200), 140, .12, .12, 1, .25 + i * .09 + r(0, .05)); };
S.out = () => { if (ok('out', .1)) { tone('triangle', 520, 170, .4, .16); hiss('highpass', 3000, 1800, .16, .09); tone('sine', 110, 60, .5, .28); } };
S.relight = () => { if (ok('relight', .1)) { tone('sine', 523, 523, .7, .09, 0, .02); tone('sine', 784, 784, .9, .07, .1, .02); } };
S.build = () => { if (ok('build', .1)) { [0, .09, .2].forEach((t, i) => { hiss('bandpass', 1100 - i * 160, 500, .06, .17, 3, t); tone('triangle', 190 - i * 24, 110, .08, .17, t); }); } };
S.lost = () => { if (ok('fell', .1)) { for (let i = 0; i < 5; i++) { hiss('bandpass', r(600, 1500), 300, .1, .18, 2.5, i * .08); tone('triangle', r(140, 260), 80, .1, .12, i * .08); } } };
S.tap = () => { if (ok('tap', .03)) { tone('triangle', 300, 210, .05, .08); } };
S.no = () => { if (ok('no', .1)) tone('triangle', 150, 110, .12, .12); };
S.wave = () => { if (ok('wave', .3)) { [[98, 0], [147, .02], [196, .05]].forEach(([f, t]) => tone('sawtooth', f, f * .985, 1.1, .035, t, .12)); hiss('lowpass', 500, 200, 1, .05); } };
S.clear = () => { if (ok('clear', .3)) [392, 494, 587].forEach((f, i) => tone('triangle', f, f, .55, .06, i * .09, .012)); };
S.won = () => { if (ok('won', 1)) [262, 330, 392, 523, 659].forEach((f, i) => { tone('triangle', f, f, 1.7, .07, i * .17, .03); tone('sine', f / 2, f / 2, 1.9, .07, i * .17, .03); }); };
S.dark = () => { if (ok('dark', 1)) [220, 208, 165, 110].forEach((f, i) => tone('triangle', f, f * .97, 1.6, .09, i * .3, .04)); };
window.SOUND = S;
})();
