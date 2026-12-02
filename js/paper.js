/* Dead Media Relay — paper.js
 * Renders the finished telegram onto an offscreen <canvas> with a
 * procedurally aged paper look (speckles, stains, folds, burnt edges,
 * office stamp) and exports it as a downloadable PNG.
 * The aging is seeded from the message text, so the same message always
 * produces the same sheet — deterministic, no image assets involved.
 */
(function (global) {
  'use strict';

  var W = 1000, H = 1340;

  /* Small deterministic PRNG (mulberry32). */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashText(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }

  function fmtDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2) +
           ' ' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2);
  }

  /* Word-wrap by measured width. Works for Latin and CJK (CJK chars are
   * naturally wider under measureText, and we break per character there). */
  function wrap(ctx, text, maxWidth) {
    var lines = [];
    var words = String(text).split(' ');
    var line = '';
    function pushCharwise(chunk) {
      var cur = '';
      for (var i = 0; i < chunk.length; i++) {
        if (ctx.measureText(cur + chunk[i]).width > maxWidth && cur) {
          lines.push(cur); cur = '';
        }
        cur += chunk[i];
      }
      return cur;
    }
    words.forEach(function (word) {
      var trial = line ? line + ' ' + word : word;
      if (ctx.measureText(trial).width <= maxWidth) { line = trial; return; }
      if (line) { lines.push(line); line = ''; }
      if (ctx.measureText(word).width > maxWidth) line = pushCharwise(word);
      else line = word;
    });
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }

  function drawAging(ctx, rand) {
    /* Base paper. */
    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#f2e3ba');
    grad.addColorStop(0.5, '#eedcae');
    grad.addColorStop(1, '#e8d199');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    /* Fibre speckle. */
    for (var i = 0; i < 2600; i++) {
      var x = rand() * W, y = rand() * H;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(120,90,40,0.05)' : 'rgba(255,250,230,0.06)';
      ctx.fillRect(x, y, 1 + rand() * 2, 1);
    }
    /* Age spots / foxing. */
    for (var s = 0; s < 26; s++) {
      var sx = rand() * W, sy = rand() * H, r = 4 + rand() * 26;
      var rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      rg.addColorStop(0, 'rgba(150,105,45,' + (0.05 + rand() * 0.08) + ')');
      rg.addColorStop(1, 'rgba(150,105,45,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    /* One dignified coffee ring. */
    var cx = W * (0.68 + rand() * 0.2), cy = H * (0.1 + rand() * 0.12);
    ctx.strokeStyle = 'rgba(120,72,20,0.16)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, 58 + rand() * 14, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,72,20,0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 66 + rand() * 14, 0, Math.PI * 2); ctx.stroke();

    /* Fold lines: a soft dark line with a light line beside it. */
    function fold(vertical, pos) {
      ctx.strokeStyle = 'rgba(105,80,40,0.13)'; ctx.lineWidth = 2;
      ctx.beginPath();
      if (vertical) { ctx.moveTo(pos, 0); ctx.lineTo(pos, H); } else { ctx.moveTo(0, pos); ctx.lineTo(W, pos); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,246,220,0.20)'; ctx.lineWidth = 1;
      ctx.beginPath();
      if (vertical) { ctx.moveTo(pos + 2, 0); ctx.lineTo(pos + 2, H); } else { ctx.moveTo(0, pos + 2); ctx.lineTo(W, pos + 2); }
      ctx.stroke();
    }
    fold(true, W * (0.32 + rand() * 0.1));
    fold(false, H * (0.42 + rand() * 0.1));

    /* Burnt / darkened edges. */
    var eg = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
    eg.addColorStop(0, 'rgba(90,55,10,0)');
    eg.addColorStop(1, 'rgba(90,55,10,0.30)');
    ctx.fillStyle = eg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(96,60,16,0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, W - 12, H - 12);
  }

  function drawStamp(ctx, rand, dateStr) {
    var x = W - 235, y = 268, r = 104;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.16 - rand() * 0.08);
    ctx.globalAlpha = 0.62;
    ctx.strokeStyle = '#43438c';
    ctx.fillStyle = '#43438c';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, r - 26, 0, Math.PI * 2); ctx.stroke();
    /* Circular text. */
    var label = '· DEAD MEDIA RELAY OFFICE · EST 2026 ';
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var step = (Math.PI * 2) / label.length;
    for (var i = 0; i < label.length; i++) {
      ctx.save();
      ctx.rotate(-Math.PI / 2 + i * step);
      ctx.translate(0, -(r - 13));
      ctx.fillText(label[i], 0, 0);
      ctx.restore();
    }
    ctx.font = '700 25px Georgia, serif';
    ctx.fillText('RECEIVED', 0, -16);
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText(dateStr, 0, 12);
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText('No. ' + pad(Math.floor(rand() * 9000) + 1000, 4), 0, 38);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* data: { raw, transmit, morse, date } */
  function render(data) {
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var rand = rng(hashText(data.transmit + '|' + data.raw));
    var dateStr = fmtDate(data.date);

    drawAging(ctx, rand);

    var ink = '#2e2416';
    ctx.fillStyle = ink;
    ctx.textBaseline = 'alphabetic';

    /* ---- Header ---- */
    ctx.textAlign = 'center';
    ctx.font = '700 64px Georgia, "Times New Roman", serif';
    ctx.fillText('T E L E G R A M', W / 2, 118);
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText('电 报', W / 2, 162);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = 'rgba(46,36,22,0.75)';
    ctx.fillText('D E A D   M E D I A   R E L A Y   O F F I C E', W / 2, 190);
    ctx.fillStyle = ink;
    ctx.fillRect(70, 206, W - 140, 3);
    ctx.fillRect(70, 214, W - 140, 1);

    /* ---- Meta block ---- */
    ctx.textAlign = 'left';
    ctx.font = '19px "Courier New", monospace';
    var meta = [
      'DATE / 日期 : ' + dateStr,
      'ROUTE / 路径: TYPEWRITER > MORSE KEY > SHORTWAVE > TELEFAX',
      'WORDS / 字数: ' + data.transmit.split(' ').filter(Boolean).length +
        '   CHARS / 字符: ' + data.transmit.replace(/ /g, '').length
    ];
    meta.forEach(function (line, i) { ctx.fillText(line, 72, 252 + i * 28); });

    drawStamp(ctx, rand, dateStr.split(' ')[0]);

    /* ---- Body ---- */
    var y = 400;
    ctx.font = '700 17px Georgia, serif';
    ctx.fillStyle = 'rgba(46,36,22,0.7)';
    ctx.fillText('MESSAGE / 报文', 72, y);
    y += 14;
    ctx.fillRect(72, y, 180, 1.5);
    y += 44;
    ctx.fillStyle = ink;
    ctx.font = '26px "Courier New", monospace';
    var bodyLines = wrap(ctx, data.raw, W - 144);
    bodyLines.forEach(function (line) { ctx.fillText(line, 72, y); y += 38; });

    y += 22;
    ctx.font = '700 17px Georgia, serif';
    ctx.fillStyle = 'rgba(46,36,22,0.7)';
    ctx.fillText('AS TRANSMITTED / 发报文本', 72, y);
    y += 36;
    ctx.fillStyle = ink;
    ctx.font = '21px "Courier New", monospace';
    var txLines = wrap(ctx, data.transmit, W - 144);
    txLines.forEach(function (line) { ctx.fillText(line, 72, y); y += 30; });

    y += 18;
    ctx.font = '700 17px Georgia, serif';
    ctx.fillStyle = 'rgba(46,36,22,0.7)';
    ctx.fillText('MORSE / 电码', 72, y);
    y += 36;
    ctx.fillStyle = ink;
    /* Shrink the Morse block if the message is long, so it never overflows.
     * The font must be set BEFORE the first wrap, or wrap() measures with
     * whatever font the label above left behind and lines overflow. */
    var morseSize = 21;
    ctx.font = morseSize + 'px "Courier New", monospace';
    var morseLines = wrap(ctx, data.morse.replace(/\//g, ' / '), W - 144);
    while (morseLines.length * (morseSize + 8) > (H - 190) - y && morseSize > 12) {
      morseSize -= 2;
      ctx.font = morseSize + 'px "Courier New", monospace';
      morseLines = wrap(ctx, data.morse.replace(/\//g, ' / '), W - 144);
    }
    ctx.font = morseSize + 'px "Courier New", monospace';
    morseLines.forEach(function (line) { ctx.fillText(line, 72, y); y += morseSize + 9; });

    /* ---- Footer ---- */
    ctx.fillRect(70, H - 132, W - 140, 1.5);
    ctx.textAlign = 'center';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillStyle = ink;
    ctx.fillText('7 3', W / 2, H - 84);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = 'rgba(46,36,22,0.75)';
    ctx.fillText('BEST REGARDS · 致以最美好的祝愿 · END OF MESSAGE', W / 2, H - 52);

    return canvas;
  }

  function download(data) {
    var canvas = render(data);
    var name = 'telegram-' + data.date.getFullYear() + pad(data.date.getMonth() + 1, 2) +
      pad(data.date.getDate(), 2) + '-' + pad(data.date.getHours(), 2) + pad(data.date.getMinutes(), 2) + '.png';
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      }, 'image/png');
    } else {
      var a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    return canvas;
  }

  global.DMR = global.DMR || {};
  global.DMR.paper = { render: render, download: download, fmtDate: fmtDate };
})(typeof window !== 'undefined' ? window : globalThis);
