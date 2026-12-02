/* Dead Media Relay — app.js
 * The relay state machine:
 *   input → typewriter → morse key → shortwave radio → telefax → paper
 * Each stage leaves its artifact on the page (typed strip, code strip,
 * waveform, printed sheet), like an assembly line of dead machines.
 */
(function (global) {
  'use strict';

  var M = global.DMR.morse;
  var A = global.DMR.audio;
  var P = global.DMR.paper;

  var els = {};
  var timers = [];
  var run = null; /* per-run state */

  function $(id) { return document.getElementById(id); }
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function setStage(name) {
    run.stage = name;
    document.querySelectorAll('.stage').forEach(function (s) {
      var n = s.getAttribute('data-stage');
      s.classList.toggle('active', n === name);
    });
    document.querySelectorAll('.rail-step').forEach(function (s) {
      var order = ['input', 'typewriter', 'morse', 'radio', 'fax'];
      var mine = order.indexOf(s.getAttribute('data-stage'));
      var cur = order.indexOf(name);
      s.classList.toggle('done', mine < cur || name === 'done');
      s.classList.toggle('active', mine === cur);
    });
    var active = document.querySelector('.stage[data-stage="' + name + '"]');
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (active) active.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }

  /* Build a token timeline with an exact token→character map, so the
   * follow-along display can highlight the character being sent. */
  function buildTimeline(text) {
    var tokens = [];
    var charStart = []; /* token index where each char begins */
    var chars = text.split('');
    chars.forEach(function (ch, i) {
      charStart[i] = tokens.length;
      if (ch === ' ') { tokens.push({ type: 'gap', units: 7, char: ' ' }); return; }
      var enc = M.encode(ch);
      enc.tokens.forEach(function (t) { tokens.push(t); });
      var next = chars[i + 1];
      if (next && next !== ' ') tokens.push({ type: 'gap', units: 3, char: ch });
      if (next === ' ' && chars[i + 2]) { /* word gap added by the space itself */ }
    });
    return { tokens: tokens, charStart: charStart };
  }

  function charIndexAt(timeline, tokenIdx) {
    var cs = timeline.charStart;
    var idx = 0;
    for (var i = 0; i < cs.length; i++) { if (cs[i] <= tokenIdx) idx = i; }
    return idx;
  }

  /* ---------------- stage 1: typewriter ---------------- */

  function stageTypewriter(done) {
    setStage('typewriter');
    els.typedText.textContent = '';
    els.typeStrip.classList.remove('torn');
    var text = run.raw;
    var i = 0;
    function tick() {
      if (run.cancelled) return;
      if (i >= text.length) {
        A.carriageReturn();
        later(function () {
          els.typeStrip.classList.add('torn');
          later(done, 650);
        }, 420);
        return;
      }
      els.typedText.textContent += text[i];
      A.typeClick();
      i++;
      later(tick, 52 + Math.random() * 55);
    }
    later(tick, 350);
  }

  /* ---------------- stage 2: morse key ---------------- */

  function stageMorse(done) {
    setStage('morse');
    var timeline = buildTimeline(run.transmit);
    run.timeline = timeline;
    /* Follow-along chips. */
    els.morseStrip.innerHTML = '';
    run.chips = [];
    run.transmit.split('').forEach(function (ch) {
      if (ch === ' ') {
        var sep = document.createElement('span');
        sep.className = 'chip-sep';
        sep.textContent = '/';
        els.morseStrip.appendChild(sep);
        run.chips.push(null);
        return;
      }
      var chip = document.createElement('span');
      chip.className = 'chip';
      chip.innerHTML = '<b></b><i></i>';
      chip.querySelector('b').textContent = ch;
      chip.querySelector('i').textContent = M.codeOf(ch) || '';
      els.morseStrip.appendChild(chip);
      run.chips.push(chip);
    });
    els.morseNow.textContent = '—';

    run.player = new A.MorsePlayer(function (idx, tok, on) {
      els.keyLamp.classList.toggle('on', !!on);
      if (idx < 0) { els.morseNow.textContent = '—'; return; }
      var ci = charIndexAt(timeline, idx);
      run.chips.forEach(function (c, j) {
        if (!c) return;
        c.classList.toggle('now', j === ci);
        if (j < ci) c.classList.add('sent');
      });
      var ch = run.transmit[ci];
      if (ch && ch !== ' ') els.morseNow.textContent = ch + '  ' + (M.codeOf(ch) || '');
    }, function () {
      run.chips.forEach(function (c) { if (c) { c.classList.remove('now'); c.classList.add('sent'); } });
      els.keyLamp.classList.remove('on');
      later(done, 500);
    });
    run.player.load(timeline.tokens, run.unit);
    updatePauseBtn();
    later(function () { if (!run.cancelled) run.player.play(); }, 400);
  }

  function updatePauseBtn() {
    if (!run || !run.player) return;
    els.morsePause.textContent = run.player.playing ? '⏸ 暂停 PAUSE' : '▶ 继续 RESUME';
  }

  /* ---------------- stage 3: shortwave radio ---------------- */

  function envelopeSamples(tokens, count) {
    var total = 0;
    tokens.forEach(function (t) { total += t.type === 'gap' ? t.units : (t.type === 'dit' ? 1 : 3); });
    var samples = new Array(count).fill(0);
    var cursor = 0;
    tokens.forEach(function (t) {
      var dur = t.type === 'gap' ? t.units : (t.type === 'dit' ? 1 : 3);
      if (t.type !== 'gap') {
        var from = Math.floor((cursor / total) * count);
        var to = Math.floor(((cursor + dur) / total) * count);
        for (var i = from; i < to && i < count; i++) samples[i] = 1;
      }
      cursor += dur;
    });
    return samples;
  }

  function stageRadio(done) {
    setStage('radio');
    els.radioStatus.textContent = 'TUNING… 调谐中';
    els.radioStatus.classList.remove('lost');
    els.retransmitBtn.style.display = 'none';
    run.radio = new A.Radio();
    run.radio.start();

    var canvas = els.waveCanvas;
    var ctx2d = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    var samples = envelopeSamples(run.timeline.tokens, 720);
    var DUR = 6800; /* ms for the signal to cross */
    var start = null;
    var attempt = run.radioAttempt;

    /* Attempt 1: a survivable fade at ~35%, then a killing fade at ~70%
     * that stops the run and offers retransmit. Attempt 2: one mild fade. */
    var fades = attempt === 1
      ? [{ at: 0.34, dur: 0.16, depth: 0.75, fatal: false },
         { at: 0.68, dur: 0.10, depth: 1.0, fatal: true }]
      : [{ at: 0.45, dur: 0.18, depth: 0.55, fatal: false }];

    var dead = false;
    function fadeAmount(p) {
      var amt = 0;
      for (var i = 0; i < fades.length; i++) {
        var f = fades[i];
        if (p >= f.at && p <= f.at + f.dur) {
          var k = (p - f.at) / f.dur;
          amt = Math.max(amt, f.depth * Math.sin(k * Math.PI));
        }
      }
      return amt;
    }

    function frame(ts) {
      if (run.cancelled || dead) return;
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / DUR);
      var fade = fadeAmount(p);
      run.radio.setFade(fade);

      /* Static background. */
      ctx2d.fillStyle = '#0d1f16';
      ctx2d.fillRect(0, 0, W, H);
      /* Cheap static: random dots instead of per-pixel work. */
      ctx2d.fillStyle = 'rgba(180,220,190,0.10)';
      for (var s = 0; s < 130; s++) {
        ctx2d.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
      /* Grid. */
      ctx2d.strokeStyle = 'rgba(120,200,150,0.14)';
      ctx2d.lineWidth = 1;
      for (var gx = 0; gx <= W; gx += 60) { ctx2d.beginPath(); ctx2d.moveTo(gx, 0); ctx2d.lineTo(gx, H); ctx2d.stroke(); }
      for (var gy = 0; gy <= H; gy += 30) { ctx2d.beginPath(); ctx2d.moveTo(0, gy); ctx2d.lineTo(W, gy); ctx2d.stroke(); }

      /* Waveform: carrier wobble × morse envelope × (1 - fade) + noise. */
      ctx2d.strokeStyle = '#ffb347';
      ctx2d.lineWidth = 2.2;
      ctx2d.shadowColor = 'rgba(255,179,71,0.65)';
      ctx2d.shadowBlur = 7;
      ctx2d.beginPath();
      var upto = Math.floor(p * W);
      for (var x = 0; x <= upto; x++) {
        var si = Math.floor((x / W) * samples.length);
        var env = samples[si] ? 1 : 0.22;
        var carrier = Math.sin(x * 0.11 + ts * 0.02) * 0.6 + Math.sin(x * 0.031 - ts * 0.008) * 0.4;
        var noise = (Math.random() * 2 - 1) * fade * 26;
        var y = H / 2 + carrier * env * (1 - fade) * 44 + noise + (Math.random() * 2 - 1) * fade * 6;
        if (x === 0) ctx2d.moveTo(x, y); else ctx2d.lineTo(x, y);
      }
      ctx2d.stroke();
      ctx2d.shadowBlur = 0;

      /* Fade zone shading. */
      fades.forEach(function (f) {
        ctx2d.fillStyle = 'rgba(255,70,50,0.07)';
        ctx2d.fillRect(f.at * W, 0, f.dur * W, H);
      });

      var fatal = fades.filter(function (f) { return f.fatal; })[0];
      if (fatal && p >= fatal.at + fatal.dur * 0.55) {
        dead = true;
        run.radio.setFade(1);
        els.radioStatus.textContent = '⚠ SIGNAL LOST — 信号衰落，报文丢失';
        els.radioStatus.classList.add('lost');
        els.retransmitBtn.style.display = 'inline-block';
        return;
      }

      els.radioStatus.textContent = fade > 0.45 ? 'STATIC… 衰落中' :
        ('ON AIR — 传输中 ' + Math.round(p * 100) + '%');
      if (p < 1) requestAnimationFrame(frame);
      else {
        run.radio.setFade(0);
        els.radioStatus.textContent = '✓ RECEIVED — 接收完毕';
        els.radioStatus.classList.remove('lost');
        later(function () { run.radio.stop(); done(); }, 550);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- stage 4: telefax + paper ---------------- */

  function wrapChars(text, n) {
    var lines = [];
    var cur = '';
    var words = String(text).split(' ');
    words.forEach(function (w) {
      while (w.length > n) { if (cur) { lines.push(cur); cur = ''; } lines.push(w.slice(0, n)); w = w.slice(n); }
      if ((cur + ' ' + w).trim().length > n) { lines.push(cur); cur = w; }
      else cur = cur ? cur + ' ' + w : w;
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }

  function stageFax(done) {
    setStage('fax');
    els.faxPaper.classList.remove('stamped');
    els.faxLines.innerHTML = '';
    els.faxStamp.style.opacity = '0';
    var dateStr = P.fmtDate(run.date);
    var lines = [];
    lines.push({ t: 'T E L E G R A M · 电 报', c: 'fx-head' });
    lines.push({ t: 'DEAD MEDIA RELAY OFFICE', c: 'fx-sub' });
    lines.push({ t: 'DATE ' + dateStr, c: 'fx-meta' });
    lines.push({ t: 'ROUTE TYPEWRITER > MORSE > SHORTWAVE > TELEFAX', c: 'fx-meta' });
    lines.push({ t: '—— MESSAGE ——', c: 'fx-sep' });
    wrapChars(run.raw, 30).forEach(function (l) { lines.push({ t: l, c: 'fx-body' }); });
    lines.push({ t: '—— AS TRANSMITTED ——', c: 'fx-sep' });
    wrapChars(run.transmit, 38).forEach(function (l) { lines.push({ t: l, c: 'fx-body' }); });
    lines.push({ t: '—— MORSE ——', c: 'fx-sep' });
    wrapChars(run.morseDisplay, 40).forEach(function (l) { lines.push({ t: l, c: 'fx-morse' }); });
    lines.push({ t: '73 · BEST REGARDS · END OF MESSAGE', c: 'fx-foot' });

    var i = 0;
    function printNext() {
      if (run.cancelled) return;
      if (i >= lines.length) {
        later(function () {
          els.faxStamp.style.opacity = '1';
          els.faxPaper.classList.add('stamped');
          A.stampThud();
          later(done, 600);
        }, 300);
        return;
      }
      var div = document.createElement('div');
      div.className = 'fx-line ' + lines[i].c;
      div.textContent = lines[i].t || ' ';
      els.faxLines.appendChild(div);
      els.faxHead.style.top = (div.offsetTop + 6) + 'px';
      A.faxLine();
      i++;
      later(printNext, 240);
    }
    later(printNext, 400);
  }

  /* ---------------- run control ---------------- */

  function startRun() {
    var raw = els.input.value.replace(/\s+/g, ' ').trim();
    if (!raw) {
      els.input.classList.add('shake');
      setTimeout(function () { els.input.classList.remove('shake'); }, 500);
      els.input.focus();
      return;
    }
    A.ensure();
    var conv = M.toTransmittable(raw);
    if (!conv.text) {
      els.note.textContent = '⚠ 这句话里没有可发报的字符（支持字母、数字、常用标点与常见汉字）。';
      return;
    }
    els.note.textContent = conv.unsupported.length
      ? '注：这些字暂不在电码表内，已跳过：' + conv.unsupported.join(' ')
      : '';

    cancelRun();
    run = {
      raw: raw,
      transmit: conv.text,
      morseDisplay: M.encode(conv.text).display,
      date: new Date(),
      unit: run ? run.unit : 80,
      stage: 'input',
      cancelled: false,
      radioAttempt: 1,
      player: null,
      radio: null,
      chips: [],
      timeline: null
    };
    els.sendBtn.disabled = true;
    els.downloadBtn.style.display = 'none';
    els.againBtn.style.display = 'none';

    stageTypewriter(function () {
      stageMorse(function () {
        stageRadio(function () {
          stageFax(function () {
            setStage('done');
            els.downloadBtn.style.display = 'inline-block';
            els.againBtn.style.display = 'inline-block';
            els.sendBtn.disabled = false;
          });
        });
      });
    });
  }

  function cancelRun() {
    clearTimers();
    if (run) {
      run.cancelled = true;
      if (run.player) run.player.stop();
      if (run.radio) run.radio.stop();
    }
  }

  function resetAll() {
    cancelRun();
    run = { unit: run ? run.unit : 80, stage: 'input', cancelled: false, radioAttempt: 1 };
    els.typedText.textContent = '';
    els.morseStrip.innerHTML = '';
    els.faxLines.innerHTML = '';
    els.sendBtn.disabled = false;
    els.downloadBtn.style.display = 'none';
    els.againBtn.style.display = 'none';
    setStage('input');
    els.input.focus();
  }

  function init() {
    els = {
      input: $('msgInput'), count: $('charCount'), sendBtn: $('sendBtn'),
      note: $('inputNote'),
      typeStrip: $('typeStrip'), typedText: $('typedText'),
      morseStrip: $('morseStrip'), morseNow: $('morseNow'), keyLamp: $('keyLamp'),
      morsePause: $('morsePause'),
      waveCanvas: $('waveCanvas'), radioStatus: $('radioStatus'), retransmitBtn: $('retransmitBtn'),
      faxPaper: $('faxPaper'), faxLines: $('faxLines'), faxHead: $('faxHead'), faxStamp: $('faxStamp'),
      downloadBtn: $('downloadBtn'), againBtn: $('againBtn')
    };
    run = { unit: 80, stage: 'input', cancelled: false, radioAttempt: 1 };

    function updateCount() { els.count.textContent = els.input.value.length + ' / 60'; }
    els.input.addEventListener('input', updateCount);
    updateCount();
    els.sendBtn.addEventListener('click', startRun);
    els.input.addEventListener('keydown', function (e) {
      /* The shortcut must respect the disabled SEND button mid-relay. */
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !els.sendBtn.disabled) startRun();
    });

    document.querySelectorAll('.speed-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('.speed-btn').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel');
        document.querySelectorAll('.speed-btn').forEach(function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        run.unit = parseInt(b.getAttribute('data-unit'), 10);
        if (run.player) run.player.unit = run.unit;
      });
    });

    els.morsePause.addEventListener('click', function () {
      if (!run.player) return;
      if (run.player.playing) run.player.pause(); else run.player.play();
      updatePauseBtn();
    });

    els.retransmitBtn.addEventListener('click', function () {
      if (!run || run.stage !== 'radio') return;
      els.retransmitBtn.style.display = 'none';
      els.radioStatus.classList.remove('lost');
      run.radioAttempt++;
      if (run.radio) run.radio.stop();
      stageRadio(function () {
        stageFax(function () {
          setStage('done');
          els.downloadBtn.style.display = 'inline-block';
          els.againBtn.style.display = 'inline-block';
          els.sendBtn.disabled = false;
        });
      });
    });

    els.downloadBtn.addEventListener('click', function () {
      if (!run || !run.transmit) return;
      P.download({
        raw: run.raw, transmit: run.transmit,
        morse: run.morseDisplay, date: run.date
      });
    });
    els.againBtn.addEventListener('click', resetAll);
    setStage('input');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
