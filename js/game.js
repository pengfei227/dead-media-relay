/* Dead Media Relay — game.js
 * Decode Challenge: the key transmits a letter (later rounds: a short word)
 * by lamp + beep only. Guess it before the clock runs out.
 * 10 rounds, streaks and speed bonuses, operator-rank score card.
 */
(function (global) {
  'use strict';

  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var WORDS = ['SOS', 'CAT', 'DOG', 'SUN', 'SEA', 'SKY', 'HOME', 'LOVE',
               'CODE', 'WIRE', 'FIRE', 'WIND', 'RAIN', 'SNOW', 'STAR', 'MOON'];
  var TOTAL = 10;

  var els = {};
  var player = null;
  var state = null;

  function $(id) { return document.getElementById(id); }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pickOptions(target, pool) {
    var opts = [target];
    var copy = shuffle(pool.slice());
    for (var i = 0; i < copy.length && opts.length < 4; i++) {
      if (opts.indexOf(copy[i]) === -1) opts.push(copy[i]);
    }
    return shuffle(opts);
  }

  function setLamp(on) {
    els.lamp.classList.toggle('on', !!on);
  }

  function playTarget() {
    if (!state || state.locked) return;
    var enc = global.DMR.morse.encode(state.target);
    player.load(enc.tokens, 85);
    state.replays++;
    player.play();
  }

  function startGame() {
    global.DMR.audio.ensure();
    state = {
      round: 0, score: 0, streak: 0, best: 0,
      correct: 0, target: null, locked: false,
      deadline: 0, timer: null, replays: 0
    };
    els.startBtn.style.display = 'none';
    els.card.style.display = 'none';
    els.panel.style.display = 'block';
    nextRound();
  }

  function nextRound() {
    state.round++;
    state.locked = false;
    state.replays = 0;
    if (state.round > TOTAL) return finish();
    var isWord = state.round > 6;
    state.target = isWord
      ? WORDS[Math.floor(Math.random() * WORDS.length)]
      : LETTERS[Math.floor(Math.random() * LETTERS.length)];
    var limit = isWord ? 30 : 18;

    els.roundLabel.textContent = 'ROUND ' + state.round + ' / ' + TOTAL +
      (isWord ? ' · WORD' : ' · LETTER');
    els.scoreLabel.textContent = 'SCORE ' + state.score;
    els.streakLabel.textContent = state.streak > 1 ? 'STREAK ×' + state.streak : '';
    els.feedback.textContent = 'Listen… 听发报';
    els.feedback.className = 'game-feedback';

    var opts = pickOptions(state.target, isWord ? WORDS : LETTERS);
    els.options.innerHTML = '';
    opts.forEach(function (opt) {
      var b = document.createElement('button');
      b.className = 'opt-btn';
      b.textContent = opt;
      b.addEventListener('click', function () { answer(opt, b); });
      els.options.appendChild(b);
    });

    startClock(limit);
    setTimeout(playTarget, 450);
  }

  function startClock(seconds) {
    stopClock();
    state.deadline = Date.now() + seconds * 1000;
    els.clockBar.style.width = '100%';
    state.timer = setInterval(function () {
      var left = Math.max(0, state.deadline - Date.now());
      els.clockBar.style.width = (left / (seconds * 10)) + '%';
      if (left <= 0) { stopClock(); timeout(); }
    }, 100);
  }

  function stopClock() {
    if (state && state.timer) { clearInterval(state.timer); state.timer = null; }
  }

  function lockOptions(reveal) {
    var btns = els.options.querySelectorAll('.opt-btn');
    btns.forEach(function (b) {
      b.disabled = true;
      if (b.textContent === state.target) b.classList.add('right');
      else if (reveal && b.textContent === reveal) b.classList.add('wrong');
    });
  }

  function answer(opt, btn) {
    if (state.locked) return;
    state.locked = true;
    stopClock();
    player.stop(); setLamp(false);
    var left = Math.max(0, state.deadline - Date.now());
    if (opt === state.target) {
      state.correct++;
      state.streak++;
      state.best = Math.max(state.best, state.streak);
      var speedBonus = Math.round(left / 1000) * 2;
      var streakBonus = Math.min(50, (state.streak - 1) * 10);
      var gained = 100 + speedBonus + streakBonus - (state.replays > 1 ? 20 : 0);
      state.score += gained;
      lockOptions(null);
      els.feedback.textContent = '✓ Correct! +' + gained + ' — ' +
        state.target + ' = ' + global.DMR.morse.encode(state.target).display;
      els.feedback.className = 'game-feedback good';
    } else {
      state.streak = 0;
      lockOptions(opt);
      els.feedback.textContent = '✗ That was ' + state.target + ' = ' +
        global.DMR.morse.encode(state.target).display + ' — listen again:';
      els.feedback.className = 'game-feedback bad';
      setTimeout(function () {
        var enc = global.DMR.morse.encode(state.target);
        player.load(enc.tokens, 95);
        player.play();
      }, 500);
    }
    els.scoreLabel.textContent = 'SCORE ' + state.score;
    setTimeout(nextRound, state.correct && opt === state.target ? 1600 : 3400);
  }

  function timeout() {
    if (state.locked) return;
    state.locked = true;
    state.streak = 0;
    player.stop(); setLamp(false);
    lockOptions(null);
    els.feedback.textContent = '⏱ Time! It was ' + state.target + ' = ' +
      global.DMR.morse.encode(state.target).display;
    els.feedback.className = 'game-feedback bad';
    setTimeout(nextRound, 2600);
  }

  function rankFor(score) {
    if (score >= 1250) return ['首席报务员', 'CHIEF OPERATOR'];
    if (score >= 850) return ['熟练报务员', 'SKILLED OPERATOR'];
    if (score >= 450) return ['报务员', 'OPERATOR'];
    return ['见习报务员', 'TRAINEE OPERATOR'];
  }

  function finish() {
    stopClock();
    els.panel.style.display = 'none';
    var rank = rankFor(state.score);
    els.card.style.display = 'block';
    els.cardRank.textContent = rank[0] + ' · ' + rank[1];
    els.cardStats.textContent =
      'Score 分数: ' + state.score + '   ·   Correct 答对: ' + state.correct + '/' + TOTAL +
      '   ·   Best streak 最高连对: ' + state.best;
    els.startBtn.style.display = 'inline-block';
    els.startBtn.textContent = '↻ 再来一局 PLAY AGAIN';
    global.DMR.audio.stampThud();
  }

  function init() {
    els = {
      lamp: $('gameLamp'), startBtn: $('gameStart'), panel: $('gamePanel'),
      card: $('gameCard'), cardRank: $('gameCardRank'), cardStats: $('gameCardStats'),
      roundLabel: $('gameRound'), scoreLabel: $('gameScore'), streakLabel: $('gameStreak'),
      feedback: $('gameFeedback'), options: $('gameOptions'), clockBar: $('gameClockBar'),
      replayBtn: $('gameReplay')
    };
    if (!els.startBtn) return;
    player = new global.DMR.audio.MorsePlayer(function (idx, tok, on) { setLamp(on); }, null);
    els.startBtn.addEventListener('click', startGame);
    els.replayBtn.addEventListener('click', function () {
      if (state && !state.locked) playTarget();
    });
    document.addEventListener('keydown', function (e) {
      if (!state || state.locked || els.panel.style.display === 'none') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = e.target && e.target.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return; /* typing a telegram, not answering */
      var k = e.key.toUpperCase();
      if (/^[A-Z]$/.test(k) && state.target.length === 1) {
        var btns = els.options.querySelectorAll('.opt-btn');
        for (var i = 0; i < btns.length; i++) {
          if (btns[i].textContent === k) { answer(k, btns[i]); break; }
        }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
