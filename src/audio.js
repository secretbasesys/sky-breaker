/* ==== audio.js — WebAudio 칩튠 · 효과음 ==== */
(function () {
  const SB = window.SB;
  const A = (SB.Audio = { ctx: null, muted: false, musicOn: true, timer: null, step: 0, master: null, musicGain: null, mood: "sail" });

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

  function tone(freq, dur, type, gain, dest, slide, delay) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime + (delay || 0);
    const o = A.ctx.createOscillator();
    const g = A.ctx.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || A.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, gain, filterFreq, delay, dest, type) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(A.ctx.sampleRate * dur));
    const buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = A.ctx.createBufferSource();
    src.buffer = buf;
    const f = A.ctx.createBiquadFilter();
    f.type = type || "lowpass";
    f.frequency.value = filterFreq || 1200;
    const g = A.ctx.createGain();
    g.gain.value = gain || 0.3;
    src.connect(f); f.connect(g); g.connect(dest || A.sfxGain);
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
    upgrade: () => { [660, 880, 1320].forEach((f, i) => tone(f, 0.16, "triangle", 0.1, null, null, i * 0.07)); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, "square", 0.14), i * 110)); },
    lose: () => { [440, 370, 294, 220].forEach((f, i) => setTimeout(() => tone(f, 0.34, "triangle", 0.14), i * 150)); },
    danger: () => { tone(300, 0.18, "sawtooth", 0.1, null, 220); },
    steam: () => { noise(0.35, 0.14, 1600, 0, null, "highpass"); },
    select: () => { tone(760, 0.04, "square", 0.07); },
    boss: () => {
      noise(0.6, 0.22, 420);
      tone(98, 0.9, "sawtooth", 0.16, null, 62);
      tone(147, 0.9, "square", 0.07, null, 110, 0.05);
      tone(73, 1.1, "triangle", 0.14, null, 55, 0.12);
      setTimeout(() => { tone(196, 0.5, "square", 0.09, null, 130); }, 380);
    },
    drone: () => {
      tone(320, 0.16, "sawtooth", 0.07, null, 780);
      noise(0.18, 0.1, 2600, 0.02, null, "highpass");
      tone(980, 0.07, "square", 0.05, null, 1400, 0.14);
    },
    alarm: () => { tone(880, 0.1, "square", 0.08); tone(660, 0.1, "square", 0.08, null, null, 0.12); },
    ion: () => {
      tone(1600, 0.05, "square", 0.07, null, 2400);
      noise(0.22, 0.14, 3200, 0.02, null, "highpass");
      tone(420, 0.18, "sawtooth", 0.06, null, 180, 0.04);
    },
    loot: () => { tone(1320, 0.05, "square", 0.07); tone(1760, 0.07, "square", 0.05, null, null, 0.05); noise(0.12, 0.06, 2400, 0.02, null, "highpass"); },
  };

  A.sfx = function (name) {
    if (A.muted) return;
    A.resume();
    try { (SFX[name] || SFX.click)(); } catch (e) {}
  };

  /* ---- 배경 음악: 칩튠 아르페지오 + 베이스 + 드럼 ---- */
  const PROGS = {
    sail: { bpm: 104, roots: [55, 43.65, 49, 55, 41.2, 43.65, 49, 55],
      chords: [[0, 3, 7, 10], [0, 4, 7, 12], [2, 5, 9, 12], [0, 3, 7, 10], [-2, 2, 5, 9], [0, 4, 7, 11], [2, 5, 9, 12], [0, 3, 7, 10]] },
    battle: { bpm: 120, roots: [55, 55, 49, 49, 43.65, 43.65, 49, 55],
      chords: [[0, 3, 7, 10], [0, 3, 7, 12], [0, 5, 7, 12], [0, 5, 7, 10], [0, 4, 7, 12], [0, 4, 7, 10], [2, 5, 9, 12], [0, 3, 7, 10]] },
    boss: { bpm: 138, roots: [41.2, 41.2, 43.65, 41.2, 38.9, 41.2, 43.65, 49],
      chords: [[0, 3, 6, 10], [0, 3, 6, 12], [1, 4, 8, 12], [0, 3, 6, 10], [-1, 3, 6, 9], [0, 3, 6, 10], [1, 4, 8, 12], [0, 3, 7, 11]] },
  };

  A.startMusic = function () {
    A.init();
    if (!A.ctx || A.timer) return;
    A.step = 0;
    const P = PROGS[A.mood] || PROGS.sail;
    const interval = (60 / P.bpm / 2) * 1000;
    A.timer = setInterval(() => {
      if (A.muted || !A.ctx) return;
      const s = A.step++;
      const bar = Math.floor(s / 8) % P.chords.length;
      const beat = s % 8;
      const chord = P.chords[bar];
      const root = P.roots[bar];
      // 베이스
      if (beat === 0) tone(root, 0.5, "triangle", 0.17, A.musicGain);
      if (beat === 4) tone(root * 1.5, 0.35, "triangle", 0.1, A.musicGain);
      if (A.mood !== "sail" && beat === 3) tone(root, 0.18, "square", 0.06, A.musicGain);
      // 아르페지오
      const n = chord[beat % chord.length];
      const f = 220 * Math.pow(2, n / 12);
      if (beat % 2 === 0) tone(f, 0.16, "square", 0.038, A.musicGain);
      if (beat === 3 || beat === 6) tone(f * 2, 0.1, "square", 0.024, A.musicGain);
      if (A.mood === "boss" && beat === 7) tone(f * 1.5, 0.09, "sawtooth", 0.02, A.musicGain);
      // 드럼
      if (beat === 0 || beat === 4 || (A.mood === "boss" && beat === 6)) noise(0.09, A.mood === "sail" ? 0.05 : 0.1, 180, 0, A.musicGain);
      if (beat === 2 || beat === 6) noise(0.07, A.mood === "sail" ? 0.03 : 0.07, 2600, 0, A.musicGain, "highpass");
      if (A.mood !== "sail" && beat % 2 === 1) noise(0.03, 0.02, 6000, 0, A.musicGain, "highpass");
    }, interval);
  };
  A.stopMusic = function () { if (A.timer) { clearInterval(A.timer); A.timer = null; } };
  A.setMood = function (m) {
    if (A.mood === m) return;
    const was = !!A.timer;
    A.mood = m;
    if (was) { A.stopMusic(); A.startMusic(); }
  };
  A.setMuted = function (m) { A.muted = m; if (A.master) A.master.gain.value = m ? 0 : 0.5; };
})();
