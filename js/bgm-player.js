const NOTE_MIDI = {
  C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, Bb3: 58, B3: 59,
  C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70, B4: 71,
  C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, Bb5: 82, B5: 83,
  C6: 84, D6: 86, E6: 88, F6: 89, G6: 91, A6: 93,
};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 圣诞空灵八音盒组曲：[旋律音符(高音区叮叮叮), 拍数, 空灵铺底和弦, 附加选项]
// options: { sleigh: boolean, sparkle: string[] }
const CHRISTMAS_MEDLEY = [
  // 1. Jingle Bells（清脆晶莹的“叮叮叮”开场）
  ['E5', 1, ['C4', 'G4'], { sleigh: true }], ['E5', 1, null, { sleigh: true }], ['E5', 2, null, { sparkle: ['G6'] }],
  ['E5', 1, ['C4', 'G4'], { sleigh: true }], ['E5', 1, null, { sleigh: true }], ['E5', 2, null, { sparkle: ['C6'] }],
  ['E5', 1, ['C4', 'E4', 'G4'], { sleigh: true }], ['G5', 1, null], ['C5', 1.5, null], ['D5', 0.5, null],
  ['E5', 3.5, ['C4', 'G4', 'B4'], { sparkle: ['G6', 'E6'] }], [null, 0.5, null],

  ['F5', 1, ['F4', 'A4', 'C5'], { sleigh: true }], ['F5', 1, null, { sleigh: true }], ['F5', 1.5, null], ['F5', 0.5, null],
  ['F5', 1, ['C4', 'G4'], { sleigh: true }], ['E5', 1, null], ['E5', 1, null], ['E5', 0.5, null], ['E5', 0.5, null],
  ['E5', 1, ['G3', 'D4', 'G4'], { sleigh: true }], ['D5', 1, null], ['D5', 1, null], ['E5', 1, null],
  ['D5', 2, ['G3', 'D4'], { sparkle: ['D6'] }], ['G5', 2, null, { sparkle: ['G6'] }],

  ['E5', 1, ['C4', 'G4'], { sleigh: true }], ['E5', 1, null, { sleigh: true }], ['E5', 2, null, { sparkle: ['G6'] }],
  ['E5', 1, ['C4', 'G4'], { sleigh: true }], ['E5', 1, null, { sleigh: true }], ['E5', 2, null, { sparkle: ['C6'] }],
  ['E5', 1, ['C4', 'E4', 'G4'], { sleigh: true }], ['G5', 1, null], ['C5', 1.5, null], ['D5', 0.5, null],
  ['E5', 3.5, ['C4', 'G4', 'B4'], { sparkle: ['G6', 'E6'] }], [null, 0.5, null],

  ['F5', 1, ['F4', 'A4', 'C5'], { sleigh: true }], ['F5', 1, null, { sleigh: true }], ['F5', 1.5, null], ['F5', 0.5, null],
  ['F5', 1, ['C4', 'G4'], { sleigh: true }], ['E5', 1, null], ['E5', 1, null], ['E5', 0.5, null], ['E5', 0.5, null],
  ['G5', 1, ['G3', 'D4', 'G4'], { sleigh: true }], ['G5', 1, null], ['F5', 1, null], ['D5', 1, null],
  ['C5', 3, ['C4', 'G4', 'E5'], { sparkle: ['G6', 'C6'] }], [null, 1, null],

  // 2. Silent Night（空灵飘雪夜）
  ['G5', 1.5, ['C4', 'G4', 'E5']], ['A5', 0.5, null], ['G5', 1, null],
  ['E5', 3, ['C4', 'G4'], { sparkle: ['C6'] }],
  ['G5', 1.5, ['C4', 'G4', 'E5']], ['A5', 0.5, null], ['G5', 1, null],
  ['E5', 3, ['C4', 'G4'], { sparkle: ['G6'] }],
  ['D6', 2, ['G3', 'D4', 'B4']], ['D6', 1, null],
  ['B5', 3, ['G3', 'D4'], { sparkle: ['G6'] }],
  ['C6', 2, ['C4', 'G4', 'E5']], ['C6', 1, null],
  ['G5', 3, ['C4', 'G4'], { sparkle: ['E6'] }],
  ['A5', 2, ['F4', 'C5']], ['A5', 1, null],
  ['C6', 1.5, ['F4', 'A4', 'C5']], ['B5', 0.5, null], ['A5', 1, null],
  ['G5', 1.5, ['C4', 'G4']], ['A5', 0.5, null], ['G5', 1, null],
  ['E5', 3, ['C4', 'G4'], { sparkle: ['C6'] }],
  ['D6', 2, ['G3', 'D4', 'B4']], ['D6', 1, null],
  ['F6', 1.5, ['G3', 'D4', 'F5']], ['D6', 0.5, null], ['B5', 1, null],
  ['C6', 3, ['C4', 'G4', 'E5'], { sparkle: ['G6'] }],
  ['E6', 2.5, ['C4', 'G4']], [null, 0.5, null],
  ['C6', 1, ['G3', 'D4', 'G4']], ['G5', 1, null], ['E5', 1, null],
  ['G5', 1.5, ['G3', 'D4']], ['F5', 0.5, null], ['D5', 1, null],
  ['C5', 4, ['C4', 'G4', 'E5'], { sparkle: ['G6', 'C6'] }], [null, 1, null],

  // 3. We Wish You a Merry Christmas（温暖圆舞曲风铃）
  ['C5', 1, ['F3', 'C4', 'A4'], { sleigh: true }], ['F5', 1, null], ['F5', 0.5, null], ['G5', 0.5, null], ['F5', 0.5, null], ['E5', 0.5, null],
  ['D5', 1, ['Bb3', 'F4'], { sleigh: true }], ['D5', 1, null], ['D5', 1, null],
  ['G5', 1, ['C4', 'G4'], { sleigh: true }], ['G5', 0.5, null], ['A5', 0.5, null], ['G5', 0.5, null], ['F5', 0.5, null],
  ['E5', 1, ['A3', 'E4'], { sleigh: true }], ['C5', 1, null], ['C5', 1, null],
  ['A5', 1, ['D4', 'A4'], { sleigh: true }], ['A5', 0.5, null], ['Bb5', 0.5, null], ['A5', 0.5, null], ['G5', 0.5, null],
  ['F5', 1, ['Bb3', 'F4'], { sleigh: true }], ['D5', 1, null], ['C5', 0.5, null], ['C5', 0.5, null],
  ['D5', 1, ['C4', 'G4'], { sleigh: true }], ['G5', 1, null], ['E5', 1, null],
  ['F5', 2.5, ['F3', 'C4', 'A4'], { sparkle: ['C6', 'F6'] }], [null, 0.5, null],
];

