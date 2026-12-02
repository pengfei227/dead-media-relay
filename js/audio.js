/* Dead Media Relay — audio.js
 * Every sound in this app is synthesized live with the Web Audio API.
 * There are no audio files. See .kiro/steering/tech.md for the hard rule.
 *
 * Sounds:
 *  - typewriter key click + carriage-return slide & bell
 *  - telegraph sounder beep (single oscillator, gated) — the SAME scheduler
 *    drives the lamp, so sound and light can never drift apart
 *  - shortwave radio: white-noise bed + band-pass sweep, signal fade in/out
 *  - fax/printer: stepper-motor chirps per printed line + paper friction
 */
(function (global) {
  'use strict';

  var ctx = null;
  var master = null;
  var noiseBuffer = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    /* Pre-generate 2s of white noise, reused by every noise-based sound. */
    var len = ctx.sampleRate * 2;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function noiseSource() {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    return src;
  }

  /* ---------- typewriter ---------- */

  function typeClick() {
    if (!ensure()) return;
    var t = ctx.currentTime;
    /* High-passed noise burst (~30ms) — the key strike. */
    var src = noiseSource();
    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 1800;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.5 + Math.random() * 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    src.connect(hp); hp.connect(g); g.connect(master);
    src.start(t, Math.random() * 1.5, 0.05); src.stop(t + 0.05);
    /* Low thump underneath. Pitch jitter keeps it from sounding mechanical. */
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 140 + Math.random() * 60;
    var og = ctx.createGain();
    og.gain.setValueAtTime(0.25, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(og); og.connect(master);
    osc.start(t); osc.stop(t + 0.08);
  }

  function carriageReturn() {
    if (!ensure()) return;
    var t = ctx.currentTime;
    /* Slide: band-passed noise sweeping down. */
    var src = noiseSource();
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 2;
    bp.frequency.setValueAtTime(2400, t);
    bp.frequency.exponentialRampToValueAtTime(500, t + 0.28);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t, Math.random(), 0.32); src.stop(t + 0.32);
    /* Bell at the end of the slide. */
    var osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = 1568;
    var og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t + 0.26);
    og.gain.exponentialRampToValueAtTime(0.22, t + 0.28);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    osc.connect(og); og.connect(master);
    osc.start(t + 0.26); osc.stop(t + 0.8);
  }

  /* ---------- telegraph key ----------
   * A MorsePlayer schedules one element at a time. The oscillator start/stop
   * and the lamp callback are issued from the same tick, so light and sound
   * share one clock by construction. Pause simply stops the chain. */

  function MorsePlayer(onElement, onDone) {
    this.onElement = onElement;   /* fn(index, token, isOn) */
    this.onDone = onDone;
    this.tokens = [];
    this.unit = 80;               /* ms per dit */
    this.index = 0;
    this.playing = false;
    this.timer = null;
    this.osc = null;
    this.oscGain = null;
  }

  MorsePlayer.prototype.load = function (tokens, unitMs) {
    this.stop();
    this.tokens = tokens;
    this.unit = unitMs;
    this.index = 0;
  };

  MorsePlayer.prototype._tone = function (on, durMs) {
    if (!ensure()) return;
    if (on) {
      this._toneOff();
      var t = ctx.currentTime;
      this.osc = ctx.createOscillator();
      this.osc.type = 'sine';
      this.osc.frequency.value = 720;
      this.oscGain = ctx.createGain();
      this.oscGain.gain.setValueAtTime(0.0001, t);
      this.oscGain.gain.exponentialRampToValueAtTime(0.35, t + 0.006);
      this.osc.connect(this.oscGain); this.oscGain.connect(master);
      this.osc.start(t);
      var self = this;
      this._toneTimer = setTimeout(function () { self._toneOff(); }, durMs);
    } else {
      this._toneOff();
    }
  };

  MorsePlayer.prototype._toneOff = function () {
    if (this._toneTimer) { clearTimeout(this._toneTimer); this._toneTimer = null; }
    if (this.osc) {
      try {
        var t = ctx.currentTime;
        this.oscGain.gain.cancelScheduledValues(t);
        this.oscGain.gain.setValueAtTime(this.oscGain.gain.value, t);
        this.oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.008);
        this.osc.stop(t + 0.02);
      } catch (e) { /* already stopped */ }
      this.osc = null; this.oscGain = null;
    }
  };

  MorsePlayer.prototype._step = function () {
    if (!this.playing) return;
    if (this.index >= this.tokens.length) {
      this.playing = false;
      this.onElement(-1, null, false);
      if (this.onDone) this.onDone();
      return;
    }
    var tok = this.tokens[this.index];
    var dur = tok.type === 'gap' ? tok.units * this.unit
            : (tok.type === 'dit' ? this.unit : 3 * this.unit);
    if (tok.type !== 'gap') {
      this._tone(true, dur);
      this.onElement(this.index, tok, true);
    } else {
      this.onElement(this.index, tok, false);
    }
    var self = this;
    this.index++;
    this.timer = setTimeout(function () { self._step(); }, dur);
  };

  MorsePlayer.prototype.play = function () {
    if (this.playing) return;
    ensure();
    this.playing = true;
    this._step();
  };

  MorsePlayer.prototype.pause = function () {
    this.playing = false;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this._toneOff();
    this.onElement(this.index, null, false);
  };

  MorsePlayer.prototype.stop = function () {
    this.pause();
    this.index = 0;
  };

  /* ---------- shortwave radio ---------- */

  function Radio() {
    this.nodes = null;
  }

  /* Start the noise bed + a faint carrier whistle. Returns handles so the
   * stage animation can drive setFade(). */
  Radio.prototype.start = function () {
    if (!ensure()) return;
    this.stop();
    var t = ctx.currentTime;
    var noise = noiseSource();
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 0.6;
    var noiseGain = ctx.createGain(); noiseGain.gain.value = 0.05;
    noise.connect(bp); bp.connect(noiseGain); noiseGain.connect(master);
    noise.start(t, Math.random());

    var carrier = ctx.createOscillator();
    carrier.type = 'sine'; carrier.frequency.value = 880;
    var carrierGain = ctx.createGain(); carrierGain.gain.value = 0.05;
    carrier.connect(carrierGain); carrierGain.connect(master);
    carrier.start(t);

    /* Slow tuning wobble on the band-pass, like a hand on the dial. */
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    var lfoGain = ctx.createGain(); lfoGain.gain.value = 260;
    lfo.connect(lfoGain); lfoGain.connect(bp.frequency);
    lfo.start(t);

    this.nodes = { noise: noise, noiseGain: noiseGain, carrierGain: carrierGain, lfo: lfo, carrier: carrier };
  };

  /* amount 0 = clean signal, 1 = fully drowned in static. */
  Radio.prototype.setFade = function (amount) {
    if (!this.nodes || !ctx) return;
    var t = ctx.currentTime;
    this.nodes.noiseGain.gain.cancelScheduledValues(t);
    this.nodes.noiseGain.gain.setTargetAtTime(0.05 + amount * 0.22, t, 0.12);
    this.nodes.carrierGain.gain.cancelScheduledValues(t);
    this.nodes.carrierGain.gain.setTargetAtTime(0.05 * (1 - amount * 0.9), t, 0.12);
  };

  Radio.prototype.stop = function () {
    if (!this.nodes) return;
    var n = this.nodes; this.nodes = null;
    try { n.noise.stop(); n.lfo.stop(); n.carrier.stop(); } catch (e) {}
  };

  /* ---------- fax / printer ---------- */

  function faxLine() {
    if (!ensure()) return;
    var t = ctx.currentTime;
    /* Stepper chirps: a quick burst of short sawtooth pulses. */
    for (var i = 0; i < 7; i++) {
      var osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 190 + Math.random() * 60;
      var g = ctx.createGain();
      var st = t + i * 0.045;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(0.06, st + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.035);
      osc.connect(g); g.connect(master);
      osc.start(st); osc.stop(st + 0.04);
    }
    /* Paper friction tail. */
    var src = noiseSource();
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.05, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    src.connect(lp); lp.connect(ng); ng.connect(master);
    src.start(t, Math.random(), 0.34); src.stop(t + 0.34);
  }

  function stampThud() {
    if (!ensure()) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + 0.18);
  }

  global.DMR = global.DMR || {};
  global.DMR.audio = {
    ensure: ensure,
    typeClick: typeClick,
    carriageReturn: carriageReturn,
    MorsePlayer: MorsePlayer,
    Radio: Radio,
    faxLine: faxLine,
    stampThud: stampThud
  };
})(typeof window !== 'undefined' ? window : globalThis);
