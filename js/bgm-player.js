const NOTE_MIDI = {
  C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, Bb3: 58, B3: 59,
  C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70, B4: 71,
  C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, Bb5: 82, B5: 83,
  C6: 84,
};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 经典圣诞音乐盒组曲（[旋律音符, 拍数, 低音和弦根音]）
const CHRISTMAS_MEDLEY = [
  // 1. We Wish You a Merry Christmas (F major)
  ['C4', 1, 'F3'], ['F4', 1, null], ['F4', 0.5, null], ['G4', 0.5, null], ['F4', 0.5, null], ['E4', 0.5, null],
  ['D4', 1, 'Bb3'], ['D4', 1, null], ['D4', 1, null],
  ['G4', 1, 'C3'], ['G4', 0.5, null], ['A4', 0.5, null], ['G4', 0.5, null], ['F4', 0.5, null],
  ['E4', 1, 'A3'], ['C4', 1, null], ['C4', 1, null],
  ['A4', 1, 'D3'], ['A4', 0.5, null], ['Bb4', 0.5, null], ['A4', 0.5, null], ['G4', 0.5, null],
  ['F4', 1, 'Bb3'], ['D4', 1, null], ['C4', 0.5, null], ['C4', 0.5, null],
  ['D4', 1, 'C3'], ['G4', 1, null], ['E4', 1, null],
  ['F4', 2.5, 'F3'], [null, 0.5, null],

  // 2. Jingle Bells (chorus, C major)
  ['E4', 1, 'C3'], ['E4', 1, null], ['E4', 2, null],
  ['E4', 1, 'C3'], ['E4', 1, null], ['E4', 2, null],
  ['E4', 1, 'C3'], ['G4', 1, null], ['C4', 1.5, null], ['D4', 0.5, null],
  ['E4', 3.5, 'C3'], [null, 0.5, null],
  ['F4', 1, 'F3'], ['F4', 1, null], ['F4', 1.5, null], ['F4', 0.5, null],
  ['F4', 1, 'C3'], ['E4', 1, null], ['E4', 1, null], ['E4', 0.5, null], ['E4', 0.5, null],
  ['E4', 1, 'G3'], ['D4', 1, null], ['D4', 1, null], ['E4', 1, null],
  ['D4', 2, 'G3'], ['G4', 2, null],
  ['E4', 1, 'C3'], ['E4', 1, null], ['E4', 2, null],
  ['E4', 1, 'C3'], ['E4', 1, null], ['E4', 2, null],
  ['E4', 1, 'C3'], ['G4', 1, null], ['C4', 1.5, null], ['D4', 0.5, null],
  ['E4', 3.5, 'C3'], [null, 0.5, null],
  ['F4', 1, 'F3'], ['F4', 1, null], ['F4', 1.5, null], ['F4', 0.5, null],
  ['F4', 1, 'C3'], ['E4', 1, null], ['E4', 1, null], ['E4', 0.5, null], ['E4', 0.5, null],
  ['G4', 1, 'G3'], ['G4', 1, null], ['F4', 1, null], ['D4', 1, null],
  ['C4', 3, 'C3'], [null, 1, null],

  // 3. Silent Night (C major, gentle)
  ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, null],
  ['E4', 3, 'C3'],
  ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, null],
  ['E4', 3, 'C3'],
  ['D5', 2, 'G3'], ['D5', 1, null],
  ['B4', 3, 'G3'],
  ['C5', 2, 'C3'], ['C5', 1, null],
  ['G4', 3, 'C3'],
  ['A4', 2, 'F3'], ['A4', 1, null],
  ['C5', 1.5, 'F3'], ['B4', 0.5, null], ['A4', 1, null],
  ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, null],
  ['E4', 3, 'C3'],
  ['D5', 2, 'G3'], ['D5', 1, null],
  ['F5', 1.5, 'G3'], ['D5', 0.5, null], ['B4', 1, null],
  ['C5', 3, 'C3'],
  ['E5', 2.5, 'C3'], [null, 0.5, null],
  ['C5', 1, 'G3'], ['G4', 1, null], ['E4', 1, null],
  ['G4', 1.5, 'G3'], ['F4', 0.5, null], ['D4', 1, null],
  ['C4', 4, 'C3'], [null, 1, null],
];

/**
 * 创建背景音乐播放器：优先播放 music/ 中的自定义音频，
 * 若未放入自定义音频，则自动使用内置 Web Audio API 圣诞音乐盒组曲。
 */
export function createBgmPlayer({ customTracks = [], onStateChange } = {}) {
  const tracks = Array.isArray(customTracks) ? customTracks : [];
  let audioCtx = null;
  let masterGain = null;
  let delayNode = null;
  let schedulerTimer = null;
  let nextNoteTime = 0;
  let noteIndex = 0;

  let audioEl = null;
  let trackIndex = 0;

  let playing = false;
  let userMuted = false;
  let pausedForHidden = false;

  const beatSeconds = 60 / 108;

  function notify() {
    if (typeof onStateChange === 'function') {
      onStateChange({ playing, userMuted, custom: tracks.length > 0 });
    }
  }

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();

      const compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 4;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.34;

      delayNode = audioCtx.createDelay(1.0);
      delayNode.delayTime.value = 0.24;
      const delayFeedback = audioCtx.createGain();
      delayFeedback.gain.value = 0.2;
      const delayFilter = audioCtx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2400;

      delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayFilter.connect(compressor);

      masterGain.connect(compressor);
      masterGain.connect(delayNode);
      compressor.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function triggerMusicBoxNote(noteName, time, durationSec) {
    const midi = NOTE_MIDI[noteName];
    if (!midi || !audioCtx || !masterGain) return;
    const freq = midiToFreq(midi);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.28, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0008, time + Math.max(0.55, durationSec * 1.45));
    env.connect(masterGain);

    const osc1 = audioCtx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc1.connect(env);
    osc1.start(time);
    osc1.stop(time + Math.max(0.6, durationSec * 1.5));

    const overtoneGain = audioCtx.createGain();
    overtoneGain.gain.setValueAtTime(0.0001, time);
    overtoneGain.gain.linearRampToValueAtTime(0.06, time + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0005, time + 0.38);
    overtoneGain.connect(masterGain);

    const osc2 = audioCtx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);
    osc2.connect(overtoneGain);
    osc2.start(time);
    osc2.stop(time + 0.4);
  }

  function triggerBassPad(noteName, time, durationSec) {
    const midi = NOTE_MIDI[noteName];
    if (!midi || !audioCtx || !masterGain) return;
    const freq = midiToFreq(midi);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, time);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.11, time + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0008, time + Math.max(1.2, durationSec));

    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    osc.connect(filter);
    filter.connect(env);
    env.connect(masterGain);
    osc.start(time);
    osc.stop(time + Math.max(1.25, durationSec + 0.05));
  }

  function scheduleNotes() {
    if (!playing || !audioCtx) return;
    while (nextNoteTime < audioCtx.currentTime + 0.35) {
      const [melody, beats, bass] = CHRISTMAS_MEDLEY[noteIndex];
      const dur = beats * beatSeconds;
      if (melody) triggerMusicBoxNote(melody, nextNoteTime, dur);
      if (bass) triggerBassPad(bass, nextNoteTime, dur * 2.5);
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
    schedulerTimer = setInterval(scheduleNotes, 120);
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
      if (playing) startSynth();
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
    if (userMuted || playing) return;
    start({ fromUserToggle: false });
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
