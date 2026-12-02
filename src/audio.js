/* ==== audio.js — WebAudio 칩튠 · 효과음 ==== */
(function () {
  const SB = window.SB;
  const A = (SB.Audio = { ctx: null, muted: false, musicOn: true, timer: null, step: 0, master: null, musicGain: null });

  A.init = function () {
    if (A.ctx) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      A.ctx = new C();
      A.master = A.ctx.createGain();
      A.master.gain.value = 0.5;
      A.master.connect(A.ctx.destination);
      A.musicGain = A.ctx.createGain();
      A.musicGain.gain.value = 0.16;
      A.musicGain.connect(A.master);
      A.sfxGain = A.ctx.createGain();
      A.sfxGain.gain.value = 0.42;
      A.sfxGain.connect(A.master);
    } catch (e) { /* 무음 */ }
  };

  A.resume = function () {
    A.init();
    if (A.ctx && A.ctx.state === "suspended") A.ctx.resume();
  };

  function tone(freq, dur, type, gain, dest, slide) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const o = A.ctx.createOscillator();
    const g = A.ctx.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || A.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, gain, filterFreq) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const len = Math.max(1, Math.floor(A.ctx.sampleRate * dur));
    const buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = A.ctx.createBufferSource();
    src.buffer = buf;
    const f = A.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filterFreq || 1200;
    const g = A.ctx.createGain();
    g.gain.value = gain || 0.3;
    src.connect(f); f.connect(g); g.connect(A.sfxGain);
    src.start(t);
  }

  const SFX = {
    click: () => { tone(620, 0.05, "square", 0.09); tone(920, 0.04, "square", 0.05); },
    power: () => { tone(440, 0.07, "triangle", 0.12); tone(660, 0.06, "triangle", 0.08); },
    cannon: () => { noise(0.22, 0.32, 900); tone(120, 0.22, "sawtooth", 0.18, null, 50); },
    hit: () => { noise(0.16, 0.26, 2200); tone(90, 0.14, "square", 0.12, null, 60); },
    shield: () => { tone(880, 0.12, "sine", 0.12, null, 1320); tone(1320, 0.08, "sine", 0.06); },
    dodge: () => { tone(700, 0.1, "sine", 0.07, null, 1100); },
    fire: () => { noise(0.3, 0.16, 700); tone(300, 0.2, "sawtooth", 0.06, null, 180); },
    repair: () => { tone(520, 0.06, "triangle", 0.1); tone(780, 0.06, "triangle", 0.08); },
    coin: () => { tone(1040, 0.06, "square", 0.09); tone(1560, 0.09, "square", 0.07); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, "square", 0.14), i * 110)); },
    lose: () => { [440, 370, 294, 220].forEach((f, i) => setTimeout(() => tone(f, 0.34, "triangle", 0.14), i * 150)); },
    danger: () => { tone(300, 0.18, "sawtooth", 0.1, null, 220); },
    steam: () => { noise(0.35, 0.14, 1600); },
    select: () => { tone(760, 0.04, "square", 0.07); },
  };

  A.sfx = function (name) {
    if (A.muted) return;
    A.resume();
    try { (SFX[name] || SFX.click)(); } catch (e) {}
  };

  /* ---- 배경 음악: 8분음표 아르페지오 + 베이스 ---- */
  const BPM = 104;
  const prog = [
    [0, 3, 7, 10], // Am7 느낌
    [0, 4, 7, 12], // F
    [2, 5, 9, 12], // G
    [0, 3, 7, 10],
    [-2, 2, 5, 9], // Em
    [0, 4, 7, 11],
    [2, 5, 9, 12],
    [0, 3, 7, 10],
  ];
  const roots = [55, 43.65, 49, 55, 41.2, 43.65, 49, 55];
  A.startMusic = function () {
    A.init();
    if (!A.ctx || A.timer) return;
    A.step = 0;
    const interval = (60 / BPM / 2) * 1000;
    A.timer = setInterval(() => {
      if (A.muted || !A.ctx) return;
      const s = A.step++;
      const bar = Math.floor(s / 8) % prog.length;
      const beat = s % 8;
      const chord = prog[bar];
      if (beat === 0) tone(roots[bar], 0.5, "triangle", 0.16, A.musicGain);
      if (beat === 4) tone(roots[bar] * 1.5, 0.4, "triangle", 0.1, A.musicGain);
      const n = chord[beat % chord.length];
      const f = 220 * Math.pow(2, n / 12);
      if (beat % 2 === 0) tone(f, 0.16, "square", 0.035, A.musicGain);
      if (beat === 3 || beat === 6) tone(f * 2, 0.1, "square", 0.022, A.musicGain);
    }, interval);
  };
  A.stopMusic = function () { if (A.timer) { clearInterval(A.timer); A.timer = null; } };
  A.setMuted = function (m) { A.muted = m; if (A.master) A.master.gain.value = m ? 0 : 0.5; };
})();