function createReverbImpulse(ctx, duration = 3.2, decay = 2.6) {
  const length = Math.floor(ctx.sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // 轻度低通平滑，保留空灵空气感而不刺耳
      lp = lp * 0.62 + white * 0.38;
      data[i] = lp * env;
    }
  }
  return impulse;
}

function createNoiseBuffer(ctx, duration = 0.14) {
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * 创建背景音乐播放器：优先播放 music/ 中的自定义音频，
 * 若未放入自定义音频，则自动使用内置 Web Audio API 空灵圣诞八音盒/风铃组曲。
 */
export function createBgmPlayer({ customTracks = [], onStateChange } = {}) {
  const tracks = Array.isArray(customTracks) ? customTracks : [];
  let audioCtx = null;
  let dryGain = null;
  let wetGain = null;
  let padGain = null;
  let noiseBuffer = null;
  let schedulerTimer = null;
  let nextNoteTime = 0;
  let noteIndex = 0;
  let panStep = 0;

  let audioEl = null;
  let trackIndex = 0;

  let playing = false;
  let userMuted = false;
  let pausedForHidden = false;

  const beatSeconds = 60 / 98;

  function notify() {
    if (typeof onStateChange === 'function') {
      onStateChange({ playing, enabled: !userMuted, userMuted, custom: tracks.length > 0 });
    }
  }

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();

      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 3.5;

      const masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.42;

      dryGain = audioCtx.createGain();
      dryGain.gain.value = 0.52;

      wetGain = audioCtx.createGain();
      wetGain.gain.value = 0.62;

      padGain = audioCtx.createGain();
      padGain.gain.value = 0.35;

      const convolver = audioCtx.createConvolver();
      convolver.buffer = createReverbImpulse(audioCtx, 3.2, 2.5);

      // 回声立体声扩散，增强空灵感
      const echoDelay = audioCtx.createDelay(1.0);
      echoDelay.delayTime.value = 0.31;
      const echoFeedback = audioCtx.createGain();
      echoFeedback.gain.value = 0.24;
      const echoFilter = audioCtx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 3600;

      echoDelay.connect(echoFilter);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(echoDelay);
      echoFilter.connect(convolver);

      dryGain.connect(masterGain);
      wetGain.connect(convolver);
      wetGain.connect(echoDelay);
      padGain.connect(convolver);
      padGain.connect(masterGain);
      convolver.connect(masterGain);

      masterGain.connect(compressor);
      compressor.connect(audioCtx.destination);

      noiseBuffer = createNoiseBuffer(audioCtx, 0.14);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function routeWithPan(node, panValue) {
    if (typeof audioCtx.createStereoPanner === 'function') {
      const panner = audioCtx.createStereoPanner();
      panner.pan.value = panValue;
      node.connect(panner);
      panner.connect(dryGain);
      panner.connect(wetGain);
    } else {
      node.connect(dryGain);
      node.connect(wetGain);
    }
  }

  function triggerCrystalChime(noteName, time, durationSec, gainScale = 1) {
    const midi = NOTE_MIDI[noteName];
    if (!midi || !audioCtx || !dryGain || !wetGain) return;
    const freq = midiToFreq(midi);
    const tail = Math.max(1.5, durationSec * 1.9);

    const out = audioCtx.createGain();
    out.gain.value = 1;
    panStep = (panStep + 1) % 4;
    const panMap = [-0.28, 0.18, -0.15, 0.28];
    routeWithPan(out, panMap[panStep]);

    // 1. 清澈铃铛基音（叮~ 长余韵）
    const env1 = audioCtx.createGain();
    env1.gain.setValueAtTime(0.0001, time);
    env1.gain.linearRampToValueAtTime(0.24 * gainScale, time + 0.006);
    env1.gain.exponentialRampToValueAtTime(0.0006, time + tail);

    const osc1 = audioCtx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc1.connect(env1);
    env1.connect(out);
    osc1.start(time);
    osc1.stop(time + tail + 0.05);

    // 2. 高八度水晶泛音（模拟钢片琴/八音盒“叮”的清脆触键）
    const env2 = audioCtx.createGain();
    env2.gain.setValueAtTime(0.0001, time);
    env2.gain.linearRampToValueAtTime(0.08 * gainScale, time + 0.004);
    env2.gain.exponentialRampToValueAtTime(0.0004, time + 0.45);

    const osc2 = audioCtx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, time);
    osc2.connect(env2);
    env2.connect(out);
    osc2.start(time);
    osc2.stop(time + 0.48);

    // 3. 金属钟琴非谐波瞬态（极短的“叮”金属敲击光泽）
    const env3 = audioCtx.createGain();
    env3.gain.setValueAtTime(0.0001, time);
    env3.gain.linearRampToValueAtTime(0.045 * gainScale, time + 0.002);
    env3.gain.exponentialRampToValueAtTime(0.0003, time + 0.11);

    const osc3 = audioCtx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3.98, time);
    osc3.connect(env3);
    env3.connect(out);
    osc3.start(time);
    osc3.stop(time + 0.13);
  }

  function triggerEtherealPad(chordNotes, time, durationSec) {
    if (!Array.isArray(chordNotes) || !audioCtx || !padGain) return;
    const hold = Math.max(2.6, durationSec * 3.2);
    chordNotes.forEach((noteName) => {
      const midi = NOTE_MIDI[noteName];
      if (!midi) return;
      const freq = midiToFreq(midi);

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(880, time);

      const env = audioCtx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(0.065, time + 0.55);
      env.gain.exponentialRampToValueAtTime(0.0005, time + hold);

      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      osc.connect(filter);
      filter.connect(env);
      env.connect(padGain);
      osc.start(time);
      osc.stop(time + hold + 0.06);
    });
  }

  function triggerSleighShimmer(time) {
    if (!audioCtx || !noiseBuffer || !wetGain) return;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;

    const bandpass = audioCtx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(7200, time);
    bandpass.Q.setValueAtTime(3.2, time);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.022, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0003, time + 0.12);

    src.connect(bandpass);
    bandpass.connect(env);
    env.connect(wetGain);
    src.start(time);
    src.stop(time + 0.13);
  }

  function scheduleNotes() {
    if (!playing || !audioCtx) return;
    while (nextNoteTime < audioCtx.currentTime + 0.4) {
      const [melody, beats, chord, opts] = CHRISTMAS_MEDLEY[noteIndex];
      const dur = beats * beatSeconds;
      if (melody) triggerCrystalChime(melody, nextNoteTime, dur, 1);
      if (chord) triggerEtherealPad(chord, nextNoteTime, dur);
      if (opts && opts.sleigh) triggerSleighShimmer(nextNoteTime);
      if (opts && Array.isArray(opts.sparkle)) {
        opts.sparkle.forEach((spNote, idx) => {
          triggerCrystalChime(spNote, nextNoteTime + (idx + 1) * (beatSeconds * 0.45), dur, 0.42);
        });
      }
      nextNoteTime += dur;
      noteIndex = (noteIndex + 1) % CHRISTMAS_MEDLEY.length;
    }
  }

  function startSynth() {
    const ctx = ensureAudioContext();
    if (!ctx) return false;
    clearInterval(schedulerTimer);
    nextNoteTime = ctx.currentTime + 0.05;
    scheduleNotes();
    schedulerTimer = setInterval(scheduleNotes, 110);
    return true;
  }

  function stopSynth() {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend().catch(() => {});
    }
  }

  function startCustomAudio() {
    if (!tracks.length) return false;
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.preload = 'auto';
      audioEl.volume = 0.45;
      audioEl.addEventListener('ended', () => {
        if (!playing || !tracks.length) return;
        trackIndex = (trackIndex + 1) % tracks.length;
        audioEl.src = tracks[trackIndex];
        audioEl.play().catch(() => {});
      });
      audioEl.addEventListener('error', () => {
        if (!playing) return;
        stopCustomAudio();
        startSynth();
      });
    }
    if (!audioEl.src) {
      audioEl.src = tracks[trackIndex % tracks.length];
    }
    audioEl.play().catch(() => {
      // 浏览器拦截自动播放时保持开启意图，等待首次用户交互后恢复播放
    });
    return true;
  }

  function stopCustomAudio() {
    if (audioEl) {
      audioEl.pause();
    }
  }

  function start({ fromUserToggle = false } = {}) {
    if (fromUserToggle) userMuted = false;
    if (playing) return true;
    playing = true;
    const ok = tracks.length ? startCustomAudio() : startSynth();
    if (!ok) playing = false;
    notify();
    return playing;
  }

  function stop({ fromUserToggle = false } = {}) {
    if (fromUserToggle) userMuted = true;
    if (!playing) {
      notify();
      return;
    }
    playing = false;
    stopCustomAudio();
    stopSynth();
    notify();
  }

  function toggle() {
    if (playing) {
      stop({ fromUserToggle: true });
    } else {
      start({ fromUserToggle: true });
    }
    return playing;
  }

  function unlockFromGesture() {
    if (userMuted) return;
    if (!playing) {
      start({ fromUserToggle: false });
      return;
    }
    if (tracks.length && audioEl && audioEl.paused) {
      audioEl.play().catch(() => {});
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (playing) {
        pausedForHidden = true;
        stop({ fromUserToggle: false });
      }
    } else if (pausedForHidden && !userMuted) {
      pausedForHidden = false;
      start({ fromUserToggle: false });
    }
  });

  return {
    start,
    stop,
    toggle,
    unlockFromGesture,
    isPlaying: () => playing,
    hasCustomTracks: () => tracks.length > 0,
  };
}
