/**
 * Interactive Stereo Web Audio Engine
 * ====================================
 * 100% synthesized via Web Audio API — zero external audio assets.
 *
 * Features implemented:
 *   1. Bi-Dimensional Viewport X/Y Synth Spatializer
 *   2. Explicit Mute/Unmute Toggle & Persistence (`localStorage`)
 *   3. Harmonic Dice Roll Sound Effect for Random Read
 *   4. Reading Room Tactile Scroll & Page-Turn Ambience
 *   5. Sound Palette Switcher (Acoustic Piano / Water Droplets / Nature Sanctuary)
 */

(function () {
  'use strict';

  const DEFAULT_PALETTE = 'piano';
  const STORAGE_KEY_PALETTE = 'audio-palette';
  const STORAGE_KEY_MUTED = 'audio-muted';
  const STORAGE_KEY_VOLUME = 'audio-volume';
  const DEFAULT_VOLUME = 0.45;

  // ─── Sound Palette Definitions ───────────────────────────────────────────────
  const PALETTES = {
    piano: {
      label: 'Acoustic Piano',
      navChime:        { type: 'piano', freqA: 523.25, freqB: 659.25 },
      diceArpeggio:    { type: 'piano', notes: [261.63, 329.63, 392.00, 493.88, 523.25] },
      essayCard:       { type: 'piano', freqA: 261.63, freqB: 392.00 },
      creativeCard:    { type: 'piano', freqA: 329.63, freqB: 493.88 },
      projectsCard:    { type: 'piano', freqA: 392.00, freqB: 587.33 },
      returnOrb:       { type: 'piano', freqStart: 261.63, freqEnd: 523.25 },
      searchTap:       { type: 'wood',  freq: 320 },
      footerLink:      { type: 'piano', freqA: 659.25, freqB: 783.99 },
      ambientPresets: [
        { name: 'Piano C4',       type: 'piano', freq: 261.63, decay: 0.8 },
        { name: 'Water Drop',     type: 'water', sweepHigh: 1100, sweepLow: 350, decay: 0.25 },
        { name: 'Piano E4',       type: 'piano', freq: 329.63, decay: 0.8 },
        { name: 'Rain Bead',      type: 'water', sweepHigh: 1400, sweepLow: 600, decay: 0.18 },
        { name: 'Piano G4',       type: 'piano', freq: 392.00, decay: 0.8 },
        { name: 'Deep Pool Plop', type: 'water', sweepHigh: 600,  sweepLow: 150, decay: 0.35 },
      ],
      scrollTick:      { wave: 'sine', freq: 220, decay: 0.05 },
    },

    water: {
      label: 'Water Droplets',
      navChime:        { type: 'water', sweepHigh: 1200, sweepLow: 440 },
      diceArpeggio:    { type: 'waterCascade', notes: [800, 1000, 1200, 1400, 1600] },
      essayCard:       { type: 'water', sweepHigh: 900,  sweepLow: 300 },
      creativeCard:    { type: 'water', sweepHigh: 1300, sweepLow: 500 },
      projectsCard:    { type: 'water', sweepHigh: 1100, sweepLow: 400 },
      returnOrb:       { type: 'water', sweepHigh: 400,  sweepLow: 1200 },
      searchTap:       { type: 'water', sweepHigh: 1500, sweepLow: 800 },
      footerLink:      { type: 'water', sweepHigh: 1600, sweepLow: 900 },
      ambientPresets: [
        { name: 'Gentle Drop',     type: 'water', sweepHigh: 1100, sweepLow: 380, decay: 0.22 },
        { name: 'Raindrop Peak',   type: 'water', sweepHigh: 1500, sweepLow: 700, decay: 0.15 },
        { name: 'Stream Plop',     type: 'water', sweepHigh: 750,  sweepLow: 220, decay: 0.30 },
        { name: 'Forest Dew',      type: 'water', sweepHigh: 1300, sweepLow: 520, decay: 0.20 },
        { name: 'Waterfall Spark', type: 'water', sweepHigh: 1700, sweepLow: 850, decay: 0.16 },
        { name: 'Deep Basin Drop', type: 'water', sweepHigh: 500,  sweepLow: 120, decay: 0.40 },
      ],
      scrollTick:      { wave: 'sine', freq: 440, decay: 0.04 },
    },

    nature: {
      label: 'Nature Sanctuary',
      navChime:        { type: 'chime',   freqA: 587.33, freqB: 880.00 },
      diceArpeggio:    { type: 'kalimba', notes: [261.63, 329.63, 392.00, 523.25, 659.25] },
      essayCard:       { type: 'kalimba', freqA: 261.63, freqB: 392.00 },
      creativeCard:    { type: 'chime',   freqA: 440.00, freqB: 659.25 },
      projectsCard:    { type: 'marimba', freqA: 329.63, freqB: 493.88 },
      returnOrb:       { type: 'bowl',    freq: 261.63,  decay: 1.2 },
      searchTap:       { type: 'wood',    freq: 280 },
      footerLink:      { type: 'chime',   freqA: 880.00, freqB: 1174.66 },
      ambientPresets: [
        { name: 'Bamboo Chime',    type: 'chime',   freqA: 659.25, freqB: 880.00, decay: 0.7 },
        { name: 'Water Droplet',   type: 'water',   sweepHigh: 1200, sweepLow: 400, decay: 0.25 },
        { name: 'Singing Bowl',    type: 'bowl',    freq: 216.00,  decay: 1.4 },
        { name: 'Warm Kalimba',    type: 'kalimba', freq: 329.63,  decay: 0.6 },
        { name: 'Wooden Marimba',  type: 'marimba', freq: 220.00,  decay: 0.5 },
        { name: 'Rain Splash',     type: 'water',   sweepHigh: 1400, sweepLow: 500, decay: 0.2 },
      ],
      scrollTick:      { wave: 'triangle', freq: 160, decay: 0.05 },
    },
  };

  const C_MAJOR_PENTATONIC = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];

  // ─── Engine State ────────────────────────────────────────────────────────────
  let audioCtx = null;
  let masterGain = null;
  let isInitialized = false;
  let currentPalette = DEFAULT_PALETTE;
  let isMutedState = false;
  let currentVolume = DEFAULT_VOLUME;
  let lastAmbientTime = 0;
  let ambientNoteIndex = 0;
  let lastNavSoundAt = 0;

  // Reading room scroll state
  let lastScrollY = 0;
  let scrollTickCooldown = false;
  let isReadingRoom = false;

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  function getPalette() {
    return PALETTES[currentPalette] || PALETTES[DEFAULT_PALETTE];
  }

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_error) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_error) {
      // No-op in restricted contexts.
    }
  }

  function canPlayAudio() {
    return !isMutedState;
  }

  function ensureContext() {
    if (!canPlayAudio()) return null;

    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return null;

      if (!audioCtx) {
        audioCtx = new AudioContextCtor();
        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(currentVolume, audioCtx.currentTime);
        masterGain.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        const resumePromise = audioCtx.resume();
        if (resumePromise && typeof resumePromise.catch === 'function') {
          resumePromise.catch(() => {});
        }
      }
      return audioCtx;
    } catch (_error) {
      return null;
    }
  }

  function getOutputNode(ctx) {
    return masterGain || ctx.destination;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function xToPan(clientX) {
    return clamp((clientX / Math.max(window.innerWidth, 1)) * 2 - 1, -1, 1);
  }

  function yToPitchMultiplier(clientY) {
    const ratio = 1 - (clientY / Math.max(window.innerHeight, 1));
    return 0.5 + ratio * 1.5;
  }

  function snapToPentatonic(freq) {
    const baseC = 261.63;
    const ratio = freq / baseC;
    let octave = 0;
    let r = ratio;
    while (r >= 2) { r /= 2; octave++; }
    while (r < 1) { r *= 2; octave--; }
    let closest = C_MAJOR_PENTATONIC[0];
    let minDiff = Math.abs(r - closest);
    for (let i = 1; i < C_MAJOR_PENTATONIC.length; i++) {
      const diff = Math.abs(r - C_MAJOR_PENTATONIC[i]);
      if (diff < minDiff) { closest = C_MAJOR_PENTATONIC[i]; minDiff = diff; }
    }
    return baseC * closest * Math.pow(2, octave);
  }

  // ─── Core Organic Sound Primitives ──────────────────────────────────────────

  function playPianoTone({ freq, pan = 0, gain = 0.10, decay = 0.8 }) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(clamp(pan, -1, 1), now);
    panner.connect(getOutputNode(ctx));

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(gain, now + 0.005);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    osc1.connect(gain1);
    gain1.connect(panner);
    osc1.start(now);
    osc1.stop(now + decay + 0.05);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.linearRampToValueAtTime(gain * 0.3, now + 0.003);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + decay * 0.6);
    osc2.connect(gain2);
    gain2.connect(panner);
    osc2.start(now);
    osc2.stop(now + decay * 0.6 + 0.05);

    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);
    gain3.gain.setValueAtTime(0, now);
    gain3.gain.linearRampToValueAtTime(gain * 0.12, now + 0.002);
    gain3.gain.exponentialRampToValueAtTime(0.0001, now + decay * 0.4);
    osc3.connect(gain3);
    gain3.connect(panner);
    osc3.start(now);
    osc3.stop(now + decay * 0.4 + 0.05);
  }

  function playWaterDrop({ sweepHigh = 1200, sweepLow = 400, pan = 0, gain = 0.09, decay = 0.22 }) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const panner = ctx.createStereoPanner();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(sweepHigh, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(sweepLow, 40), now + decay * 0.75);

    panner.pan.setValueAtTime(clamp(pan, -1, 1), now);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(gain, now + 0.003);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(gainNode);
    gainNode.connect(panner);
    panner.connect(getOutputNode(ctx));

    osc.start(now);
    osc.stop(now + decay + 0.05);
  }

  function playKalimba({ freq = 330, pan = 0, gain = 0.08, decay = 0.5 }) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscHarmonic = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const panner = ctx.createStereoPanner();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    oscHarmonic.type = 'sine';
    oscHarmonic.frequency.setValueAtTime(freq * 2.756, now);

    panner.pan.setValueAtTime(clamp(pan, -1, 1), now);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(gain, now + 0.002);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(gainNode);
    oscHarmonic.connect(gainNode);
    gainNode.connect(panner);
    panner.connect(getOutputNode(ctx));

    osc.start(now);
    oscHarmonic.start(now);
    osc.stop(now + decay + 0.05);
    oscHarmonic.stop(now + decay + 0.05);
  }

  function playChime({ freqA = 587.33, freqB = 880.00, pan = 0, gain = 0.06, decay = 0.7 }) {
    playPianoTone({ freq: freqA, pan: pan - 0.1, gain, decay });
    playPianoTone({ freq: freqB, pan: pan + 0.1, gain: gain * 0.8, decay: decay * 0.9 });
  }

  function playBowl({ freq = 216, pan = 0, gain = 0.08, decay = 1.2 }) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const panner = ctx.createStereoPanner();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq + 1.8, now);

    panner.pan.setValueAtTime(clamp(pan, -1, 1), now);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(gain, now + 0.08);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(panner);
    panner.connect(getOutputNode(ctx));

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decay + 0.05);
    osc2.stop(now + decay + 0.05);
  }

  // ─── Sound Identity Functions ────────────────────────────────────────────────

  function playNavChime(pan) {
    const now = performance.now();
    if (now - lastNavSoundAt < 250) return;
    lastNavSoundAt = now;

    const p = getPalette().navChime;
    if (p.type === 'water') {
      playWaterDrop({ sweepHigh: p.sweepHigh, sweepLow: p.sweepLow, pan });
    } else if (p.type === 'chime') {
      playChime({ freqA: p.freqA, freqB: p.freqB, pan });
    } else {
      playPianoTone({ freq: p.freqA, pan, gain: 0.08, decay: 0.5 });
      playPianoTone({ freq: p.freqB, pan, gain: 0.06, decay: 0.45 });
    }
  }

  function playEssayCard(pan) {
    const p = getPalette().essayCard;
    if (p.type === 'water') {
      playWaterDrop({ sweepHigh: p.sweepHigh, sweepLow: p.sweepLow, pan });
    } else if (p.type === 'kalimba') {
      playKalimba({ freq: p.freqA, pan, decay: 0.6 });
    } else {
      playPianoTone({ freq: p.freqA, pan, gain: 0.09, decay: 0.7 });
      playPianoTone({ freq: p.freqB, pan, gain: 0.07, decay: 0.65 });
    }
  }

  function playCreativeCard(pan) {
    const p = getPalette().creativeCard;
    if (p.type === 'water') {
      playWaterDrop({ sweepHigh: p.sweepHigh, sweepLow: p.sweepLow, pan });
    } else if (p.type === 'chime') {
      playChime({ freqA: p.freqA, freqB: p.freqB, pan });
    } else {
      playPianoTone({ freq: p.freqA, pan, gain: 0.08, decay: 0.7 });
      playPianoTone({ freq: p.freqB, pan, gain: 0.06, decay: 0.6 });
    }
  }

  function playProjectsCard(pan) {
    const p = getPalette().projectsCard;
    if (p.type === 'water') {
      playWaterDrop({ sweepHigh: p.sweepHigh, sweepLow: p.sweepLow, pan });
    } else if (p.type === 'marimba') {
      playKalimba({ freq: p.freqA, pan, decay: 0.5 });
    } else {
      playPianoTone({ freq: p.freqA, pan, gain: 0.08, decay: 0.6 });
      playPianoTone({ freq: p.freqB, pan, gain: 0.06, decay: 0.55 });
    }
  }

  function playReturnOrb(pan) {
    const p = getPalette().returnOrb;
    if (p.type === 'water') {
      playWaterDrop({ sweepHigh: p.sweepHigh, sweepLow: p.sweepLow, pan });
    } else if (p.type === 'bowl') {
      playBowl({ freq: p.freq, pan, decay: p.decay });
    } else {
      playPianoTone({ freq: p.freqStart, pan, gain: 0.09, decay: 0.6 });
      window.setTimeout(() => {
        playPianoTone({ freq: p.freqEnd, pan: 0, gain: 0.08, decay: 0.7 });
      }, 120);
    }
  }

  function playSearchTap(pan) {
    const p = getPalette().searchTap;
    if (p.type === 'water') {
      playWaterDrop({ sweepHigh: p.sweepHigh, sweepLow: p.sweepLow, pan, decay: 0.15 });
    } else {
      playPianoTone({ freq: p.freq || 320, pan, gain: 0.07, decay: 0.3 });
    }
  }

  function playFooterLink(pan) {
    const p = getPalette().footerLink;
    if (p.type === 'water') {
      playWaterDrop({ sweepHigh: p.sweepHigh, sweepLow: p.sweepLow, pan });
    } else if (p.type === 'chime') {
      playChime({ freqA: p.freqA, freqB: p.freqB, pan });
    } else {
      playPianoTone({ freq: p.freqA, pan, gain: 0.06, decay: 0.6 });
      playPianoTone({ freq: p.freqB, pan, gain: 0.04, decay: 0.5 });
    }
  }

  function playDiceRoll(startPan) {
    const p = getPalette().diceArpeggio;
    const direction = startPan <= 0 ? 1 : -1;
    const notes = p.notes;

    notes.forEach((noteVal, i) => {
      const delay = i * 0.08;
      const notePan = clamp(startPan + direction * (i / (notes.length - 1)) * 1.4, -1, 1);

      window.setTimeout(() => {
        if (!canPlayAudio()) return;
        if (p.type === 'waterCascade') {
          playWaterDrop({ sweepHigh: noteVal, sweepLow: noteVal * 0.4, pan: notePan, gain: 0.07, decay: 0.2 });
        } else if (p.type === 'kalimba') {
          playKalimba({ freq: noteVal, pan: notePan, gain: 0.07, decay: 0.4 });
        } else {
          playPianoTone({ freq: noteVal, pan: notePan, gain: 0.08 - i * 0.006, decay: 0.6 });
        }
      }, delay * 1000);
    });
  }

  function playAmbientClick(clientX, clientY) {
    const now = performance.now();
    const isRapid = (now - lastAmbientTime) < 250;
    lastAmbientTime = now;

    const pan = xToPan(clientX);
    const pitchMul = yToPitchMultiplier(clientY);
    const presets = getPalette().ambientPresets;

    let preset;
    if (isRapid) {
      ambientNoteIndex = (ambientNoteIndex + 1) % presets.length;
      preset = presets[ambientNoteIndex];
    } else {
      ambientNoteIndex = Math.floor(Math.random() * presets.length);
      preset = presets[ambientNoteIndex];
    }

    const baseGain = 0.08;

    if (preset.type === 'water') {
      let highFreq = (preset.sweepHigh || 1100) * pitchMul;
      let lowFreq = (preset.sweepLow || 350) * pitchMul;
      if (isRapid) {
        highFreq = snapToPentatonic(highFreq);
        lowFreq = snapToPentatonic(lowFreq);
      }
      playWaterDrop({ sweepHigh: highFreq, sweepLow: lowFreq, pan, gain: baseGain, decay: preset.decay });
      return;
    }

    if (preset.type === 'bowl') {
      let f = (preset.freq || 216) * pitchMul;
      if (isRapid) f = snapToPentatonic(f);
      playBowl({ freq: f, pan, gain: baseGain, decay: preset.decay });
      return;
    }

    if (preset.type === 'kalimba' || preset.type === 'marimba') {
      let f = (preset.freq || 330) * pitchMul;
      if (isRapid) f = snapToPentatonic(f);
      playKalimba({ freq: f, pan, gain: baseGain, decay: preset.decay });
      return;
    }

    if (preset.type === 'chime') {
      let fA = (preset.freqA || 659.25) * pitchMul;
      let fB = (preset.freqB || 880.00) * pitchMul;
      if (isRapid) { fA = snapToPentatonic(fA); fB = snapToPentatonic(fB); }
      playChime({ freqA: fA, freqB: fB, pan, gain: baseGain * 0.8, decay: preset.decay });
      return;
    }

    let baseFreq = (preset.freq || 261.63) * pitchMul;
    if (isRapid) baseFreq = snapToPentatonic(baseFreq);
    playPianoTone({ freq: baseFreq, pan, gain: baseGain, decay: preset.decay || 0.8 });
  }

  function playScrollTick() {
    if (!canPlayAudio()) return;
    const scrollY = window.scrollY || 0;
    const pan = clamp(((scrollY % 400) / 200) - 1, -1, 1);

    if (currentPalette === 'water') {
      playWaterDrop({ sweepHigh: 1400, sweepLow: 900, pan, gain: 0.02, decay: 0.08 });
    } else {
      playPianoTone({ freq: 440, pan, gain: 0.015, decay: 0.15 });
    }
  }

  // ─── Mute Controls ───────────────────────────────────────────────────────────

  function updateMuteButtons() {
    const buttons = document.querySelectorAll('[data-audio-mute]');
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', isMutedState ? 'true' : 'false');
      btn.setAttribute('aria-label', isMutedState ? 'Unmute audio' : 'Mute audio');
      btn.classList.toggle('is-muted', isMutedState);
      const labelEl = btn.querySelector('[data-audio-mute-label]');
      if (labelEl) {
        labelEl.textContent = isMutedState ? 'Muted' : 'Sound on';
      }
    });
  }

  function setMuted(muted) {
    isMutedState = Boolean(muted);
    writeStorage(STORAGE_KEY_MUTED, isMutedState ? 'true' : 'false');
    updateMuteButtons();
  }

  function toggleMute() {
    setMuted(!isMutedState);
    if (!isMutedState) {
      ensureContext();
      playSearchTap(0);
    }
  }

  function bindMuteButtons() {
    const buttons = document.querySelectorAll('[data-audio-mute]');
    buttons.forEach((btn) => {
      if (btn.dataset.audioMuteBound === 'true') return;
      btn.dataset.audioMuteBound = 'true';
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        toggleMute();
      });
    });
    updateMuteButtons();
  }

  function loadSavedMuteState() {
    const saved = readStorage(STORAGE_KEY_MUTED);
    if (saved === 'true') {
      isMutedState = true;
    } else if (saved === 'false') {
      isMutedState = false;
    } else {
      isMutedState = false;
    }
  }

  // ─── Volume Controls ─────────────────────────────────────────────────────────

  function setVolume(nextVolume) {
    const clamped = clamp(Number(nextVolume), 0, 1);
    if (Number.isNaN(clamped)) return;
    currentVolume = clamped;
    if (masterGain && audioCtx) {
      masterGain.gain.setValueAtTime(currentVolume, audioCtx.currentTime);
    }
    writeStorage(STORAGE_KEY_VOLUME, String(currentVolume));
    document.querySelectorAll('[data-audio-volume]').forEach((slider) => {
      const targetVal = String(Math.round(currentVolume * 100));
      if (slider.value !== targetVal) {
        slider.value = targetVal;
      }
    });
  }

  function loadSavedVolume() {
    const saved = readStorage(STORAGE_KEY_VOLUME);
    if (saved !== null) {
      const parsed = Number(saved);
      if (!Number.isNaN(parsed)) {
        currentVolume = clamp(parsed, 0, 1);
        return;
      }
    }
    currentVolume = DEFAULT_VOLUME;
  }

  function bindVolumeSliders() {
    document.querySelectorAll('[data-audio-volume]').forEach((slider) => {
      slider.value = String(Math.round(currentVolume * 100));
      if (slider.dataset.audioVolumeBound === 'true') return;
      slider.dataset.audioVolumeBound = 'true';
      slider.addEventListener('input', (event) => {
        event.stopPropagation();
        const raw = Number(slider.value);
        if (!Number.isNaN(raw)) {
          setVolume(raw / 100);
        }
      });
    });
  }

  // ─── Event Routing ───────────────────────────────────────────────────────────

  function getElementPan(el) {
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    return xToPan(centerX);
  }

  function handleGlobalClick(event) {
    if (!canPlayAudio()) return;

    if (!isInitialized) {
      ensureContext();
      isInitialized = true;
    }

    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    // Skip controls that manage their own audio feedback.
    if (target.closest('[data-audio-mute], [data-palette], .sound-palette-switcher')) {
      return;
    }

    const pan = xToPan(event.clientX);

    // 1. Nav links (single clean chime — playPageTransition deduplicates via lastNavSoundAt)
    const navLink = target.closest('.site-nav a, .site-header a, .floating-dock a, .bento-dock a');
    if (navLink) {
      playNavChime(getElementPan(navLink));
      return;
    }

    // 2. Random Read / Dice Roll
    const diceButton = target.closest('[data-random-read]');
    if (diceButton) {
      playDiceRoll(pan);
      return;
    }

    // 3. Category cards
    const essayCard = target.closest('.home-category-card--essays');
    if (essayCard) { playEssayCard(getElementPan(essayCard)); return; }

    const creativeCard = target.closest('.home-category-card--creative');
    if (creativeCard) { playCreativeCard(getElementPan(creativeCard)); return; }

    const projectsCard = target.closest('.home-category-card--projects');
    if (projectsCard) { playProjectsCard(getElementPan(projectsCard)); return; }

    // 4. Reading room return orb
    const returnOrb = target.closest('.reading-room-home-orb');
    if (returnOrb) { playReturnOrb(getElementPan(returnOrb)); return; }

    // 5. Search & secondary buttons / inputs / audio toggle
    const searchEl = target.closest('.button-secondary, button, input[type="text"], input[type="search"]');
    if (searchEl && !target.closest('.site-nav')) {
      playSearchTap(getElementPan(searchEl));
      return;
    }

    // 6. Footer links
    const footerLink = target.closest('.site-footer a');
    if (footerLink) { playFooterLink(getElementPan(footerLink)); return; }

    // 7. Any clickable element not caught above
    const clickable = target.closest('a, button');
    if (clickable) {
      playSearchTap(getElementPan(clickable));
      return;
    }

    // 8. Empty background click — ambient spatial sound
    playAmbientClick(event.clientX, event.clientY);
  }

  // ─── Reading Room Scroll Handler ─────────────────────────────────────────────

  function handleReadingRoomScroll() {
    if (!isInitialized || !canPlayAudio() || scrollTickCooldown) return;

    const scrollY = window.scrollY || 0;
    const delta = Math.abs(scrollY - lastScrollY);

    if (delta > 120) {
      lastScrollY = scrollY;
      scrollTickCooldown = true;
      playScrollTick();
      window.setTimeout(() => { scrollTickCooldown = false; }, 250);
    }
  }

  // ─── Sound Palette Switcher & Keyboard Navigation ────────────────────────────

  function syncPaletteButtons(activeKey) {
    const buttons = document.querySelectorAll('[data-palette]');
    buttons.forEach((btn) => {
      const isActive = btn.dataset.palette === activeKey;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
      if (btn.getAttribute('role') === 'radio') {
        btn.setAttribute('tabindex', isActive ? '0' : '-1');
      }
    });
  }

  function bindRadioGroupBehavior(container) {
    if (!container || container.dataset.radioGroupBound === 'true') return;
    container.dataset.radioGroupBound = 'true';

    const buttons = Array.from(container.querySelectorAll('[data-palette]'));
    if (!buttons.length) return;

    buttons.forEach((btn, index) => {
      if (btn.dataset.paletteBound !== 'true') {
        btn.dataset.paletteBound = 'true';
        btn.addEventListener('click', (event) => {
          event.stopPropagation();
          switchPalette(btn.dataset.palette);
        });
      }

      btn.addEventListener('keydown', (event) => {
        let nextIndex = -1;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          nextIndex = (index + 1) % buttons.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          nextIndex = (index - 1 + buttons.length) % buttons.length;
        } else if (event.key === 'Home') {
          nextIndex = 0;
        } else if (event.key === 'End') {
          nextIndex = buttons.length - 1;
        }

        if (nextIndex === -1) return;
        event.preventDefault();
        const nextBtn = buttons[nextIndex];
        switchPalette(nextBtn.dataset.palette);
        nextBtn.focus();
      });
    });
  }

  function bindExistingPaletteControls() {
    const radioGroups = document.querySelectorAll('[role="radiogroup"]');
    radioGroups.forEach((group) => {
      if (group.querySelector('[data-palette]')) {
        bindRadioGroupBehavior(group);
      }
    });
    syncPaletteButtons(currentPalette);
  }

  function createPaletteSwitcher() {
    // If the template already renders palette controls, bind them instead of duplicating.
    const existingPaletteBtns = document.querySelectorAll('[data-palette]');
    if (existingPaletteBtns.length > 0) {
      bindExistingPaletteControls();
      return;
    }

    if (document.querySelector('.sound-palette-switcher')) return;

    const footer = document.querySelector('.site-footer .footer-content');
    if (!footer) return;

    const container = document.createElement('div');
    container.className = 'sound-palette-switcher';
    container.setAttribute('role', 'radiogroup');
    container.setAttribute('aria-label', 'Sound palette');

    const label = document.createElement('span');
    label.className = 'sound-palette-label';
    label.textContent = '♪';
    label.setAttribute('aria-hidden', 'true');
    container.appendChild(label);

    Object.keys(PALETTES).forEach((key) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sound-palette-btn';
      btn.dataset.palette = key;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', key === currentPalette ? 'true' : 'false');
      btn.setAttribute('tabindex', key === currentPalette ? '0' : '-1');
      btn.setAttribute('aria-label', PALETTES[key].label);
      btn.textContent = PALETTES[key].label;
      if (key === currentPalette) btn.classList.add('is-active');
      container.appendChild(btn);
    });

    footer.appendChild(container);
    bindRadioGroupBehavior(container);
  }

  function switchPalette(key) {
    if (!PALETTES[key]) return;
    currentPalette = key;
    syncPaletteButtons(key);

    if (canPlayAudio()) {
      ensureContext();
      if (key === 'water') {
        playWaterDrop({ sweepHigh: 1200, sweepLow: 400, pan: 0, gain: 0.08, decay: 0.25 });
      } else if (key === 'nature') {
        playChime({ freqA: 587.33, freqB: 880.00, pan: 0, gain: 0.07, decay: 0.6 });
      } else {
        playPianoTone({ freq: 523.25, pan: 0, gain: 0.08, decay: 0.6 });
      }
    }

    writeStorage(STORAGE_KEY_PALETTE, key);
  }

  function loadSavedPalette() {
    const saved = readStorage(STORAGE_KEY_PALETTE);
    if (saved && PALETTES[saved]) {
      currentPalette = saved;
    } else {
      currentPalette = DEFAULT_PALETTE;
    }
  }

  function autoAdaptPalette() {
    if (readStorage(STORAGE_KEY_PALETTE)) return;

    const timeAttr = document.documentElement.getAttribute('data-time');
    if (timeAttr === 'night') {
      currentPalette = 'nature';
    } else if (timeAttr === 'dawn' || timeAttr === 'dusk') {
      currentPalette = 'water';
    } else {
      currentPalette = DEFAULT_PALETTE;
    }
  }

  // ─── Dynamic Page Transition Sound Crossfade ─────────────────────────────────

  function playPageTransition(preset) {
    if (!canPlayAudio()) return;

    // Avoid overlapping with a nav click chime that just fired for the same navigation.
    const now = performance.now();
    if (now - lastNavSoundAt < 250) return;
    lastNavSoundAt = now;

    if (!ensureContext()) return;

    if (preset === 'page-turn') {
      playWaterDrop({ sweepHigh: 1400, sweepLow: 500, pan: -0.6, gain: 0.05, decay: 0.2 });
      window.setTimeout(() => {
        playPianoTone({ freq: 523.25, pan: 0.6, gain: 0.06, decay: 0.4 });
      }, 70);
    } else if (preset === 'soft-zoom-in') {
      const notes = [261.63, 329.63, 392.00, 523.25];
      notes.forEach((freq, i) => {
        window.setTimeout(() => {
          const pan = -0.7 + (i / (notes.length - 1)) * 1.4;
          playPianoTone({ freq, pan, gain: 0.07 - i * 0.008, decay: 0.5 });
        }, i * 70);
      });
    } else if (preset === 'dissolve-lift') {
      const notes = [392.00, 329.63, 261.63, 196.00];
      notes.forEach((freq, i) => {
        window.setTimeout(() => {
          const pan = 0.5 - (i / (notes.length - 1)) * 1.0;
          playPianoTone({ freq, pan, gain: 0.06, decay: 0.5 });
        }, i * 70);
      });
    } else {
      playWaterDrop({ sweepHigh: 1200, sweepLow: 440, pan: -0.4, gain: 0.04, decay: 0.2 });
      window.setTimeout(() => {
        playPianoTone({ freq: 440, pan: 0.4, gain: 0.05, decay: 0.4 });
      }, 80);
    }
  }

  // ─── Initialization ──────────────────────────────────────────────────────────

  function init() {
    loadSavedMuteState();
    loadSavedVolume();
    loadSavedPalette();
    autoAdaptPalette();

    document.addEventListener('click', handleGlobalClick);

    isReadingRoom = document.body.classList.contains('page--reading-room');
    if (isReadingRoom) {
      lastScrollY = window.scrollY || 0;
      window.addEventListener('scroll', handleReadingRoomScroll, { passive: true });
    }

    bindMuteButtons();
    bindVolumeSliders();
    createPaletteSwitcher();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      isReadingRoom = document.body.classList.contains('page--reading-room');
      if (isReadingRoom) {
        lastScrollY = window.scrollY || 0;
      }
      bindMuteButtons();
      bindVolumeSliders();
      createPaletteSwitcher();
    }
  });

  window.AudioEngine = {
    switchPalette,
    getCurrentPalette: () => currentPalette,
    getPaletteNames: () => Object.keys(PALETTES).map((k) => ({ key: k, label: PALETTES[k].label })),
    playPageTransition,
    isMuted: () => isMutedState,
    setMuted,
    toggleMute,
    getVolume: () => currentVolume,
    setVolume,
  };
})();
