/* 김기범의 간호노트 — 앱 로직 (레트로 도트 · 게임 5종(교수님 피하기 포함) · 오답 도감 · 뱃지/진화/호감도 · 헤더 EXP/연속학습/오늘 목표 · 이펙트) */
(function () {
  'use strict';

  var QUIZ = window.NP_QUIZ || [];
  var CASES = window.NP_CASES || [];
  var NANDA = window.NP_NANDA || [];
  var LABS = window.NP_LABS || [];
  var TOOLS = window.NP_TOOLS || { skills: [], flashcards: [], prac: [] };
  var DRUG = window.NP_DRUG || [];
  var PROF = window.NP_PROF || [];
  var MEDTERMS = window.NP_MEDTERMS || [];
  var SKILLS_DATA = window.NP_SKILLS || [];
  var PHARM = window.NP_PHARM || [];
  var CHEAT = window.NP_CHEAT || [];
  var HIDDEN = window.NP_HIDDEN || [];
  PROF.forEach(function (p, i) { p.uid = 'prof_' + p.id; p.idx = i; });

  var LS = window.localStorage;
  var SS = window.sessionStorage;
  var CIRCLED = ['①', '②', '③', '④', '⑤'];
  var ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var REDUCE_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return ESC_MAP[ch]; });
  }
  function $(id) { return document.getElementById(id); }
  function lsGet(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { LS.removeItem(k); } catch (e) {} }
  function nowISO() { return new Date().toISOString(); }
  function parseJSON(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayKST() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function dateAdd(ymd, days) {
    var p = String(ymd).split('-');
    var d = new Date(Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10)));
    d.setUTCDate(d.getUTCDate() + days);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function fmtNum(n) {
    var v = Math.round(Number(n) * 100) / 100;
    return String(v);
  }
  function shortDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getMonth() + 1) + '/' + pad2(d.getDate());
  }
  function shuffleArr(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ================= 레트로 8비트 사운드 (AudioContext 지원 확인) ================= */
  var SFX = (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    var supported = !!AC;
    var ctx = null;
    var on = lsGet('np_sfx') !== 'off';
    function getCtx() {
      if (!supported) return null;
      if (!ctx) { try { ctx = new AC(); } catch (e) { ctx = null; supported = false; return null; } }
      if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      return ctx;
    }
    function beep(freq, t0, dur, type, vol, slideTo) {
      var c = getCtx(); if (!c) return;
      try {
        var o = c.createOscillator(), g = c.createGain();
        o.type = type || 'square';
        var t = c.currentTime + t0;
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.linearRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(vol == null ? 0.05 : vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) {}
    }
    function play(name) {
      if (!on || !supported) return;
      if (name === 'correct') { beep(660, 0, 0.08, 'square', 0.05); beep(880, 0.08, 0.13, 'square', 0.05); }
      else if (name === 'wrong') { beep(220, 0, 0.16, 'sawtooth', 0.05, 130); }
      else if (name === 'hammer') { beep(150, 0, 0.12, 'square', 0.08, 60); beep(90, 0.06, 0.2, 'triangle', 0.07); }
      else if (name === 'fire') { beep(150, 0, 0.35, 'sawtooth', 0.07, 560); beep(110, 0.22, 0.45, 'square', 0.06, 65); }
      else if (name === 'level') { beep(523, 0, 0.09, 'square', 0.05); beep(659, 0.09, 0.09, 'square', 0.05); beep(784, 0.18, 0.09, 'square', 0.05); beep(1047, 0.27, 0.22, 'square', 0.055); }
      else if (name === 'tick') { beep(880, 0, 0.045, 'square', 0.04); }
      else if (name === 'select') { beep(520, 0, 0.05, 'square', 0.04); }
      else if (name === 'start') { beep(392, 0, 0.1, 'square', 0.05); beep(523, 0.1, 0.1, 'square', 0.05); beep(784, 0.2, 0.2, 'square', 0.055); }
      else if (name === 'badge') { beep(784, 0, 0.07, 'square', 0.05); beep(988, 0.07, 0.07, 'square', 0.05); beep(1319, 0.14, 0.2, 'square', 0.05); }
      else if (name === 'heart') { beep(988, 0, 0.06, 'triangle', 0.05); beep(1319, 0.06, 0.1, 'triangle', 0.05); }
      else if (name === 'timeup') { beep(392, 0, 0.14, 'square', 0.06); beep(294, 0.14, 0.25, 'square', 0.06); }
    }
    function toggle() { on = !on; lsSet('np_sfx', on ? 'on' : 'off'); if (on) play('select'); return on; }
    return { play: play, toggle: toggle, isOn: function () { return on; }, supported: function () { return supported; } };
  })();

  /* ================= 도트 스프라이트 (SVG 픽셀 그리드) ================= */
  var PIX_PAL = { K: '#07061a', H: '#d7dcef', S: '#ffd2a6', G: '#2b2a55', W: '#f6f7ff', T: '#e94f7a', Y: '#ffd93d', R: '#e8434f', B: '#a9683a', P: '#ff7fb0', C: '#3ae8ff', O: '#ff9a3d', Q: '#7a74d8', M: '#5cf28f', N: '#3e56c9', U: '#5a3a2a', V: '#2fb7a0', D: '#1f2f70', L: '#fff1a8', A: '#ffb627', F: '#0e6f73', '1': '#ffb3a3', '2': '#ff8078', '3': '#e5434f' };
  var PIX = {
    prof: ["....KKKKKKKK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHSSSSSSHHK..", "..KHSSSSSSSSHK..", "..KSSKKSSKKSSK..", "..KSKGGKKGGKSK..", "..KSSSSSSSSSSK..", "..KSSSSKKSSSSK..", "...KSSSSSSSSK...", "....KKSSSSKK....", "...KWWWWWWWWK...", "..KWWWTYWWWWWK..", ".KWWWWTTWWWWWWK.", ".KWWWWTTWWWWWWK.", ".KWWWWWWWWWWWWK.", "..KWWKKKKKKWWK..", "..KKKK....KKKK.."],
    prof_angry: ["....KKKKKKKK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHSSSSSSHHK..", "..KHRSRRRRSRHK..", "..KSRRSSSSRRSK..", "..KSYYSSSSYYSK..", "..KSSSSSSSSSSK..", "..KSSRRRRRRSSK..", "...KSRRRRRRSK...", "....KKSSSSKK....", "...KWWWWWWWWK...", "..KWWWTYWWWWWK..", ".KWWWWTTWWWWWWK.", ".KWWWWTTWWWWWWK.", ".KWWWWWWWWWWWWK.", "..KWWKKKKKKWWK..", "..KKKK....KKKK.."],
    mallet: ["..KKKKKKKK..", ".KPPPPPPPPK.", "KPPRRRRRRPPK", "KPPRRRRRRPPK", ".KRRRRRRRRK.", "..KKKBBKKK..", "....KBBK....", "....KBBK....", "....KBBK....", "....KBBK....", "....KBBK....", "....KKKK...."],
    star: [".....K.....", "....KYK....", "..KKKYKKK..", ".KYYKYKYYK.", "..KYYYYYK..", "KYYYKKYYYK.", "..KYYYYYK..", ".KYYKYKYYK.", "..KKKYKKK..", "....KYK....", ".....K....."],
    flameA: ["...K.....", "..KYK....", ".KYYYK.K.", ".KYYOKYK.", "KYYOOOYK.", "KYYOOOOK.", ".KYOOOK..", "..KOOOK..", "...KKK..."],
    flameB: ["....K....", "....KYK..", "..KKYYYK.", ".KYYOOYK.", ".KYOOOYK.", ".KYOOOOYK", "KYYOOOOK.", ".KOOOOK..", "..KKKK..."],
    icon_lab: ["..KKKK..", "..KWCK..", "..KWCK..", ".KKCCKK.", "KCCCCCCK", "KCBBBBCK", "KCBBBBCK", "KCCCCCCK", ".KKKKKK."],
    icon_nanda: ["..KKKK..", ".KPPPPK.", "KPPWPPPK", "KPWPPWPK", "KPPPPPPK", "KPPWPPPK", ".KPPPPK.", "..KKKK.."],
    icon_drug: [".KKKK...", "KPPWWK..", "KPWWWWK.", "KWWWWPK.", "KWWWWPK.", ".KWWPK..", "..KKK..."],
    icon_heart: [".KK.KK..", "KRRKRRK.", "KRRRRRK.", ".KRRRK..", "..KRK...", "...K...."],
    icon_prof: ["..KKKK..", ".KHHHHK.", "KHSSSSHK", "KSGKKGSK", "KSSSSSSK", ".KSSSSK.", "KWWTTWWK", "KWWTTWWK"],
    nurse1: ["....KKKKKKKK....", "...KBBBBBBBBK...", "..KBBBBBBBBBBK..", "..KBBSSSSSSBBK..", "..KBSSSSSSSSBK..", "..KBCCKSSKCCBK..", "..KBSSSSSSSSBK..", "..KBSSSSKKSSBK..", "...KBSSSSSSBK...", "....KKSSSSKK....", "...KMMMMMMMMK...", "..KMMMMMMMMMMK..", "..KMMMMMMMMMMK..", "..KBBBBMMMMMMK..", "..KBYYBMMMMMMK..", "..KBBBBMMMMMMK..", "...KMMMMMMMMK...", "....KMMMMMMK....", "....KMMKKMMK....", "...KWWK..KWWK..."],
    nurse2: ["...KKKKKKKK.....", "..KWWWRRWWWK....", "..KWRRRRRRWK....", ".KWWWWWWWWWWK.K.", ".KUUSSSSSSUUK.W.", ".KSSKKSSKKSSK.W.", ".KSSSSSSSSSSK.K.", ".KSSSSKKSSSSKKKK", "..KSSSSSSSSKKWWK", "...KKSSSSKK.KCCK", "..KWWWWWWWWKSCCK", ".KWWWWWWWWWWSKKK", ".KWWWWWWWWWWWKWK", ".KWWSSWWSSWWKWWK", ".KWWWWTTWWWWK...", "..KWWWWWWWWK....", "..KWWWKKWWWK....", "...KWWKKWWK.....", "...KWWKKWWK.....", "..KGGK..KGGK...."],
    nurse3: [".....KKKKKK.....", "....KUUUUUUK....", "...KUUUUUUUUK...", "..KUUUUUUUUUUK..", "..KUUSSSSSSSUK..", "..KUSKKSSKKSUK..", "..KUSSSSSSSSUK..", "..KUSSSSRRSSUK..", "...KUSSSSSSUK...", "....KKSSSSKK....", "...KVVVVVVVVK...", "..KVVVVFFVVLLK..", "..KWCCVFFVVYYK..", "..KWCCVFFVVSYK..", "..KWCVFFDDSSYK..", "...KVVVVDDDDK...", "....KVVVVVVK....", "....KVVKKVVK....", "....KVVKKVVK....", "...KGGK..KGGK..."],
    nurse4: ["....KKKKKKKK....", "...KNNNNNNNNK...", "...KWWWWWWWWK...", "...KNNNNNNNNK...", "..KUUSSSSSSUUK..", "..KSSKKSSKKSSK..", "..KSSSSSSSSSSK..", "..KSSSSRRSSSSK..", "...KSSSSSSSSK...", "....KKSSSSKK....", "..KYYWWWWWWWWYYK", "..KYYWWCWWCWWYYK", "..KYYWCCCCWYYK..", "..KWWWNNNNWWWK..", "..KWCCNNNNWWWK..", "..KWWCNNNNWWWK..", "...KWWWWWWWWK...", "....KWWKKWWK....", "....KWWKKWWK....", "...KGGK..KGGK..."],
    nurse5: ["...KYYYYYYYYK...", "..KYKKKKKKKKYK..", ".Y..KHHHHHHK..Y.", "...KHHSSSSHHK...", "..KHSSSSSSSSHK..", "..KSCCKSSKCCSK..", "..KSSSSSSSSSSK..", "..KSSSSSTSSSSK..", "...KSSSSSSSSK...", "....KKSSSSKK....", "KLLKWWWWWWWWKLLK", "KLLKWYYYYYYWKLLK", ".KLLKWWWWWWKLLK.", "..KLKWWYYWWKLK..", "...KWWWYYWWWK...", "...KWWWYYWWWK...", "..KWWWWYYWWWWK..", ".KWWWWWYYWWWWWK.", ".KYYYYYYYYYYYYK.", "..KGGKK..KKGGK.."],
    mon: ["..KKKK..", ".KXXXXK.", "KXKXXKXK", "KXXXXXXK", "KXKKKKXK", "KXXXXXXK", ".KXXXXK.", "..KKKK.."],
    boss: [".K..K..KK..K..K.", ".KYK.KYKYYK.KYK.", ".KYYYYYYYYYYYYK.", ".KYYRYYYYYYRYYK.", ".KKKKKKKKKKKKKK.", "....KKKKKKKK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHSSSSSSHHK..", "..KHRSRRRRSRHK..", "..KSRRSSSSRRSK..", "..KSYYSSSSYYSK..", "..KSSSSSSSSSSK..", "..KSSRRRRRRSSK..", "...KSRRRRRRSK...", "....KKSSSSKK....", "...KRRRRRRRRK...", "..KRRRTYRRRRRK..", ".KRRRRTTYRRRRRK.", ".KRRRRTTYRRRRRK.", ".KRRRRRRRRRRRRK.", "..KRRKKKKKKRRK..", "..KKKK....KKKK.."],
    cap_ribbon: ["...KKKKKKKKKK...", "..KWWWWWWWWWWK..", "..KWPPWWWWPPWK..", "..KWWPPWWPPWWK..", "...KKKKKKKKKK..."],
    cap_star: ["...KKKKKKKKKK...", "..KNNNNNNNNNNK..", "..KNNNNYYNNNNK..", "..KNNNYYYYNNNK..", "...KKKKKKKKKK..."],
    cap_crown: [".K..K..KK..K..K.", ".KYK.KYKYYK.KYK.", ".KYYYYYYYYYYYYK.", ".KYYPYYYYYYPYYK.", ".KKKKKKKKKKKKKK."],
    steth: ["...KXXK....KXXK.", "....KXXK..KXXK..", ".....KXXKKXXK...", "......KXXXXK....", ".......KXXK.....", ".......KXXK.....", "......KXXXXK....", "......KXWWXK...."],
    pet_cat: [".K......K.", ".KAK..KAK.", ".KAAAAAAK.", "KAKAAAAKAK", "KAAAAAAAAK", "KAAAKKAAAK", ".KAAAAAAK.", "..KAAAAK..", "..KAKKAK..", "..KK..KK.."],
    pet_dog: [".K......K.", ".KBB..BBK.", ".KBBBBBBK.", "KBKBBBBKBK", "KBBBBBBBBK", "KBBBKKBBBK", ".KBBWWBBK.", "..KBBBBK..", "..KBKKBK..", "..KK..KK.."],
    pet_owl: [".KK....KK.", "KBBK..KBBK", "KBWBKKBWBK", "KBBBBBBBBK", "KBBYBBYBBK", "KBBBYYBBBK", "KBBBBBBBBK", ".KBBBBBBK.", "..KBBBBK..", "..KY..YK.."],
    lamp: ["...KK...", "..KYYK..", ".KYYYYK.", "KYYLLYYK", "KYYLLYYK", "KYYLLYYK", ".KYYYYK.", "..KYYK..", "...KK..."],
    grad_cap: [".....KKKKKK.....", "...KKNNNNNNKK...", ".KKNNNNNNNNNNKK.", "KNNNNNNNNNNNNNYK", "..KKNNNNNNNNKKY.", ".....KKNNKK...Y."],
  };
  PIX.boss_r1 = PIX.boss.map(function (r) { return r.replace(/S/g, '1'); });
  PIX.boss_r2 = PIX.boss.map(function (r) { return r.replace(/S/g, '2'); });
  PIX.boss_r3 = PIX.boss.map(function (r) { return r.replace(/S/g, '3'); });
  var PIX_CACHE = {};
  function pixSvg(name, recolor) {
    var key = name + '|' + (recolor || '');
    if (PIX_CACHE[key]) return PIX_CACHE[key];
    var g = PIX[name];
    if (!g) return '';
    var h = g.length, w = g[0].length;
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" shape-rendering="crispEdges" aria-hidden="true">';
    for (var y = 0; y < h; y++) {
      var row = g[y];
      for (var x = 0; x < w; x++) {
        var ch = row.charAt(x);
        if (ch === '.' || ch === ' ') continue;
        var col = ch === 'X' ? (recolor || '#5cf28f') : PIX_PAL[ch];
        if (!col) continue;
        out += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + col + '"/>';
      }
    }
    out += '</svg>';
    PIX_CACHE[key] = out;
    return out;
  }
  function pixSvgMulti(layers) {
    var key = 'M|' + layers.map(function (l) { return l.name + '|' + (l.recolor || ''); }).join('+');
    if (PIX_CACHE[key]) return PIX_CACHE[key];
    var maxH = 0, maxW = 0, ok = [];
    layers.forEach(function (l) {
      var g = PIX[l.name];
      if (!g) return;
      ok.push({ g: g, recolor: l.recolor });
      if (g.length > maxH) maxH = g.length;
      if (g[0].length > maxW) maxW = g[0].length;
    });
    if (!ok.length) return '';
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + maxW + ' ' + maxH + '" shape-rendering="crispEdges" aria-hidden="true">';
    ok.forEach(function (layer) {
      for (var y = 0; y < layer.g.length; y++) {
        var row = layer.g[y];
        for (var x = 0; x < row.length; x++) {
          var ch = row.charAt(x);
          if (ch === '.' || ch === ' ') continue;
          var col = ch === 'X' ? (layer.recolor || '#5cf28f') : PIX_PAL[ch];
          if (!col) continue;
          out += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + col + '"/>';
        }
      }
    });
    out += '</svg>';
    PIX_CACHE[key] = out;
    return out;
  }
  var SRC_COLOR = { quiz: '#3ae8ff', case: '#5cf28f', lab: '#5bc8ff', nanda: '#b191ff', drug: '#ffa63d', prof: '#ffd93d', medterm: '#ffb3c8' };
  var SRC_ICON = { quiz: 'icon_lab', case: 'icon_heart', lab: 'icon_lab', nanda: 'icon_nanda', drug: 'icon_drug', prof: 'icon_prof' };

  /* ================= 이펙트: 오답 뿅망치 / 교수님 분노 ================= */
  function flashScreen() {
    var el = document.createElement('div');
    el.className = 'screen-flash';
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 520);
  }
  function quakeScreen() {
    if (REDUCE_MOTION) { flashScreen(); return; }
    document.body.classList.remove('quake');
    void document.body.offsetWidth;
    document.body.classList.add('quake');
    setTimeout(function () { document.body.classList.remove('quake'); }, 460);
  }
  function profHammer(msg) {
    SFX.play('hammer');
    lsSet('np_hammered', String((parseInt(lsGet('np_hammered') || '0', 10) || 0) + 1));
    quakeScreen();
    var layer = document.createElement('div');
    layer.className = 'fx-layer' + (REDUCE_MOTION ? ' is-static' : '');
    layer.innerHTML =
      '<div class="hammer-stage">' +
        '<div class="hammer-prof">' + pixSvg('prof') + '</div>' +
        '<div class="hammer-mallet">' + pixSvg('mallet') + '</div>' +
        '<div class="hammer-star">' + pixSvg('star') + '</div>' +
        '<div class="hammer-hit">퍽!</div>' +
        '<div class="hammer-say">' + esc(msg || profAffLine('wrong')) + '</div>' +
      '</div>';
    document.body.appendChild(layer);
    setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, REDUCE_MOTION ? 1000 : 1100);
    checkBadges();
  }
  function profFireEyes() {
    SFX.play('fire');
    var layer = document.createElement('div');
    layer.className = 'fire-layer' + (REDUCE_MOTION ? ' is-static' : '');
    layer.innerHTML =
      '<div class="fire-stage">' +
        '<div class="fire-prof">' +
          pixSvg('prof_angry') +
          '<div class="fire-flame a">' + pixSvg('flameA') + '</div>' +
          '<div class="fire-flame b">' + pixSvg('flameB') + '</div>' +
        '</div>' +
        '<div class="fire-shout">화악!!!</div>' +
        '<div class="fire-sub">' + esc(profAffLine('wrong')) + ' 교수님 눈에서 불이 난다!</div>' +
      '</div>';
    document.body.appendChild(layer);
    setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, REDUCE_MOTION ? 1000 : 1650);
  }

  /* ================= 뱃지 · 간호사 진화 · 교수님 호감도 ================= */
  var NURSE_TIERS = [
    { idx: 1, min: 1, spr: 'nurse1', name: '학생간호사', title: '실습 첫날', quote: '첫 실습이야냥, 잘 부탁한다냥!', desc: '민트 스크럽과 실습 가방을 챙긴 예비 간호사' },
    { idx: 2, min: 3, spr: 'nurse2', name: '신규간호사', title: '프리셉티 졸업', quote: '프리셉티 졸업했다냥! 이제 진짜 간호사다냥', desc: '흰 유니폼과 적십자 캡, 주사기를 든 첫 간호사' },
    { idx: 3, min: 5, spr: 'nurse3', name: '올드간호사', title: '병동 해결사', quote: '이 병동 문제는 내가 안다냥', desc: '청록 유니폼에 손전등과 메모지를 든 베테랑' },
    { idx: 4, min: 8, spr: 'nurse4', name: '수간호사', title: '병동의 지배자', quote: '병동은 내가 지배한다냥', desc: '남색 스트라이프 캡과 청진기, 차트를 든 병동 리더' },
    { idx: 5, min: 11, spr: 'nurse5', name: '간호의 신', title: '나이팅게일의 후예', quote: '환자가 먼저다냥', desc: '흰 가운과 후광, 날개를 펼친 최종 진화' }
  ];
  function nurseTierFor(level) {
    var t = NURSE_TIERS[0];
    for (var i = 0; i < NURSE_TIERS.length; i++) if (level >= NURSE_TIERS[i].min) t = NURSE_TIERS[i];
    return t;
  }
  function nextNurseTier(level) {
    for (var i = 0; i < NURSE_TIERS.length; i++) if (NURSE_TIERS[i].min > level) return NURSE_TIERS[i];
    return null;
  }
  function nurseTierRange(t) {
    var next = null;
    for (var i = 0; i < NURSE_TIERS.length; i++) {
      if (NURSE_TIERS[i].min > t.min) { next = NURSE_TIERS[i]; break; }
    }
    return next ? ('Lv.' + t.min + '–' + (next.min - 1)) : ('Lv.' + t.min + '+');
  }
  function showEvoToast(t) {
    var el = document.createElement('div');
    el.className = 'evo-toast' + (t.idx === 5 ? ' divine' : '');
    el.innerHTML =
      '<span class="evo-spr">' + pixSvg(t.spr) + '</span>' +
      '<span class="evo-text"><b>간호사 진화! ' + esc(t.name) + '</b><small>칭호 · ' + esc(t.title) + ' · ' + nurseTierRange(t) + '</small><em>“' + esc(t.quote) + '”</em></span>';
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2300);
  }
  function updateNurse(level) {
    var t = nurseTierFor(level);
    var next = nextNurseTier(level);
    paintHeroNurse(level);
    if ($('nurseName')) $('nurseName').textContent = t.name;
    if ($('nurseTitle')) $('nurseTitle').textContent = '칭호 · ' + t.title;
    if ($('nurseNext')) $('nurseNext').textContent = next ? ('Lv.' + next.min + '에 ' + next.name + '로 진화') : '최종 진화 완료!';
    if ($('heroBadgeCount')) {
      var bm = getBadgeMap(), cnt = 0;
      for (var k in bm) if (Object.prototype.hasOwnProperty.call(bm, k)) cnt++;
      $('heroBadgeCount').textContent = '★ ' + cnt + '/' + BADGES.length;
    }
    paintResearcherTitle();
    var ns = $('nurseSheet');
    if (ns && !ns.classList.contains('hidden')) renderNurseSheet();
    var last = parseInt(lsGet('np_nurse_tier') || '0', 10) || 0;
    if (t.idx > last) {
      lsSet('np_nurse_tier', String(t.idx));
      if (last > 0) {
        setTimeout(function () { showEvoToast(t); centerConfetti(60); SFX.play('level'); }, 350);
      }
    }
  }
  /* ================= 간호사 도트 가챠 · 도트 장착 ================= */
  var GACHA_ITEMS = [
    { id: 'steth_red', cat: 'steth', catName: '청진기', name: '빨강 청진기', col: '#ff6272', rarity: '일반', desc: '심장 소리를 듣는 빨간 청진기' },
    { id: 'steth_mint', cat: 'steth', catName: '청진기', name: '민트 청진기', col: '#5cf28f', rarity: '일반', desc: '민트빛 청진기' },
    { id: 'steth_gold', cat: 'steth', catName: '청진기', name: '금색 청진기', col: '#ffd93d', rarity: '일반', desc: '반짝이는 금색 청진기' },
    { id: 'cap_ribbon', cat: 'cap', catName: '캡', name: '리본 캡', spr: 'cap_ribbon', rarity: '일반', desc: '분홍 리본이 달린 흰 캡' },
    { id: 'cap_star', cat: 'cap', catName: '캡', name: '별 캡', spr: 'cap_star', rarity: '일반', desc: '금별이 박힌 남색 캡' },
    { id: 'cap_crown', cat: 'cap', catName: '캡', name: '왕관 캡', spr: 'cap_crown', rarity: '일반', desc: '왕관 모양 캡' },
    { id: 'pet_cat', cat: 'pet', catName: '펫', name: '고양이 펫', spr: 'pet_cat', rarity: '일반', desc: '병동을 순찰하는 고양이' },
    { id: 'pet_dog', cat: 'pet', catName: '펫', name: '강아지 펫', spr: 'pet_dog', rarity: '일반', desc: '충직한 강아지 펫' },
    { id: 'pet_owl', cat: 'pet', catName: '펫', name: '부엉이 펫', spr: 'pet_owl', rarity: '일반', desc: '밤샘 공부를 지켜보는 부엉이' },
    { id: 'bg_ward', cat: 'bg', catName: '배경', name: '병동 배경', spr: 'bg-ward', rarity: '일반', desc: '민트빛 병동 배경' },
    { id: 'bg_er', cat: 'bg', catName: '배경', name: '응급실 배경', spr: 'bg-er', rarity: '일반', desc: '붉은 응급실 배경' },
    { id: 'bg_library', cat: 'bg', catName: '배경', name: '도서관 배경', spr: 'bg-library', rarity: '일반', desc: '책이 꽂힌 도서관 배경' },
    { id: 'rare_lantern', cat: 'lamp', catName: '희귀', name: '나이팅게일 등불', spr: 'lamp', rarity: '희귀 3%', rare: true, desc: '나이팅게일의 등불 — 확률 3%' }
  ];
  var GACHA_CATS = [
    { id: 'steth', name: '청진기 색' }, { id: 'cap', name: '캡 모양' }, { id: 'pet', name: '도트 펫' },
    { id: 'bg', name: '배경' }, { id: 'lamp', name: '희귀 아이템' }
  ];
  function gachaItem(id) { for (var i = 0; i < GACHA_ITEMS.length; i++) if (GACHA_ITEMS[i].id === id) return GACHA_ITEMS[i]; return null; }
  function getCoins() { var v = parseInt(lsGet('np_coins') || '0', 10); return (isNaN(v) || v < 0) ? 0 : v; }
  function setCoins(n) { lsSet('np_coins', String(Math.max(0, Math.floor(n)))); }
  function getOwned() { var v = parseJSON(lsGet('np_gacha_owned')); return Array.isArray(v) ? v : []; }
  function getEquip() { var v = parseJSON(lsGet('np_gacha_equip')); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function equipForItem(item) {
    var e = {};
    if (!item) return e;
    if (item.cat === 'steth') e.steth = item.id;
    else if (item.cat === 'cap') e.cap = item.id;
    else if (item.cat === 'pet') e.pet = item.id;
    else if (item.cat === 'bg') e.bg = item.id;
    else if (item.cat === 'lamp') e.lamp = item.id;
    return e;
  }
  var gachaLast = null;

  function checkGoalCoin(silent) {
    var today = getToday(), goal = getGoal();
    var day = todayKST();
    if (today.keys.length >= goal && lsGet('np_goal_coin_day') !== day) {
      lsSet('np_goal_coin_day', day);
      setCoins(getCoins() + 1);
      if (!silent) showToast('오늘 목표 달성! 🪙 코인 +1', 'good');
      return true;
    }
    return false;
  }

  function nurseSpriteLayers(tier, equip) {
    var layers = [{ name: tier.spr }];
    var st = equip && equip.steth ? gachaItem(equip.steth) : null;
    if (st) layers.push({ name: 'steth', recolor: st.col });
    var cp = equip && equip.cap ? gachaItem(equip.cap) : null;
    if (cp) layers.push({ name: cp.spr });
    return layers;
  }
  function nurseStageHtml(tier, equip) {
    var eq = equip || getEquip();
    var html = '';
    if (eq.bg) { var bg = gachaItem(eq.bg); if (bg) html += '<span class="nurse-bg ' + bg.spr + '"></span>'; }
    html += '<span class="nurse-svg">' + pixSvgMulti(nurseSpriteLayers(tier, eq)) + '</span>';
    if (eq.pet) { var pet = gachaItem(eq.pet); if (pet) html += '<span class="nurse-pet">' + pixSvg(pet.spr) + '</span>'; }
    if (eq.lamp) html += '<span class="nurse-lamp">' + pixSvg('lamp') + '</span>';
    return html;
  }
  function paintHeroNurse(level) {
    var box = $('heroNurse');
    if (!box) return;
    var t = nurseTierFor(level);
    var eq = getEquip();
    var sig = String(t.idx) + '#' + [eq.steth || '', eq.cap || '', eq.pet || '', eq.bg || '', eq.lamp || ''].join('|');
    var prevTier = box.getAttribute('data-tier') || '';
    if (box.getAttribute('data-sig') === sig) return;
    box.classList.add('nurse-stage');
    box.innerHTML = nurseStageHtml(t, eq);
    box.setAttribute('data-sig', sig);
    box.setAttribute('data-tier', String(t.idx));
    box.setAttribute('data-steth', eq.steth || '');
    box.setAttribute('data-cap', eq.cap || '');
    box.setAttribute('data-pet', eq.pet || '');
    box.setAttribute('data-bg', eq.bg || '');
    box.setAttribute('data-lamp', eq.lamp || '');
    if (prevTier !== String(t.idx)) {
      box.classList.remove('evolve'); void box.offsetWidth; box.classList.add('evolve');
    }
  }

  function renderGachaBox() {
    var box = $('gachaBox');
    if (!box) return;
    var coins = getCoins(), owned = getOwned(), eq = getEquip();
    var lv = levelOf(getExp());
    var resHtml = '';
    if (gachaLast) {
      var it = gachaItem(gachaLast.id);
      if (it) {
        resHtml = '<div class="gacha-reveal' + (gachaLast.dup ? ' dup' : '') + (it.rare ? ' rare' : '') + (gachaLast.fresh ? ' pop' : '') + '" id="gachaReveal">' +
          '<span class="nurse-stage gacha-reveal-spr">' + nurseStageHtml(nurseTierFor(lv), equipForItem(it)) + '</span>' +
          '<div class="gacha-reveal-txt">' +
            '<b>' + (gachaLast.dup ? '중복! ' : 'NEW! ') + esc(it.name) + '</b>' +
            '<span>' + esc(it.catName) + ' · ' + esc(it.rarity) + '</span>' +
            '<em>' + (gachaLast.dup ? '이미 가진 아이템이라 코인 1개를 돌려받았다!' : '새 아이템 획득! 아래 도감에서 탭해 장착할 수 있다.') + '</em>' +
          '</div>' +
        '</div>';
      }
    }
    var catsHtml = GACHA_CATS.map(function (c) {
      var items = GACHA_ITEMS.filter(function (it) { return it.cat === c.id; });
      var ownCnt = items.filter(function (it) { return owned.indexOf(it.id) >= 0; }).length;
      var tiles = items.map(function (it) {
        var own = owned.indexOf(it.id) >= 0;
        var on = eq[it.cat] === it.id;
        if (!own) {
          return '<div class="gacha-item locked" data-item="' + it.id + '">' +
            '<span class="nurse-stage gacha-preview">' + nurseStageHtml(nurseTierFor(lv), equipForItem(it)) + '</span>' +
            '<span class="gacha-name">???</span><span class="gacha-state">미보유</span></div>';
        }
        return '<button class="gacha-item owned' + (on ? ' equipped' : '') + '" type="button" data-item="' + it.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="nurse-stage gacha-preview">' + nurseStageHtml(nurseTierFor(lv), equipForItem(it)) + '</span>' +
          '<span class="gacha-name">' + esc(it.name) + '</span>' +
          (it.rare ? '<span class="gacha-rare-tag">' + esc(it.rarity) + '</span>' : '') +
          '<span class="gacha-state">' + (on ? '장착 중 · 탭해서 해제' : '탭해서 장착') + '</span></button>';
      }).join('');
      return '<div class="gacha-cat"><div class="gacha-cat-title"><span>' + esc(c.name) + '</span><span>' + ownCnt + ' / ' + items.length + '</span></div>' +
        '<div class="gacha-grid">' + tiles + '</div></div>';
    }).join('');
    box.innerHTML =
      '<div class="gacha-box">' +
        '<div class="gacha-head"><span class="gacha-title">간호사 도트 가챠</span><span class="coin-pill" id="coinPill">🪙 코인 <b id="coinCount">' + coins + '</b>개</span></div>' +
        '<p class="gacha-note">오늘 목표 달성 시 +1 · 오늘의 보스 격파 시 +2 · 중복 뽑기 시 +1 환급 · 과금 없음(공부 보상 전용)</p>' +
        '<button class="primary-btn gacha-draw" id="gachaDrawBtn" type="button"' + (coins < 1 ? ' disabled' : '') + '>🪙 코인 1개로 뽑기' + (coins < 1 ? ' (코인 부족)' : '') + '</button>' +
        '<div class="gacha-result" id="gachaResult">' + resHtml + '</div>' +
        catsHtml +
        '<div class="gacha-foot"><span class="gacha-note">보유 ' + owned.length + ' / ' + GACHA_ITEMS.length + '종</span>' +
        '<button class="mini-btn" id="gachaUnequipBtn" type="button">장착 모두 해제</button></div>' +
      '</div>';
    if (gachaLast) gachaLast.fresh = false;
    $('gachaDrawBtn').addEventListener('click', drawGacha);
    $('gachaUnequipBtn').addEventListener('click', function () {
      lsSet('np_gacha_equip', '{}');
      SFX.play('select');
      gachaLast = null;
      updateHeader(false);
      showToast('장착을 모두 해제했다', 'good');
    });
    var btns = box.querySelectorAll('.gacha-item.owned');
    for (var i = 0; i < btns.length; i++) {
      (function (b) { b.addEventListener('click', function () { toggleEquip(b.getAttribute('data-item')); }); })(btns[i]);
    }
  }

  function drawGacha() {
    var coins = getCoins();
    if (coins < 1) { showToast('코인이 부족하다! 오늘 목표를 달성해 보자', 'bad'); SFX.play('wrong'); return; }
    setCoins(coins - 1);
    var pool = GACHA_ITEMS.filter(function (it) { return !it.rare; });
    var r = Math.random() * 100;
    var item = r < 3 ? gachaItem('rare_lantern') : pool[Math.floor(Math.random() * pool.length)];
    var owned = getOwned();
    var dup = owned.indexOf(item.id) >= 0;
    if (dup) { setCoins(getCoins() + 1); }
    else { owned.push(item.id); lsSet('np_gacha_owned', JSON.stringify(owned)); }
    gachaLast = { id: item.id, dup: dup, fresh: true };
    if (dup) { SFX.play('select'); showToast('중복! 코인 1개 환급', 'good'); }
    else { SFX.play('badge'); if (!item.rare) centerConfetti(36); }
    updateHeader(false);
  }

  function toggleEquip(itemId) {
    var item = gachaItem(itemId);
    if (!item) return;
    if (getOwned().indexOf(itemId) < 0) { showToast('아직 보유하지 않은 아이템이다', 'bad'); return; }
    var eq = getEquip();
    var on = eq[item.cat] === itemId;
    if (on) delete eq[item.cat]; else eq[item.cat] = itemId;
    lsSet('np_gacha_equip', JSON.stringify(eq));
    SFX.play('select');
    updateHeader(false);
    showToast(on ? (item.name + ' 해제') : (item.name + ' 장착!'), 'good');
  }

  function remainingExpToNext(level, exp) {
    var next = nextNurseTier(level);
    if (!next) return { next: null, rem: 0 };
    return { next: next, rem: Math.max(0, (next.min - 1) * EXP_PER_LEVEL - exp) };
  }
  function renderNurseSheet() {
    var list = $('nurseTierList');
    var hero = $('nurseSheetHero');
    if (!list || !hero) return;
    var exp = getExp(), lv = levelOf(exp), cur = nurseTierFor(lv), next = nextNurseTier(lv);
    var rn = remainingExpToNext(lv, exp);
    var remTxt = next ? ('다음 진화까지 ' + rn.rem + ' EXP 남음') : '최종 진화 완료!';
    var startExp = (cur.min - 1) * EXP_PER_LEVEL;
    var endExp = next ? (next.min - 1) * EXP_PER_LEVEL : startExp + 1;
    var pct = next ? Math.max(0, Math.min(100, Math.round((exp - startExp) / (endExp - startExp) * 100))) : 100;
    hero.innerHTML =
      '<div class="ns-hero-figure">' +
        '<div class="ns-hero-spr nurse-stage' + (cur.idx === 5 ? ' divine' : '') + '">' + nurseStageHtml(cur) + '</div>' +
        (hasResearcherTitle() ? '<span class="researcher-title" id="sheetResearcherTitle">간호 연구자</span>' : '') +
      '</div>' +
      '<div class="ns-hero-main">' +
        '<div class="ns-hero-kicker">현재 Lv.' + lv + ' · ' + cur.idx + '단계</div>' +
        '<div class="ns-hero-name">' + esc(cur.name) + '</div>' +
        '<div class="ns-hero-title">칭호 · ' + esc(cur.title) + '</div>' +
        '<div class="ns-hero-next">' + (next ? ('다음 진화: Lv.' + next.min + ' ' + esc(next.name) + ' · <span class="ns-rem" id="nsRemExp">' + remTxt + '</span>') : '최종 진화 완료!') + '</div>' +
        '<div class="ns-bar"><i style="width:' + pct + '%"></i></div>' +
      '</div>';
    list.innerHTML = NURSE_TIERS.map(function (t) {
      var state = t.idx === cur.idx ? 'now' : (lv >= t.min ? 'done' : 'locked');
      var stateText = state === 'now' ? '현재' : (state === 'done' ? '완료' : 'Lv.' + t.min + ' 필요');
      return '<div class="tier-card ' + state + (t.idx === 5 ? ' divine' : '') + '" data-tier="' + t.idx + '">' +
        '<div class="tier-spr nurse-stage" style="--ns:36px">' + nurseStageHtml(t) + '</div>' +
        '<div class="tier-main">' +
          '<div class="tier-head"><span class="tier-step">' + t.idx + '단계</span><b class="tier-name">' + esc(t.name) + '</b><span class="tier-req">' + nurseTierRange(t) + '</span>' +
          (state === 'now' ? '<span class="tier-here">지금 여기</span>' : '') +
          '<span class="tier-state ' + state + '">' + stateText + '</span></div>' +
          '<div class="tier-title">칭호 · ' + esc(t.title) + '</div>' +
          '<div class="tier-desc">' + esc(t.desc) + '</div>' +
          (state === 'now' ? '<div class="tier-rem" id="tierNowRem">' + (next ? ('다음 진화까지 ' + rn.rem + ' EXP 남음') : '최종 진화 완료!') + '</div>' : '') +
          '<div class="tier-quote">“' + esc(t.quote) + '”</div>' +
        '</div>' +
      '</div>';
    }).join('');
    renderGachaBox();
  }
  function openNurseSheet() {
    renderNurseSheet();
    openSheet($('nurseSheet'));
  }

  /* ================= 대학원 연구실 (사전 안내 없음) ================= */
  var hiddenStage = null;
  function hasResearcherTitle() { return lsGet('np_researcher_title') === '1'; }
  function paintResearcherTitle() {
    var wrap = $('heroNurseWrap');
    if (!wrap) return;
    var el = wrap.querySelector('#heroResearcherTitle');
    if (hasResearcherTitle()) {
      if (!el) {
        el = document.createElement('span');
        el.className = 'researcher-title';
        el.id = 'heroResearcherTitle';
        el.textContent = '간호 연구자';
        wrap.appendChild(el);
      }
    } else if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }
  function maybeHiddenStage() {
    if (hasResearcherTitle() || hiddenStage) return;
    if (Math.random() >= 0.10) return;
    setTimeout(function () {
      if (!hiddenStage && !hasResearcherTitle()) openHiddenStage();
    }, 700);
  }
  function openHiddenStage() {
    if (hiddenStage) return;
    var qs = shuffleArr(HIDDEN).slice(0, 3).map(function (item) {
      return { item: item, order: shuffleArr([0, 1, 2, 3, 4]) };
    });
    if (!qs.length) return;
    var tier = nurseTierFor(levelOf(getExp()));
    hiddenStage = { qs: qs, pos: 0, correct: 0, answered: false, chosen: null, phase: 'intro', introTimer: null };
    var layer = document.createElement('div');
    layer.className = 'hidden-stage';
    layer.id = 'hiddenStage';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', '대학원 연구실');
    layer.innerHTML =
      '<div class="hs-intro" id="hsIntro">' +
        '<div class="hs-bubble">자네... 대학원 갈 생각 없나?</div>' +
        '<div class="hs-drag-nurse" id="hsDragNurse" aria-hidden="true">' + pixSvg(tier.spr) + '</div>' +
        '<div class="hs-silhouette" aria-hidden="true">' + pixSvg('prof') + '<span class="hs-sil-eyes"></span></div>' +
      '</div>';
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    SFX.play('start');
    hiddenStage.introTimer = setTimeout(function () {
      if (hiddenStage) showHiddenLab();
    }, REDUCE_MOTION ? 900 : 3900);
  }
  function showHiddenLab() {
    if (!hiddenStage) return;
    var layer = $('hiddenStage');
    if (!layer) return;
    hiddenStage.phase = 'quiz';
    layer.innerHTML =
      '<div class="hs-lab">' +
        '<div class="hs-lab-bg" aria-hidden="true">' +
          '<div class="hs-lab-window"></div>' +
          '<div class="hs-lab-board"><span>p &lt; 0.05</span><span>N = 284</span><span>RNA → 단백질</span></div>' +
          '<div class="hs-lab-shelf"></div>' +
          '<div class="hs-lab-desk"><span class="hs-monitor"></span><span class="hs-beaker"></span><span class="hs-flask"></span></div>' +
        '</div>' +
        '<div class="hs-wrap">' +
          '<div class="hs-head">' +
            '<div class="hs-mini-prof" aria-hidden="true">' + pixSvg('prof') + '</div>' +
            '<div class="hs-head-txt">' +
              '<div class="hs-kicker">대학원 연구실 · 교수님의 특별 시험</div>' +
              '<div class="hs-title">초고난이도 3문항</div>' +
              '<div class="hs-sub">한 문항이라도 틀리면 연구실 문은 열리지 않는다.</div>' +
            '</div>' +
          '</div>' +
          '<div class="hs-body" id="hsBody"></div>' +
        '</div>' +
      '</div>';
    renderHiddenQuestion();
  }
  function renderHiddenQuestion() {
    if (!hiddenStage) return;
    var body = $('hsBody');
    if (!body) return;
    var s = hiddenStage;
    if (s.pos >= s.qs.length) { renderHiddenResult(); return; }
    var cur = s.qs[s.pos];
    var item = cur.item;
    var order = cur.order;
    var nextLabel = s.pos + 1 >= s.qs.length ? '결과 보기' : '다음 문제';
    body.innerHTML = '<div class="hs-card">' +
      buildQuestionHTML(item, order, s.answered, s.chosen, '<span class="hs-qmeta">문항 ' + (s.pos + 1) + ' / ' + s.qs.length + '</span>', null, nextLabel) +
      '</div>';
    bindQuestionEvents(body, function (i) {
      if (s.answered) return;
      s.answered = true;
      s.chosen = i;
      var ok = order[i] === item.a;
      if (ok) {
        s.correct++;
        SFX.play('correct');
        burstConfetti(window.innerWidth / 2, window.innerHeight * 0.35, 18);
      } else {
        SFX.play('wrong');
        quakeScreen();
      }
      renderHiddenQuestion();
    }, function () {
      s.pos++;
      s.answered = false;
      s.chosen = null;
      renderHiddenQuestion();
    });
    if (s.answered) {
      var exEl = body.querySelector('#qExplain');
      if (exEl && exEl.scrollIntoView) exEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
  function renderHiddenResult() {
    if (!hiddenStage) return;
    var body = $('hsBody');
    if (!body) return;
    var s = hiddenStage;
    var allOk = s.correct === s.qs.length;
    var layer = $('hiddenStage');
    if (allOk) {
      lsSet('np_researcher_title', '1');
      var lv = levelOf(getExp());
      var tier = nurseTierFor(lv);
      body.innerHTML =
        '<div class="hs-result hs-clear">' +
          '<div class="hs-clear-kicker">대학원 입학 시험 합격!</div>' +
          '<div class="hs-clear-stage">' +
            '<div class="hs-clear-nurse" aria-hidden="true">' + pixSvgMulti([{ name: tier.spr }, { name: 'grad_cap' }]) + '</div>' +
            '<span class="researcher-title big" id="hiddenResearcherTitle">간호 연구자</span>' +
          '</div>' +
          '<p class="hs-clear-line">교수님 “...제법이군. 연구실에 와서 함께 연구하지.”</p>' +
          '<p class="hs-clear-sub">칭호 <b>간호 연구자</b> 획득! 이제 홈과 간호사 시트의 간호사 옆에 금색 타이틀이 표시된다.</p>' +
          '<div class="next-row"><button class="primary-btn" id="hsExitBtn" type="button">돌아가기</button></div>' +
        '</div>';
      SFX.play('badge');
      updateHeader(false);
      [0, 220, 460, 720, 980].forEach(function (delay, idx) {
        setTimeout(function () {
          if (!hiddenStage) return;
          if (idx === 0) { centerConfetti(70); SFX.play('level'); }
          else burstConfetti(window.innerWidth * (0.16 + 0.17 * idx), window.innerHeight * (idx % 2 ? 0.28 : 0.4), 34);
        }, delay);
      });
    } else {
      body.innerHTML =
        '<div class="hs-result hs-fail">' +
          '<div class="hs-fail-stage">' +
            '<div class="hs-fail-prof" aria-hidden="true">' + pixSvg('prof_angry') +
              '<div class="hs-fail-flame a">' + pixSvg('flameA') + '</div>' +
              '<div class="hs-fail-flame b">' + pixSvg('flameB') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="hs-fail-shout">대학원은 아직 이르구나</div>' +
          '<p class="hs-fail-sub">' + s.correct + ' / ' + s.qs.length + ' 정답 · 칭호는 얻지 못했다.</p>' +
          '<div class="next-row"><button class="primary-btn" id="hsExitBtn" type="button">돌아가기</button></div>' +
        '</div>';
      SFX.play('fire');
      fxParticles = [];
      if (fxCtx) fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
    if (layer) {
      var exitBtn = layer.querySelector('#hsExitBtn');
      if (exitBtn) exitBtn.addEventListener('click', closeHiddenStage);
    }
  }
  function closeHiddenStage() {
    if (!hiddenStage) return;
    if (hiddenStage.introTimer) clearTimeout(hiddenStage.introTimer);
    hiddenStage = null;
    var layer = $('hiddenStage');
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    document.body.style.overflow = '';
    updateHeader(false);
  }
  function getAff() { var v = parseInt(lsGet('np_aff') || '0', 10); return isNaN(v) ? 0 : v; }
  function affHearts(pts) { var n = pts % 5, s = ''; for (var i = 0; i < 5; i++) s += i < n ? '♥' : '♡'; return s; }
  function profAffLevel() { return Math.floor(getAff() / 5) + 1; }
  function profAffLine(kind) {
    var lv = profAffLevel();
    if (kind === 'wrong') {
      if (lv >= 5) return '제법이구나, 다음엔 맞혀라!';
      if (lv >= 3) return '조금 나아졌군!';
      if (lv >= 2) return '또 틀렸군! 공부해!';
      return '또 틀렸잖아!';
    }
    if (kind === 'praise') {
      if (lv >= 5) return '제법이구나';
      if (lv >= 3) return '조금 나아졌군';
      if (lv >= 2) return '한 문제 더 맞혀 봐라';
      return '운이 좋았군';
    }
    return lv >= 5 ? '제법이구나, 풀어라' : '풀어!!!';
  }
  function addAff(d) {
    var before = getAff();
    var after = Math.max(0, before + d);
    lsSet('np_aff', String(after));
    var lvB = Math.floor(before / 5) + 1, lvA = Math.floor(after / 5) + 1;
    if (lvA > lvB) { showToast('교수님 호감도 Lv.' + lvA + ' 상승!', 'good'); SFX.play('heart'); }
    return after;
  }
  var BADGES = [
    { id: 'first', name: '첫 정답', desc: '첫 문제를 풀었다', col: '#5cf28f', cond: function (st) { return st.answered >= 1; } },
    { id: 'streak3', name: '3일 연속', desc: '연속학습 3일', col: '#ffa63d', cond: function (st) { return st.streak >= 3; } },
    { id: 'streak7', name: '7일 연속', desc: '연속학습 7일', col: '#ff5fa2', cond: function (st) { return st.streak >= 7; } },
    { id: 'exp500', name: 'EXP 500', desc: '누적 EXP 500 달성', col: '#3ae8ff', cond: function (st) { return st.exp >= 500; } },
    { id: 'lv5', name: 'Lv.5 달성', desc: '올드간호사 진화', col: '#b191ff', cond: function (st) { return st.level >= 5; } },
    { id: 'subject', name: '과목 마스터', desc: '한 과목 100% 완료', col: '#ffd93d', cond: function (st) { return st.mastered >= 1; } },
    { id: 'combo10', name: '콤보 10', desc: '게임에서 10콤보 달성', col: '#ff6272', cond: function (st) { return st.maxCombo >= 10; } },
    { id: 'profclear', name: '교수님 피하기 성공', desc: '10문제 라운드 생존', col: '#ffd93d', cond: function (st) { return st.profClears >= 1; } },
    { id: 'purify5', name: '오답 정화 5', desc: '오답 도감 5개 해결', col: '#5cf28f', cond: function (st) { return st.resolved >= 5; } },
    { id: 'hammer', name: '뿅망치 데뷔', desc: '오답으로 뿅망치를 맞았다', col: '#ffa63d', cond: function (st) { return st.hammered >= 1; } },
    { id: 'boss', name: '보스 격파', desc: '오늘의 보스전 보스 격파', col: '#ff5fa2', cond: function (st) { return st.bossClears >= 1; } }
  ];
  function getBadgeMap() { var v = parseJSON(lsGet('np_badges')); return (v && typeof v === 'object') ? v : {}; }
  function badgeStats() {
    var q = quizStats(), c = caseStats();
    var st = getStreak();
    var exp = getExp();
    var notes = listWrongNotes();
    var resolved = 0;
    for (var i = 0; i < notes.length; i++) if (notes[i].r) resolved++;
    var mastered = 0;
    QUIZ.forEach(function (s) { var ss = subjectStats(s); if (ss.total && ss.done === ss.total) mastered++; });
    var maxCombo = 0;
    ['prof', 'lab', 'nanda', 'drug', 'survive'].forEach(function (g) { var v = parseInt(lsGet('np_bestcombo_' + g) || '0', 10) || 0; if (v > maxCombo) maxCombo = v; });
    return {
      answered: q.done + c.done, streak: st.n || 0, exp: exp, level: levelOf(exp), mastered: mastered,
      maxCombo: maxCombo, profClears: parseInt(lsGet('np_prof_clears') || '0', 10) || 0,
      resolved: resolved, hammered: parseInt(lsGet('np_hammered') || '0', 10) || 0,
      bossClears: bossClearsCount()
    };
  }
  function checkBadges() {
    var map = getBadgeMap();
    var st = badgeStats();
    var earned = [];
    BADGES.forEach(function (b) { if (!map[b.id] && b.cond(st)) { map[b.id] = nowISO(); earned.push(b); } });
    if (!earned.length) return;
    lsSet('np_badges', JSON.stringify(map));
    earned.forEach(function (b, i) {
      setTimeout(function () { showToast('★ 뱃지 획득: ' + b.name, 'good'); SFX.play('badge'); }, 500 + i * 900);
    });
    renderBadgePanel();
    if ($('heroBadgeCount')) $('heroBadgeCount').textContent = '★ ' + Object.keys(getBadgeMap()).length + '/' + BADGES.length;
  }

  /* ================= 색인 ================= */
  var QUIZ_INDEX = [];
  QUIZ.forEach(function (subj) {
    subj.chapters.forEach(function (chap) {
      chap.qs.forEach(function (q, i) {
        var uid = 'q_' + subj.id + '_' + chap.id + '_' + i;
        QUIZ_INDEX.push({
          key: 'qdone_' + subj.id + '_' + chap.id + '_' + i,
          uid: uid, src: 'quiz',
          subjId: subj.id, subjName: subj.name,
          chapId: chap.id, chapName: chap.name,
          qi: i, item: q
        });
      });
    });
  });

  var CASES_QUEUE = {};
  var CASE_TOTAL = 0;
  CASES.forEach(function (c) {
    CASES_QUEUE[c.id] = c.qs.map(function (q, i) {
      CASE_TOTAL++;
      return {
        key: 'cdone_' + c.id + '_' + i,
        uid: 'c_' + c.id + '_' + i, src: 'case',
        subjName: c.title, chapName: '통합 사례',
        ci: i, item: q
      };
    });
  });

  /* ================= 통계 ================= */
  function quizStats() {
    var done = 0, correct = 0, wrong = 0;
    QUIZ_INDEX.forEach(function (e) {
      var v = lsGet(e.key);
      if (v === 'c') { done++; correct++; }
      else if (v === 'w') { done++; wrong++; }
    });
    return { done: done, correct: correct, wrong: wrong, total: QUIZ_INDEX.length };
  }
  function subjectStats(subj) {
    var done = 0, correct = 0, wrong = 0, total = 0;
    subj.chapters.forEach(function (chap) {
      chap.qs.forEach(function (q, i) {
        total++;
        var v = lsGet('qdone_' + subj.id + '_' + chap.id + '_' + i);
        if (v === 'c') { done++; correct++; }
        else if (v === 'w') { done++; wrong++; }
      });
    });
    return { done: done, correct: correct, wrong: wrong, total: total };
  }
  function chapterStats(subj, chap) {
    var done = 0, wrong = 0, total = chap.qs.length;
    chap.qs.forEach(function (q, i) {
      var v = lsGet('qdone_' + subj.id + '_' + chap.id + '_' + i);
      if (v === 'c') done++;
      else if (v === 'w') { done++; wrong++; }
    });
    return { done: done, wrong: wrong, total: total };
  }
  function caseStats() {
    var done = 0, correct = 0, wrong = 0, total = 0;
    CASES.forEach(function (c) {
      c.qs.forEach(function (q, i) {
        total++;
        var v = lsGet('cdone_' + c.id + '_' + i);
        if (v === 'c') { done++; correct++; }
        else if (v === 'w') { done++; wrong++; }
      });
    });
    return { done: done, correct: correct, wrong: wrong, total: total };
  }
  function caseCardStats(c) {
    var done = 0, wrong = 0;
    c.qs.forEach(function (q, i) {
      var v = lsGet('cdone_' + c.id + '_' + i);
      if (v === 'c') done++;
      else if (v === 'w') { done++; wrong++; }
    });
    return { done: done, wrong: wrong, total: c.qs.length };
  }

  /* ================= 헤더 상태: EXP · 연속학습 · 오늘 목표 ================= */
  var EXP_PER_LEVEL = 100;
  function getExp() { var v = parseInt(lsGet('np_exp') || '0', 10); return isNaN(v) ? 0 : v; }
  function levelOf(exp) { return Math.floor(exp / EXP_PER_LEVEL) + 1; }
  function getStreak() {
    var v = parseJSON(lsGet('np_streak'));
    if (!v || typeof v.n !== 'number') return { n: 0, last: '' };
    return v;
  }
  function getGoal() {
    var v = parseInt(lsGet('np_goal') || '', 10);
    return (v === 10 || v === 20 || v === 30 || v === 50) ? v : 20;
  }
  function getToday() {
    var t = todayKST();
    var v = parseJSON(lsGet('np_today'));
    if (!v || v.d !== t || !Array.isArray(v.keys)) v = { d: t, keys: [] };
    return v;
  }

  function updateHeader(streakBumped) {
    var q = quizStats();
    var c = caseStats();
    var total = q.total + c.total, done = q.done + c.done;
    var pct = total ? Math.round(done / total * 100) : 0;
    var pctEl = $('totalPct');
    if (pctEl) pctEl.innerHTML = pct + '<span>%</span>';
    var bar = $('totalBar');
    if (bar) bar.style.width = pct + '%';
    if ($('statQuiz')) $('statQuiz').textContent = q.done + ' / ' + q.total;
    if ($('statCase')) $('statCase').textContent = c.done + ' / ' + c.total;
    var att = q.correct + q.wrong + c.correct + c.wrong;
    if ($('statRate')) $('statRate').textContent = att ? Math.round((q.correct + c.correct) / att * 100) + '%' : '–';

    var exp = getExp();
    var lv = levelOf(exp);
    var inLv = exp % EXP_PER_LEVEL;
    if ($('hdrLevelBadge')) $('hdrLevelBadge').textContent = 'Lv.' + lv;
    if ($('hdrExp')) $('hdrExp').textContent = String(exp);
    if ($('hdrNext')) $('hdrNext').textContent = '다음 레벨까지 ' + (EXP_PER_LEVEL - inLv);
    if ($('hdrXpBar')) $('hdrXpBar').style.width = Math.round(inLv / EXP_PER_LEVEL * 100) + '%';

    var st = getStreak();
    if ($('hdrStreakN')) $('hdrStreakN').textContent = String(st.n);
    var sp = $('hdrStreak');
    if (sp && streakBumped) {
      sp.classList.remove('bump');
      void sp.offsetWidth;
      sp.classList.add('bump');
    }

    var today = getToday();
    var goal = getGoal();
    var n = today.keys.length;
    if ($('hdrGoal')) $('hdrGoal').textContent = n + ' / ' + goal + '문항';
    if ($('hdrGoalBar')) $('hdrGoalBar').style.width = Math.min(100, Math.round(n / goal * 100)) + '%';
    var gb = $('goalBtn');
    if (gb) gb.classList.toggle('complete', n >= goal);
    checkGoalCoin();
    updateNurse(lv);
  }

  function recordAnswer(uid, correct, baseExp, wrongExp) {
    var t = todayKST();
    var today = getToday();
    var isNewToday = false;
    if (today.keys.indexOf(uid) < 0) { today.keys.push(uid); isNewToday = true; }
    lsSet('np_today', JSON.stringify(today));
    var st = getStreak();
    var bumped = false;
    if (st.last !== t) {
      if (st.last && dateAdd(st.last, 1) === t) st.n = st.n + 1;
      else st.n = 1;
      st.last = t;
      lsSet('np_streak', JSON.stringify(st));
      bumped = true;
    }
    var before = getExp();
    var lvBefore = levelOf(before);
    var gain = correct ? baseExp : (wrongExp == null ? 2 : wrongExp);
    var after = before + gain;
    lsSet('np_exp', String(after));
    var lvAfter = levelOf(after);
    updateHeader(bumped);
    if (lvAfter > lvBefore) showLevelUp(lvAfter);
    checkBadges();
    return gain;
  }

  /* 기존 localStorage 풀이 기록(qdone_* / cdone_*) → EXP·레벨·오늘 목표·연속학습으로 1회 이관 */
  function syncLegacyProgress() {
    if (lsGet('np_sync_v2') === '1') return null;
    var expGain = 0, uids = [];
    QUIZ_INDEX.forEach(function (e) {
      var v = lsGet(e.key);
      if (v === 'c') { expGain += 10; uids.push(e.uid); }
      else if (v === 'w') { expGain += 3; uids.push(e.uid); }
    });
    CASES.forEach(function (c) {
      CASES_QUEUE[c.id].forEach(function (e) {
        var v = lsGet(e.key);
        if (v === 'c') { expGain += 12; uids.push(e.uid); }
        else if (v === 'w') { expGain += 3; uids.push(e.uid); }
      });
    });
    lsSet('np_sync_v2', '1');
    if (!uids.length) return null;
    lsSet('np_exp', String(getExp() + expGain));
    var today = getToday();
    var t = todayKST();
    var added = 0;
    uids.forEach(function (u) { if (today.keys.indexOf(u) < 0) { today.keys.push(u); added++; } });
    if (added) lsSet('np_today', JSON.stringify(today));
    var st = getStreak();
    if (st.last !== t) {
      if (st.last && dateAdd(st.last, 1) === t) st.n = st.n + 1;
      else st.n = 1;
      st.last = t;
      lsSet('np_streak', JSON.stringify(st));
    }
    return { exp: expGain, count: uids.length };
  }

  /* ================= 이펙트 ================= */
  var fxCanvas = null, fxCtx = null, fxParticles = [], fxRunning = false;
  function ensureFx() {
    if (fxCanvas) return;
    fxCanvas = $('fxCanvas');
    if (!fxCanvas) return;
    try { fxCtx = fxCanvas.getContext('2d'); } catch (e) { fxCtx = null; }
  }
  function sizeFx() {
    if (!fxCanvas || !fxCtx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    fxCanvas.width = Math.round(w * dpr);
    fxCanvas.height = Math.round(h * dpr);
    fxCanvas.style.width = w + 'px';
    fxCanvas.style.height = h + 'px';
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burstConfetti(x, y, count) {
    if (REDUCE_MOTION) return;
    ensureFx();
    if (!fxCtx) return;
    sizeFx();
    var colors = ['#ffd93d', '#3ae8ff', '#ff5fa2', '#5cf28f', '#b191ff', '#ffa63d'];
    var n = count || 36;
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = 2 + Math.random() * 7;
      fxParticles.push({
        x: x, y: y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 3.2,
        g: 0.22 + Math.random() * 0.12,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.4,
        life: 70 + Math.floor(Math.random() * 30),
        shape: 'rect'
      });
    }
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(fxStep); }
  }
  function fxStep() {
    if (!fxCtx) { fxRunning = false; return; }
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (var i = 0; i < fxParticles.length; i++) {
      var p = fxParticles[i];
      if (p.life <= 0) continue;
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.rot += p.vr; p.life--;
      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.color;
      if (p.shape === 'circle') {
        fxCtx.beginPath(); fxCtx.arc(0, 0, p.size / 2, 0, Math.PI * 2); fxCtx.fill();
      } else {
        fxCtx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      fxCtx.restore();
    }
    fxParticles = fxParticles.filter(function (p) { return p.life > 0; });
    if (fxParticles.length) requestAnimationFrame(fxStep);
    else { fxRunning = false; fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }
  function centerConfetti(count) {
    burstConfetti(window.innerWidth / 2, window.innerHeight * 0.42, count || 40);
  }
  function showToast(text, cls) {
    var el = document.createElement('div');
    el.className = 'fx-toast ' + (cls || '');
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
  }
  function comboPop(text) {
    if (REDUCE_MOTION) return;
    var el = document.createElement('div');
    el.className = 'combo-pop';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 950);
  }
  function shakeEl(el) {
    if (!el || REDUCE_MOTION) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(function () { el.classList.remove('shake'); }, 480);
  }
  function showLevelUp(level) {
    var el = document.createElement('div');
    el.className = 'levelup';
    var tier = nurseTierFor(level);
    var next = nextNurseTier(level);
    el.innerHTML =
      '<span class="lu-sprite">' + pixSvg(tier.spr) + '</span>' +
      '<span class="lu-text">LEVEL UP! Lv.' + level + '<small>' + esc(tier.name) + ' · ' + esc(tier.title) + ' · ' + (next ? ('다음 Lv.' + next.min + ' ' + esc(next.name)) : '최종 진화 완료!') + '</small></span>';
    document.body.appendChild(el);
    centerConfetti(70);
    SFX.play('level');
    var badge = $('hdrLevelBadge');
    if (badge) { badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2500);
  }

  /* ================= 오답노트 저장소 ================= */
  var SRC_LABEL = { quiz: '과목 퀴즈', case: '통합 사례', lab: '임상검사', nanda: 'NANDA', drug: '약물계산', prof: '교수님 피하기', medterm: '의학용어' };
  function wnKey(uid) { return 'wn_' + uid; }
  function getWrongNote(uid) { return parseJSON(lsGet(wnKey(uid))); }
  function listWrongNotes() {
    var out = [];
    try {
      for (var i = 0; i < LS.length; i++) {
        var k = LS.key(i);
        if (k && k.indexOf('wn_') === 0) {
          var o = parseJSON(lsGet(k));
          if (o && o.uid) out.push(o);
        }
      }
    } catch (e) {}
    out.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
    return out;
  }
  function writeWrongNote(payload, silent) {
    var uid = payload.uid;
    var ex = getWrongNote(uid);
    var entry;
    if (ex) {
      entry = ex;
      entry.n = (entry.n || 1) + 1;
      entry.r = false;
      if (payload.o) entry.o = payload.o;
      if (payload.a != null && payload.a !== undefined) entry.a = payload.a;
      if (payload.e) entry.e = payload.e;
      if (payload.pt) entry.pt = payload.pt;
      if (payload.txt != null) entry.txt = payload.txt;
      if (payload.alt) entry.alt = payload.alt;
      if (payload.any) entry.any = payload.any;
      entry.at = nowISO();
    } else {
      entry = {
        uid: uid, src: payload.src || 'quiz',
        q: payload.q, o: payload.o || null,
        a: payload.a, e: payload.e || '', pt: payload.pt || '',
        subj: payload.subj || '', chap: payload.chap || '',
        ans: payload.ans, tol: payload.tol, unit: payload.unit || '',
        txt: payload.txt != null ? payload.txt : null,
        alt: payload.alt || null, any: payload.any || null,
        at: nowISO(), n: 1, r: false
      };
    }
    lsSet(wnKey(uid), JSON.stringify(entry));
    if (!silent) showToast('📕 오답노트에 저장됨', 'bad');
    return entry;
  }
  function writeWrongForEntry(e, silent) {
    return writeWrongNote({
      uid: e.uid, src: e.src || 'quiz', q: e.item.q, o: e.item.o, a: e.item.a,
      e: e.item.e, pt: e.item.pt || '', subj: e.subjName || '', chap: e.chapName || ''
    }, silent);
  }
  function resolveWrongNote(uid, val) {
    var ex = getWrongNote(uid);
    if (!ex) return;
    ex.r = val !== false;
    lsSet(wnKey(uid), JSON.stringify(ex));
    if (ex.r) checkBadges();
  }
  function deleteWrongNote(uid) { lsDel(wnKey(uid)); }

  function migrateWrongNotes() {
    if (lsGet('np_wn_migrated') === '1') return;
    QUIZ_INDEX.forEach(function (e) {
      if (lsGet(e.key) === 'w' && !getWrongNote(e.uid)) writeWrongForEntry(e, true);
    });
    CASES.forEach(function (c) {
      CASES_QUEUE[c.id].forEach(function (e) {
        if (lsGet(e.key) === 'w' && !getWrongNote(e.uid)) writeWrongForEntry(e, true);
      });
    });
    lsSet('np_wn_migrated', '1');
  }

  /* ================= 탭 ================= */
  var TABS = ['quiz', 'cases', 'medterms', 'skills', 'pharm', 'nanda', 'labs', 'games', 'wrong'];
  var activeTab = 'quiz';
  try { activeTab = SS.getItem('np_tab') || 'quiz'; } catch (e) {}
  function switchTab(tab) {
    if (TABS.indexOf(tab) < 0) tab = 'quiz';
    if (activeTab === 'games' && tab !== 'games') stopGameForLeave();
    activeTab = tab;
    try { SS.setItem('np_tab', tab); } catch (e) {}
    var btns = document.querySelectorAll('#mainTabs .tab-btn');
    var activeBtn = null;
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === tab;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) activeBtn = btns[i];
    }
    TABS.forEach(function (t) {
      var p = $('panel-' + t);
      if (p) p.classList.toggle('hidden', t !== tab);
    });
    var tabsEl = $('mainTabs');
    if (tabsEl && activeBtn && tabsEl.scrollWidth > tabsEl.clientWidth + 1) {
      var tl = activeBtn.offsetLeft - (tabsEl.clientWidth - activeBtn.offsetWidth) / 2;
      tl = Math.max(0, Math.min(tl, tabsEl.scrollWidth - tabsEl.clientWidth));
      try { tabsEl.scrollTo({ left: tl, behavior: REDUCE_MOTION ? 'auto' : 'smooth' }); } catch (e) { tabsEl.scrollLeft = tl; }
    }
    if (tab === 'medterms') ensureMedterms();
    if (tab === 'skills') ensureSkills();
    if (tab === 'pharm') ensurePharm();
    if (tab === 'games' && !game) renderGameHome();
    if (tab === 'wrong') renderWrongHome();
  }

  /* ================= 퀴즈: 홈/챕터 ================= */
  var quizSel = { subjId: null, chapId: null };
  var quizSession = null;

  function saveQuizContext() {
    if (!quizSel.subjId) return;
    var subj = null;
    for (var i = 0; i < QUIZ.length; i++) if (QUIZ[i].id === quizSel.subjId) subj = QUIZ[i];
    if (!subj) return;
    var chap = null;
    if (quizSel.chapId) {
      for (var j = 0; j < subj.chapters.length; j++) if (subj.chapters[j].id === quizSel.chapId) chap = subj.chapters[j].name;
    }
    lsSet('req_quiz_context', JSON.stringify({
      subject: subj.name, subjectId: subj.id,
      chapter: chap, chapterId: quizSel.chapId || null,
      at: nowISO()
    }));
  }

  function renderQuizHome() {
    $('subjGrid').innerHTML = QUIZ.map(function (s) {
      var st = subjectStats(s);
      var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      return '<button class="subj-tile" type="button" data-subj="' + esc(s.id) + '">' +
        '<span class="subj-name">' + esc(s.name) + '</span>' +
        '<span class="subj-meta">' + esc(s.note) + ' · ' + s.chapters.length + '챕터 ' + st.total + '문항</span>' +
        '<span class="prog"><i style="width:' + pct + '%"></i></span>' +
        '<span class="subj-foot"><span>' + st.done + '/' + st.total + ' 완료</span><span>' + pct + '%</span></span>' +
        '</button>';
    }).join('');
  }

  function openQuizSubject(subjId) {
    quizSel = { subjId: subjId, chapId: null };
    quizSession = null;
    saveQuizContext();
    renderQuizChapters();
    $('quizHome').classList.add('hidden');
    $('quizRunner').classList.add('hidden');
    $('quizChapters').classList.remove('hidden');
    $('panel-quiz').scrollIntoView({ block: 'start' });
  }

  function renderQuizChapters() {
    var subj = null;
    for (var i = 0; i < QUIZ.length; i++) if (QUIZ[i].id === quizSel.subjId) subj = QUIZ[i];
    if (!subj) return;
    var st = subjectStats(subj);
    var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
    $('quizSubjName').textContent = subj.name + ' · ' + st.total + '문항';
    $('subjProgBar').style.width = pct + '%';
    $('subjProgText').textContent = st.done + '/' + st.total + ' · ' + pct + '%';
    var wrongRow = $('quizWrongRow');
    if (st.wrong > 0) {
      wrongRow.innerHTML = '<button class="pill-btn" id="startWrongBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-repeat"></use></svg>이 과목 오답만 다시 풀기 (' + st.wrong + '문항)</button>';
      $('startWrongBtn').addEventListener('click', function () { startQuizSession(subj, null, true); });
    } else {
      wrongRow.innerHTML = '';
    }
    $('chapterList').innerHTML = subj.chapters.map(function (chap) {
      var cs = chapterStats(subj, chap);
      var cpct = cs.total ? Math.round(cs.done / cs.total * 100) : 0;
      return '<button class="chap-row" type="button" data-chap="' + esc(chap.id) + '">' +
        '<span class="chap-main">' +
          '<span class="chap-top"><span class="chap-name">' + esc(chap.name) + '</span>' +
          '<span class="chap-num">' + cs.done + '/' + cs.total + (cs.wrong ? ' · <span class="wrong-note">오답 ' + cs.wrong + '</span>' : '') + '</span></span>' +
          '<span class="prog"><i style="width:' + cpct + '%"></i></span>' +
        '</span>' +
        '<svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-right"></use></svg>' +
        '</button>';
    }).join('');
  }

  function startQuizSession(subj, chap, onlyWrong) {
    var entries = QUIZ_INDEX.filter(function (e) {
      return e.subjId === subj.id && (!chap || e.chapId === chap.id);
    });
    if (onlyWrong) entries = entries.filter(function (e) { return lsGet(e.key) === 'w'; });
    if (!entries.length) return;
    quizSel.chapId = chap ? chap.id : null;
    saveQuizContext();
    quizSession = {
      subjId: subj.id, subjName: subj.name,
      chapId: chap ? chap.id : null,
      chapName: chap ? chap.name : subj.name + ' 오답 모음',
      queue: entries, pos: 0, answered: false, chosen: null,
      correct: 0, wrongEntries: [], onlyWrong: !!onlyWrong,
      mode: 'quiz'
    };
    $('quizHome').classList.add('hidden');
    $('quizChapters').classList.add('hidden');
    $('quizRunner').classList.remove('hidden');
    renderQuizRunnerShell();
    $('panel-quiz').scrollIntoView({ block: 'start' });
  }

  function renderQuizRunnerShell() {
    var s = quizSession;
    $('quizRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="quizExitBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>' + esc(s.subjName) + '</button>' +
        '<span class="ctx-tag">' + esc(s.chapName) + (s.onlyWrong ? ' · 오답' : '') + '</span>' +
      '</div>' +
      '<div class="prog-wrap"><div class="prog"><i id="qProgBar"></i></div><span class="prog-text" id="qProgText"></span></div>' +
      '<div id="quizQArea"></div>';
    $('quizExitBtn').addEventListener('click', function () { backToQuizChapters(s); });
    renderQuizQuestion();
  }

  function backToQuizChapters(s) {
    quizSel = { subjId: s.subjId, chapId: s.chapId || null };
    quizSession = null;
    saveQuizContext();
    renderQuizChapters();
    $('quizRunner').classList.add('hidden');
    $('quizHome').classList.add('hidden');
    $('quizChapters').classList.remove('hidden');
  }

  /* 정답 위치 편중을 막기 위해 문항 키 기반으로 보기 순서를 결정적으로 섞는다(새로 열어도 같은 순서). */
  var ORDER_CACHE = {};
  function seedHash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function orderFor(key, item) {
    if (ORDER_CACHE[key]) return ORDER_CACHE[key];
    var n = item.o.length;
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    var h = seedHash(key + '|' + String(item.q).slice(0, 24)) || 123456789;
    function rnd() {
      h ^= h << 13; h >>>= 0;
      h ^= h >>> 17;
      h ^= h << 5; h >>>= 0;
      return h / 4294967296;
    }
    for (var k = n - 1; k > 0; k--) {
      var j = Math.floor(rnd() * (k + 1));
      var t = arr[k]; arr[k] = arr[j]; arr[j] = t;
    }
    ORDER_CACHE[key] = arr;
    return arr;
  }

  function buildQuestionHTML(item, order, answered, chosenDisp, metaLeft, prevVal, nextLabel) {
    var correctDisp = order.indexOf(item.a);
    var opts = order.map(function (origIdx, d) {
      var cls = 'opt', mark = '';
      if (answered) {
        if (d === correctDisp) {
          cls += ' correct';
          mark = '<svg class="opt-mark" aria-hidden="true"><use href="#glyph-check"></use></svg>';
        } else if (d === chosenDisp) {
          cls += ' wrong';
          mark = '<svg class="opt-mark" aria-hidden="true"><use href="#glyph-x"></use></svg>';
        } else {
          cls += ' dim';
        }
      }
      return '<button class="' + cls + '" type="button" data-i="' + d + '"' + (answered ? ' disabled' : '') + '>' +
        '<span class="num">' + CIRCLED[d] + '</span><span class="opt-text">' + esc(item.o[origIdx]) + '</span>' + mark + '</button>';
    }).join('');
    var ex = '';
    if (answered) {
      var ok = chosenDisp === correctDisp;
      ex = '<div class="explain" id="qExplain">' +
          '<div class="ans' + (ok ? '' : ' bad') + '">' + (ok ? '정답' : '오답') + ' · 정답 ' + CIRCLED[correctDisp] + '</div>' +
          '<div>' + esc(item.e) + '</div>' +
          (item.pt ? '<div class="pt">핵심 · ' + esc(item.pt) + '</div>' : '') +
        '</div>' +
        '<div class="next-row"><button class="primary-btn" id="nextQBtn" type="button">' + esc(nextLabel) + '</button></div>';
    }
    return '<div class="q-meta-row"><span class="q-meta">' + metaLeft + '</span>' +
      (prevVal ? '<span class="q-prev ' + (prevVal === 'c' ? 'ok' : 'bad') + '">이전 ' + (prevVal === 'c' ? '정답' : '오답') + '</span>' : '') +
      '</div>' +
      '<p class="q-text">' + esc(item.q) + '</p>' +
      '<div class="opts" role="group" aria-label="보기">' + opts + '</div>' + ex;
  }

  function bindQuestionEvents(area, onAnswer, onNext) {
    var btns = area.querySelectorAll('.opt');
    for (var i = 0; i < btns.length; i++) {
      (function (b) {
        b.addEventListener('click', function () { onAnswer(parseInt(b.getAttribute('data-i'), 10)); });
      })(btns[i]);
    }
    var nb = area.querySelector('#nextQBtn');
    if (nb) nb.addEventListener('click', onNext);
  }

  function renderQuizQuestion() {
    var s = quizSession;
    if (!s) return;
    var area = $('quizQArea');
    if (!area) return;
    updateQuizProgress();
    if (s.pos >= s.queue.length) {
      renderQuizSummary(area);
      return;
    }
    var e = s.queue[s.pos];
    var prev = lsGet(e.key);
    var nextLabel = s.pos + 1 >= s.queue.length ? '결과 보기' : '다음 문제';
    var order = orderFor(e.key, e.item);
    area.innerHTML = buildQuestionHTML(e.item, order, s.answered, s.chosen, esc(e.chapName) + ' · ' + (s.pos + 1) + ' / ' + s.queue.length, prev, nextLabel);
    bindQuestionEvents(area, function (i) {
      if (s.answered) return;
      var ok = order[i] === e.item.a;
      s.answered = true;
      s.chosen = i;
      if (ok) s.correct++; else s.wrongEntries.push(e);
      lsSet(e.key, ok ? 'c' : 'w');
      if (ok) {
        if (getWrongNote(e.uid)) { resolveWrongNote(e.uid, true); }
        burstConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 26);
      } else {
        writeWrongForEntry(e, false);
        profHammer();
      }
      recordAnswer(e.uid, ok, 10, 3);
      renderQuizQuestion();
    }, function () {
      s.pos++;
      s.answered = false;
      s.chosen = null;
      renderQuizQuestion();
    });
    if (s.answered) {
      var exEl = $('qExplain');
      if (exEl && exEl.scrollIntoView) exEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function updateQuizProgress() {
    var s = quizSession;
    if (!s) return;
    var bar = $('qProgBar'), txt = $('qProgText');
    if (!bar || !txt) return;
    var shown = Math.min(s.pos + (s.answered ? 1 : 0), s.queue.length);
    bar.style.width = (s.queue.length ? Math.round(shown / s.queue.length * 100) : 0) + '%';
    txt.textContent = Math.min(s.pos + 1, s.queue.length) + ' / ' + s.queue.length;
  }

  function renderQuizSummary(area) {
    var s = quizSession;
    var n = s.queue.length, c = s.correct;
    var pct = n ? Math.round(c / n * 100) : 0;
    area.innerHTML =
      '<div class="score-box">' +
        '<div class="score-label">' + esc(s.chapName) + (s.onlyWrong ? ' · 오답 풀이' : '') + '</div>' +
        '<div class="score-num">' + c + ' / ' + n + ' 정답</div>' +
        '<div class="score-sub">정답률 ' + pct + '%' + (s.wrongEntries.length ? ' · 틀린 문항 ' + s.wrongEntries.length + '개' : ' · 모두 정답') + '</div>' +
      '</div>' +
      '<div class="next-row">' +
        (s.wrongEntries.length ? '<button class="pill-btn" id="retryWrongBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-repeat"></use></svg>틀린 문제 다시 풀기</button>' : '') +
        '<button class="primary-btn" id="summaryBackBtn" type="button">챕터 목록으로</button>' +
      '</div>';
    var rb = $('retryWrongBtn');
    if (rb) rb.addEventListener('click', function () {
      quizSession = {
        subjId: s.subjId, subjName: s.subjName, chapId: s.chapId, chapName: s.chapName,
        queue: s.wrongEntries.slice(), pos: 0, answered: false, chosen: null,
        correct: 0, wrongEntries: [], onlyWrong: true, mode: 'quiz'
      };
      renderQuizRunnerShell();
    });
    $('summaryBackBtn').addEventListener('click', function () { backToQuizChapters(s); });
    updateQuizProgress();
    if (n > 0 && c === n) maybeHiddenStage();
  }

  /* ================= 통합 사례 ================= */
  var caseSession = null;

  function renderCaseHome() {
    $('caseList').innerHTML = CASES.map(function (c, idx) {
      var st = caseCardStats(c);
      var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      var complete = st.done === st.total && st.total > 0;
      return '<button class="case-card" type="button" data-case="' + esc(c.id) + '">' +
        '<span class="case-title">' + (idx + 1) + '. ' + esc(c.title) + '</span>' +
        '<span class="case-tag">' + esc(c.tag) + '</span>' +
        '<span class="case-meta"><span>사례 ' + c.sc.length + '항목 · ' + c.qs.length + '문항</span>' +
        '<span class="' + (complete ? 'case-done' : '') + '">' + (complete ? '완료 · ' : '') + st.done + '/' + st.total + (st.wrong ? ' · 오답 ' + st.wrong : '') + '</span></span>' +
        '<span class="prog"><i style="width:' + pct + '%"></i></span>' +
        '</button>';
    }).join('');
  }

  function openCase(caseId) {
    var c = null;
    for (var i = 0; i < CASES.length; i++) if (CASES[i].id === caseId) c = CASES[i];
    if (!c) return;
    lsSet('req_case_context', JSON.stringify({ case: c.title, caseId: c.id, at: nowISO() }));
    caseSession = {
      caseId: c.id, queue: CASES_QUEUE[c.id].slice(),
      pos: 0, answered: false, chosen: null, correct: 0, wrongEntries: [], mode: 'case'
    };
    $('caseHome').classList.add('hidden');
    $('caseRunner').classList.remove('hidden');
    renderCaseRunnerShell();
    $('panel-cases').scrollIntoView({ block: 'start' });
  }

  function renderCaseRunnerShell() {
    var s = caseSession;
    var c = null;
    for (var i = 0; i < CASES.length; i++) if (CASES[i].id === s.caseId) c = CASES[i];
    if (!c) return;
    var scHtml = c.sc.map(function (row) {
      return '<div class="sc-row"><span class="sc-k">' + esc(row[0]) + '</span><span class="sc-v">' + esc(row[1]) + '</span></div>';
    }).join('');
    $('caseRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="caseExitBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>사례 목록</button>' +
        '<span class="ctx-tag">통합 사례 · ' + esc(c.tag) + '</span>' +
      '</div>' +
      '<h3 class="card-title">' + esc(c.title) + '</h3>' +
      '<div class="sc">' + scHtml + '</div>' +
      '<div class="prog-wrap"><div class="prog"><i id="cProgBar"></i></div><span class="prog-text" id="cProgText"></span></div>' +
      '<div id="caseQArea"></div>';
    $('caseExitBtn').addEventListener('click', exitCaseRunner);
    renderCaseQuestion();
  }

  function exitCaseRunner() {
    caseSession = null;
    $('caseRunner').classList.add('hidden');
    $('caseHome').classList.remove('hidden');
    renderCaseHome();
  }

  function updateCaseProgress() {
    var s = caseSession;
    if (!s) return;
    var bar = $('cProgBar'), txt = $('cProgText');
    if (!bar || !txt) return;
    var shown = Math.min(s.pos + (s.answered ? 1 : 0), s.queue.length);
    bar.style.width = (s.queue.length ? Math.round(shown / s.queue.length * 100) : 0) + '%';
    txt.textContent = '사례 문제 ' + Math.min(s.pos + 1, s.queue.length) + ' / ' + s.queue.length;
  }

  function renderCaseQuestion() {
    var s = caseSession;
    if (!s) return;
    var area = $('caseQArea');
    if (!area) return;
    updateCaseProgress();
    if (s.pos >= s.queue.length) {
      renderCaseSummary(area);
      return;
    }
    var e = s.queue[s.pos];
    var prev = lsGet(e.key);
    var nextLabel = s.pos + 1 >= s.queue.length ? '결과 보기' : '다음 문제';
    var order = orderFor(e.key, e.item);
    area.innerHTML = buildQuestionHTML(e.item, order, s.answered, s.chosen, '사례 문제 ' + (s.pos + 1) + ' / ' + s.queue.length, prev, nextLabel);
    bindQuestionEvents(area, function (i) {
      if (s.answered) return;
      var ok = order[i] === e.item.a;
      s.answered = true;
      s.chosen = i;
      if (ok) s.correct++; else s.wrongEntries.push(e);
      lsSet(e.key, ok ? 'c' : 'w');
      if (ok) {
        if (getWrongNote(e.uid)) resolveWrongNote(e.uid, true);
        burstConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 26);
      } else {
        writeWrongForEntry(e, false);
        profHammer();
      }
      recordAnswer(e.uid, ok, 12, 3);
      renderCaseQuestion();
    }, function () {
      s.pos++;
      s.answered = false;
      s.chosen = null;
      renderCaseQuestion();
    });
    if (s.answered) {
      var exEl = $('qExplain');
      if (exEl && exEl.scrollIntoView) exEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function renderCaseSummary(area) {
    var s = caseSession;
    var c = null;
    for (var i = 0; i < CASES.length; i++) if (CASES[i].id === s.caseId) c = CASES[i];
    var n = s.queue.length, cor = s.correct;
    area.innerHTML =
      '<div class="score-box">' +
        '<div class="score-label">' + esc(c ? c.title : '통합 사례') + '</div>' +
        '<div class="score-num">' + cor + ' / ' + n + ' 정답</div>' +
        '<div class="score-sub">정답률 ' + (n ? Math.round(cor / n * 100) : 0) + '%' + (s.wrongEntries.length ? ' · 틀린 문항 ' + s.wrongEntries.length + '개' : ' · 모두 정답') + '</div>' +
      '</div>' +
      '<div class="next-row">' +
        (s.wrongEntries.length ? '<button class="pill-btn" id="retryCaseWrong" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-repeat"></use></svg>틀린 문제 다시 풀기</button>' : '') +
        '<button class="primary-btn" id="caseSummaryBack" type="button">사례 목록으로</button>' +
      '</div>';
    var rb = $('retryCaseWrong');
    if (rb) rb.addEventListener('click', function () {
      caseSession = {
        caseId: s.caseId, queue: s.wrongEntries.slice(),
        pos: 0, answered: false, chosen: null, correct: 0, wrongEntries: [], mode: 'case'
      };
      $('caseRunner').innerHTML = '';
      renderCaseRunnerShell();
    });
    $('caseSummaryBack').addEventListener('click', exitCaseRunner);
    updateCaseProgress();
    if (n > 0 && cor === n) maybeHiddenStage();
  }

  /* ================= NANDA ================= */
  var DX = [];
  var DX_BY_CODE = {};
  NANDA.forEach(function (dom) {
    dom.classes.forEach(function (cl) {
      cl.dx.forEach(function (x) {
        var rec = {
          code: x[0], en: x[1], ko: x[2], def: x[3], rf: x[4], dc: x[5],
          d: dom.d, dKo: dom.ko, dEn: dom.en,
          c: cl.c, cKo: cl.ko, cEn: cl.en
        };
        DX.push(rec);
        DX_BY_CODE[rec.code] = rec;
      });
    });
  });
  var TYPE_LABEL = { problem: '문제중심', risk: '위험', readiness: '건강증진(준비)', syndrome: '증후군' };
  function dxType(en) {
    if (/^Risk for/i.test(en)) return 'risk';
    if (/^Readiness for/i.test(en)) return 'readiness';
    if (/syndrome/i.test(en)) return 'syndrome';
    return 'problem';
  }

  var nandaDomain = 'all', nandaClass = 'all', nandaQuery = '';

  function renderNandaDomainChips() {
    var html = '<button class="chip' + (nandaDomain === 'all' ? ' active' : '') + '" type="button" data-dom="all">전체 ' + DX.length + '</button>';
    NANDA.forEach(function (dom) {
      var cnt = 0;
      dom.classes.forEach(function (c) { cnt += c.dx.length; });
      html += '<button class="chip' + (nandaDomain === String(dom.d) ? ' active' : '') + '" type="button" data-dom="' + dom.d + '">' + dom.d + ' ' + esc(dom.ko) + ' ' + cnt + '</button>';
    });
    $('nandaDomainChips').innerHTML = html;
  }

  function renderNandaClassChips() {
    var box = $('nandaClassChips');
    if (nandaDomain === 'all') {
      box.innerHTML = '';
      box.classList.add('hidden');
      return;
    }
    var dom = null;
    for (var i = 0; i < NANDA.length; i++) if (NANDA[i].d === parseInt(nandaDomain, 10)) dom = NANDA[i];
    if (!dom) { box.innerHTML = ''; return; }
    box.classList.remove('hidden');
    var allCnt = 0;
    dom.classes.forEach(function (c) { allCnt += c.dx.length; });
    var html = '<button class="chip' + (nandaClass === 'all' ? ' active' : '') + '" type="button" data-cls="all">전체 과 ' + allCnt + '</button>';
    dom.classes.forEach(function (cl) {
      var empty = cl.dx.length === 0;
      html += '<button class="chip' + (nandaClass === String(cl.c) ? ' active' : '') + '" type="button" data-cls="' + cl.c + '"' + (empty ? ' disabled' : '') + '>' +
        '과 ' + cl.c + ' ' + esc(cl.ko) + (empty ? ' (진단 없음)' : ' ' + cl.dx.length) + '</button>';
    });
    box.innerHTML = html;
  }

  function filteredDxList() {
    var q = nandaQuery.trim().toLowerCase();
    return DX.filter(function (x) {
      if (!q) {
        if (nandaDomain !== 'all' && x.d !== parseInt(nandaDomain, 10)) return false;
        if (nandaClass !== 'all' && x.c !== parseInt(nandaClass, 10)) return false;
        return true;
      }
      var hay = (x.ko + ' ' + x.en + ' ' + x.code + ' ' + x.def + ' ' + x.dKo + ' ' + x.cKo + ' ' + x.dEn + ' ' + x.cEn).toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }

  function renderNandaList() {
    var list = filteredDxList();
    var ctx;
    if (nandaQuery.trim()) {
      ctx = ' · 전체 영역 검색';
    } else if (nandaDomain !== 'all') {
      var dom = null;
      for (var i = 0; i < NANDA.length; i++) if (NANDA[i].d === parseInt(nandaDomain, 10)) dom = NANDA[i];
      ctx = ' · 영역 ' + dom.d + ' ' + dom.ko;
      if (nandaClass !== 'all') {
        for (var j = 0; j < dom.classes.length; j++) if (dom.classes[j].c === parseInt(nandaClass, 10)) ctx += ' · 과 ' + dom.classes[j].c + ' ' + dom.classes[j].ko;
      }
    } else {
      ctx = ' · 전체 영역';
    }
    $('nandaCount').textContent = list.length + '개 진단' + ctx;
    if (!list.length) {
      $('nandaList').innerHTML = '<div class="empty">조건에 맞는 간호진단이 없습니다.</div>';
      return;
    }
    $('nandaList').innerHTML = list.map(function (x) {
      return '<button class="dx-row" type="button" data-code="' + esc(x.code) + '">' +
        '<span class="dx-top"><span class="dx-ko">' + esc(x.ko) + '</span><span class="dx-code">' + esc(x.code) + '</span></span>' +
        '<span class="dx-en">' + esc(x.en) + '</span>' +
        '</button>';
    }).join('');
  }

  function openDx(code) {
    var x = DX_BY_CODE[code];
    if (!x) return;
    var type = dxType(x.en);
    var rfLabel = type === 'risk' ? '위험요인' : type === 'readiness' ? '관련요인·강점' : '관련요인';
    var dcLabel = type === 'readiness' ? '특성(개선 의지 표현)' : type === 'syndrome' ? '특성' : '특성(정의적 특성)';
    $('dxCrumb').textContent = 'NANDA-I 2024–2026(13판) · 영역 ' + x.d + ' ' + x.dKo + ' · 과 ' + x.c + ' ' + x.cKo;
    var body = $('dxBody');
    body.innerHTML =
      '<div class="dx-badges">' +
        '<span class="tag">영역 ' + x.d + ' ' + esc(x.dKo) + '</span>' +
        '<span class="tag">과 ' + x.c + ' ' + esc(x.cKo) + '</span>' +
        '<span class="tag type">' + TYPE_LABEL[type] + '</span>' +
        '<span class="tag">' + esc(x.code) + '</span>' +
      '</div>' +
      '<h2 class="dx-title" id="dxSheetTitle">' + esc(x.ko) + '</h2>' +
      '<p class="dx-en-title">' + esc(x.en) + '</p>' +
      '<div class="dx-section"><div class="dx-label">정의(Definition)</div><p class="dx-text">' + esc(x.def) + '</p></div>' +
      '<div class="dx-section"><div class="dx-label">' + rfLabel + '</div><ul class="dx-ul">' + x.rf.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>' +
      (x.dc.length ? '<div class="dx-section"><div class="dx-label">' + dcLabel + '</div><ul class="dx-ul">' + x.dc.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="dx-section"><div class="dx-label">참고</div><p class="dx-note">NANDA-I 13판 분류 기준의 학습용 요약이다. 실습·과제에서는 기관 지침과 원문(『간호진단 정의와 분류 2024–2026』)을 확인한다.</p></div>';
    openSheet($('dxSheet'));
    body.scrollTop = 0;
  }

  /* ================= 임상검사 ================= */
  var LAB_INDEX = [];
  LABS.forEach(function (cat) {
    cat.items.forEach(function (it) {
      LAB_INDEX.push({
        idx: LAB_INDEX.length,
        n: it.n, en: it.en, ref: it.ref, unit: it.unit, hi: it.hi, lo: it.lo, tip: it.tip, crit: it.crit,
        catId: cat.id, catName: cat.name, catFull: cat.full
      });
    });
  });
  function labRefText(it) { return it.ref + (it.unit ? ' ' + it.unit : ''); }
  var labCat = 'all', labQuery = '';

  function renderLabCats() {
    var html = '<button class="chip' + (labCat === 'all' ? ' active' : '') + '" type="button" data-cat="all">전체 ' + LAB_INDEX.length + '</button>';
    LABS.forEach(function (c) {
      html += '<button class="chip' + (labCat === c.id ? ' active' : '') + '" type="button" data-cat="' + esc(c.id) + '">' + esc(c.name) + ' ' + c.items.length + '</button>';
    });
    $('labCats').innerHTML = html;
  }

  function renderLabList() {
    var q = labQuery.trim().toLowerCase();
    var list = LAB_INDEX.filter(function (it) {
      if (!q) {
        if (labCat !== 'all' && it.catId !== labCat) return false;
        return true;
      }
      var hay = (it.n + ' ' + (it.en || '') + ' ' + it.ref + ' ' + it.hi + ' ' + it.lo + ' ' + (it.tip || '') + ' ' + it.catName + ' ' + it.catFull).toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    var ctx;
    if (q) ctx = ' · 전체 카테고리 검색';
    else if (labCat === 'all') ctx = ' · 전체';
    else {
      var cat = null;
      for (var i = 0; i < LABS.length; i++) if (LABS[i].id === labCat) cat = LABS[i];
      ctx = ' · ' + (cat ? cat.full : '');
    }
    $('labCount').textContent = list.length + '개 항목' + ctx;
    if (!list.length) {
      $('labList').innerHTML = '<div class="empty">조건에 맞는 검사 항목이 없습니다.</div>';
      return;
    }
    $('labList').innerHTML = list.map(function (it) {
      return '<div class="lab-item">' +
        '<div class="lab-head">' +
          '<div class="lab-name">' + esc(it.n) + (it.en ? '<span class="lab-en">' + esc(it.en) + '</span>' : '') + '</div>' +
          '<div class="lab-ref-row"><span class="lab-ref-label">참고치</span><span class="lab-ref">' + esc(it.ref) + '</span>' +
            (it.unit ? '<span class="lab-unit">' + esc(it.unit) + '</span>' : '') +
            (it.crit ? '<span class="crit-tag">Critical: ' + esc(it.crit) + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="lab-sig">' +
          '<div class="lab-sig-row"><span class="sig-arrow sig-hi" aria-hidden="true">▲</span><span><b class="sig-hi">상승 시</b> ' + esc(it.hi) + '</span></div>' +
          '<div class="lab-sig-row"><span class="sig-arrow sig-lo" aria-hidden="true">▼</span><span><b class="sig-lo">저하 시</b> ' + esc(it.lo) + '</span></div>' +
        '</div>' +
        (it.tip ? '<div class="lab-note">' + esc(it.tip) + '</div>' : '') +
        '</div>';
    }).join('');
  }

  /* ================= 의학용어 사전 ================= */
  var MT = MEDTERMS.map(function (t) {
    var sys = Array.isArray(t.sys) ? t.sys : [t.sys];
    return {
      id: t.id, ko: t.ko || '', en: t.en || '', sys: sys, cat: t.cat || '',
      def: t.def || '', kw: t.kw || '',
      hay: (t.ko + ' ' + (t.en || '') + ' ' + sys.join(' ') + ' ' + (t.cat || '') + ' ' + (t.def || '') + ' ' + (t.kw || '')).toLowerCase()
    };
  });
  var MT_BY_ID = {};
  var MT_SYS = [];
  var MT_CAT = [];
  var MT_FAV_PREFIX = 'np_mt_fav_';
  MT.forEach(function (t) {
    MT_BY_ID[t.id] = t;
    t.sys.forEach(function (s) { if (MT_SYS.indexOf(s) < 0) MT_SYS.push(s); });
    if (MT_CAT.indexOf(t.cat) < 0) MT_CAT.push(t.cat);
  });
  var mtMode = 'dict', mtSys = 'all', mtCat = 'all', mtFavOnly = false, mtQuery = '';
  var mtReady = false;
  var mtQuiz = null, mtQuizScope = 'all', mtQuizDir = 'mix', mtQuizSeq = 0;
  var MT_QUIZ_LEN = 5;

  function mtFavKey(id) { return MT_FAV_PREFIX + id; }
  function mtIsFav(id) { return lsGet(mtFavKey(id)) === '1'; }
  function mtFavCount() {
    var n = 0;
    for (var i = 0; i < MT.length; i++) if (mtIsFav(MT[i].id)) n++;
    return n;
  }

  function renderMtSysChips() {
    var box = $('mtSysChips');
    if (!box) return;
    var html = '<button class="chip' + (mtSys === 'all' ? ' active' : '') + '" type="button" data-sys="all">전체 ' + MT.length + '</button>';
    MT_SYS.forEach(function (s) {
      var c = 0;
      for (var i = 0; i < MT.length; i++) if (MT[i].sys.indexOf(s) >= 0) c++;
      html += '<button class="chip' + (mtSys === s ? ' active' : '') + '" type="button" data-sys="' + esc(s) + '">' + esc(s) + ' ' + c + '</button>';
    });
    box.innerHTML = html;
  }

  function renderMtCatChips() {
    var box = $('mtCatChips');
    if (!box) return;
    var html = '<button class="chip' + (mtCat === 'all' ? ' active' : '') + '" type="button" data-cat="all">전체 ' + MT.length + '</button>';
    MT_CAT.forEach(function (c) {
      var n = 0;
      for (var i = 0; i < MT.length; i++) if (MT[i].cat === c) n++;
      html += '<button class="chip' + (mtCat === c ? ' active' : '') + '" type="button" data-cat="' + esc(c) + '">' + esc(c) + ' ' + n + '</button>';
    });
    box.innerHTML = html;
  }

  function renderMtFavChip() {
    var b = $('mtFavChip');
    if (!b) return;
    b.textContent = '★ 즐겨찾기 ' + mtFavCount();
    b.classList.toggle('active', mtFavOnly);
    b.setAttribute('aria-pressed', mtFavOnly ? 'true' : 'false');
  }

  function mtFilteredList() {
    var q = mtQuery.trim().toLowerCase();
    return MT.filter(function (t) {
      if (q) return t.hay.indexOf(q) >= 0;
      if (mtSys !== 'all' && t.sys.indexOf(mtSys) < 0) return false;
      if (mtCat !== 'all' && t.cat !== mtCat) return false;
      if (mtFavOnly && !mtIsFav(t.id)) return false;
      return true;
    });
  }

  function renderMtList() {
    var list = mtFilteredList();
    var q = mtQuery.trim();
    var ctx;
    if (q) ctx = ' · 전체 검색';
    else if (mtFavOnly) ctx = ' · ★ 즐겨찾기';
    else if (mtSys === 'all' && mtCat === 'all') ctx = ' · 전체';
    else ctx = (mtSys !== 'all' ? ' · ' + mtSys : '') + (mtCat !== 'all' ? ' · ' + mtCat : '');
    if ($('mtCount')) $('mtCount').textContent = list.length + '개 용어' + ctx;
    var box = $('mtList');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="empty">조건에 맞는 용어가 없다. ' + (mtFavOnly ? '용어 옆 ★를 눌러 즐겨찾기에 추가하면 여기에 모인다.' : '검색어나 필터를 바꿔 보자.') + '</div>';
      return;
    }
    box.innerHTML = list.map(function (t) {
      var fav = mtIsFav(t.id);
      return '<div class="mt-card" data-id="' + esc(t.id) + '">' +
        '<div class="mt-top">' +
          '<div class="mt-main"><div class="mt-ko">' + esc(t.ko) + '</div><div class="mt-en">' + esc(t.en) + '</div></div>' +
          '<button class="mt-star' + (fav ? ' on' : '') + '" type="button" data-act="fav" aria-label="' + esc(t.ko) + ' 즐겨찾기" aria-pressed="' + (fav ? 'true' : 'false') + '">★</button>' +
        '</div>' +
        '<div class="mt-tags">' + t.sys.map(function (s) { return '<span class="mt-tag sys">' + esc(s) + '</span>'; }).join('') +
          '<span class="mt-tag cat">' + esc(t.cat) + '</span></div>' +
        '<p class="mt-def">' + esc(t.def) + '</p>' +
        '</div>';
    }).join('');
  }

  function renderMtMode() {
    var chips = document.querySelectorAll('#mtModeChips .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('active', chips[i].getAttribute('data-mt-mode') === mtMode);
    var d = $('mtDict'), q = $('mtQuiz');
    if (d) d.classList.toggle('hidden', mtMode !== 'dict');
    if (q) q.classList.toggle('hidden', mtMode !== 'quiz');
    if (mtMode === 'quiz') renderMtQuiz();
    if (mtMode === 'dict') { renderMtFavChip(); renderMtList(); }
  }

  function ensureMedterms() {
    if (mtReady) return;
    mtReady = true;
    renderMtSysChips();
    renderMtCatChips();
    renderMtFavChip();
    renderMtList();
    renderMtMode();
    if ($('mtSub')) $('mtSub').textContent = '계통 ' + MT_SYS.length + ' · 분류 ' + MT_CAT.length + ' · ' + MT.length + '개 용어 · 실시간 검색 · 즐겨찾기 · 용어 퀴즈(EXP)';
  }

  /* ---- 용어 퀴즈 ---- */
  function mtOptionText(t, dir) {
    if (dir === 'def2en') return t.en;
    if (dir === 'term2def') return t.def;
    return t.ko;
  }
  function mtPickOptions(term, dir) {
    var correct = mtOptionText(term, dir);
    var cands = MT.filter(function (t) { return t.id !== term.id; });
    var same = cands.filter(function (t) { return t.cat === term.cat && t.sys.some(function (s) { return term.sys.indexOf(s) >= 0; }); });
    var out = [], used = {};
    used[correct] = true;
    function tryAdd(arr) {
      var sh = shuffleArr(arr);
      for (var i = 0; i < sh.length && out.length < 3; i++) {
        var txt = mtOptionText(sh[i], dir);
        if (!txt || used[txt]) continue;
        used[txt] = true;
        out.push(txt);
      }
    }
    tryAdd(same);
    tryAdd(cands);
    return out;
  }
  function buildMtQuestion(term, dir) {
    var opts = mtPickOptions(term, dir);
    if (opts.length < 3) return null;
    var correct = mtOptionText(term, dir);
    var o = shuffleArr(opts.concat([correct]));
    var a = o.indexOf(correct);
    var q, e;
    if (dir === 'def2en') {
      q = '다음 설명에 해당하는 영문 용어는? — ' + term.def;
      e = term.ko + ' — ' + term.en + ' · ' + term.def;
    } else if (dir === 'term2def') {
      q = '「' + term.ko + (term.en ? ' (' + term.en + ')' : '') + '」의 뜻으로 옳은 것은?';
      e = term.ko + ': ' + term.def;
    } else {
      q = '다음 설명에 해당하는 용어는? — ' + term.def;
      e = term.ko + ' (' + term.en + ') — ' + term.def;
    }
    return {
      uid: 'mt_' + term.id, termId: term.id, dir: dir,
      q: q, o: o, a: a, e: e,
      pt: term.ko + (term.en ? ' (' + term.en + ')' : '') + ' · ' + term.sys.join('/') + ' · ' + term.cat,
      subj: '의학용어 · ' + term.sys.join('/') + ' · ' + term.cat
    };
  }
  function mtBuildRound(n) {
    var pool = MT.filter(function (t) { return mtQuizScope === 'fav' ? mtIsFav(t.id) : true; });
    if (pool.length < 4) return null;
    var picks = shuffleArr(pool);
    var qs = [];
    var i = 0;
    while (qs.length < MT_QUIZ_LEN && i < picks.length) {
      var dir = mtQuizDir === 'mix' ? ['def2ko', 'def2en', 'term2def'][(n + qs.length) % 3] : mtQuizDir;
      var item = buildMtQuestion(picks[i], dir);
      if (item) qs.push(item);
      i++;
    }
    return qs.length ? qs : null;
  }
  function startMtQuiz() {
    mtQuizSeq++;
    var qs = mtBuildRound(mtQuizSeq);
    if (!qs) {
      showToast(mtQuizScope === 'fav' ? '즐겨찾기 용어가 4개 이상 있어야 퀴즈를 낼 수 있다' : '출제할 용어가 부족하다', 'bad');
      return;
    }
    mtQuiz = { qs: qs, pos: 0, answered: false, chosen: null, correct: 0, expGain: 0, order: null, seq: mtQuizSeq };
    renderMtQuiz();
    var panel = $('panel-medterms');
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: 'start' });
  }
  function renderMtQuiz() {
    var area = $('mtQuiz');
    if (!area) return;
    if (!mtQuiz) { renderMtQuizSetup(area); return; }
    var s = mtQuiz;
    if (s.pos >= s.qs.length) { renderMtQuizSummary(area); return; }
    var it = s.qs[s.pos];
    var pct = Math.round(s.pos / s.qs.length * 100);
    area.innerHTML =
      '<div class="nav-row" style="margin-bottom:10px">' +
        '<button class="pill-btn" id="mtQuizExit" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>퀴즈 나가기</button>' +
        '<span class="ctx-tag">' + (s.pos + 1) + ' / ' + s.qs.length + ' · 정답 ' + s.correct + '</span>' +
      '</div>' +
      '<div class="prog-wrap"><div class="prog"><i style="width:' + pct + '%"></i></div><span class="prog-text">' + pct + '%</span></div>' +
      '<div id="mtQArea" style="margin-top:12px"></div>';
    $('mtQuizExit').addEventListener('click', function () { mtQuiz = null; renderMtQuiz(); });
    s.order = orderFor('mtq|' + it.uid + '|' + s.pos + '|' + s.seq, it);
    var nextLabel = s.pos + 1 >= s.qs.length ? '결과 보기' : '다음 문제';
    var qArea = $('mtQArea');
    qArea.innerHTML = buildQuestionHTML(it, s.order, s.answered, s.chosen, '용어 퀴즈 · ' + esc(it.subj), null, nextLabel);
    bindQuestionEvents(qArea, function (i) {
      if (s.answered) return;
      var ok = s.order[i] === it.a;
      s.answered = true;
      s.chosen = i;
      if (ok) {
        s.correct++;
        if (getWrongNote(it.uid)) resolveWrongNote(it.uid, true);
        burstConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 26);
        SFX.play('correct');
      } else {
        writeWrongNote({ uid: it.uid, src: 'medterm', q: it.q, o: it.o, a: it.a, e: it.e, pt: it.pt, subj: it.subj, chap: '용어 퀴즈' }, false);
        if (it.termId && !mtIsFav(it.termId)) {
          lsSet(mtFavKey(it.termId), '1');
          s.favAdded = (s.favAdded || 0) + 1;
          renderMtFavChip();
        }
        profHammer();
        SFX.play('wrong');
      }
      s.expGain += recordAnswer(it.uid, ok, 8, 2);
      renderMtQuiz();
    }, function () {
      s.pos++;
      s.answered = false;
      s.chosen = null;
      renderMtQuiz();
    });
    if (s.answered) {
      var exEl = $('qExplain');
      if (exEl && exEl.scrollIntoView) exEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
  function renderMtQuizSetup(area) {
    var favN = mtFavCount();
    area.innerHTML =
      '<div class="mt-quiz-box">' +
        '<div class="mt-quiz-label">1. 출제 범위</div>' +
        '<div class="chips" id="mtQuizScopeChips">' +
          '<button class="chip' + (mtQuizScope === 'all' ? ' active' : '') + '" type="button" data-scope="all">전체 ' + MT.length + '</button>' +
          '<button class="chip' + (mtQuizScope === 'fav' ? ' active' : '') + '" type="button" data-scope="fav">★ 즐겨찾기 ' + favN + '</button>' +
        '</div>' +
        '<div class="mt-quiz-label">2. 문제 유형</div>' +
        '<div class="chips" id="mtQuizDirChips">' +
          '<button class="chip' + (mtQuizDir === 'mix' ? ' active' : '') + '" type="button" data-dir="mix">섞어서</button>' +
          '<button class="chip' + (mtQuizDir === 'def2ko' ? ' active' : '') + '" type="button" data-dir="def2ko">뜻 → 한글 용어</button>' +
          '<button class="chip' + (mtQuizDir === 'def2en' ? ' active' : '') + '" type="button" data-dir="def2en">뜻 → 영문 용어</button>' +
          '<button class="chip' + (mtQuizDir === 'term2def' ? ' active' : '') + '" type="button" data-dir="term2def">용어 → 뜻</button>' +
        '</div>' +
        '<p class="mt-quiz-tip">한 라운드 ' + MT_QUIZ_LEN + '문항 · 4지선다 · 정답 EXP +8 / 오답 +2 · 틀린 용어는 오답 도감(의학용어)에 자동 저장되고 ★ 즐겨찾기에도 자동 추가된다.</p>' +
        '<button class="primary-btn" id="mtQuizStartBtn" type="button">용어 퀴즈 시작</button>' +
      '</div>';
    $('mtQuizScopeChips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      mtQuizScope = b.getAttribute('data-scope');
      renderMtQuizSetup(area);
    });
    $('mtQuizDirChips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      mtQuizDir = b.getAttribute('data-dir');
      renderMtQuizSetup(area);
    });
    $('mtQuizStartBtn').addEventListener('click', startMtQuiz);
  }
  function renderMtQuizSummary(area) {
    var s = mtQuiz;
    var pct = Math.round(s.correct / s.qs.length * 100);
    area.innerHTML =
      '<div class="score-box">' +
        '<div class="score-label">의학용어 용어 퀴즈</div>' +
        '<div class="score-num">' + s.correct + ' / ' + s.qs.length + ' 정답 · ' + pct + '%</div>' +
        '<div class="score-sub">이번 라운드 EXP +' + s.expGain + ' · 틀린 용어는 오답 도감(의학용어)에서 다시 풀 수 있다.</div>' +
        (s.favAdded ? '<div class="score-sub">틀린 용어 ' + s.favAdded + '개를 ★ 즐겨찾기에 자동으로 추가했다.</div>' : '') +
      '</div>' +
      '<div class="next-row">' +
        '<button class="primary-btn" id="mtAgainBtn" type="button">같은 조건 다시 풀기</button>' +
        '<button class="pill-btn" id="mtSetupBtn" type="button">조건 바꾸기</button>' +
      '</div>';
    $('mtAgainBtn').addEventListener('click', function () { startMtQuiz(); });
    $('mtSetupBtn').addEventListener('click', function () { mtQuiz = null; renderMtQuiz(); });
    if (s.qs.length > 0 && s.correct === s.qs.length) maybeHiddenStage();
  }

  /* ================= 핵심 술기 · 응급 대처 ================= */
  var SK_CAT_ORDER = ['응급', 'CPR·기도', '술기', '수액·수혈', '체위·안전', '격리·감염', '모성'];
  var SKILLS = SKILLS_DATA.map(function (s) {
    var steps = Array.isArray(s.steps) ? s.steps : [];
    var avoid = Array.isArray(s.avoid) ? s.avoid : [];
    return {
      id: s.id, cat: s.cat || '기타', pri: s.pri || '핵심', title: s.title || '', en: s.en || '',
      scene: s.scene || '', point: s.point || '', steps: steps, avoid: avoid,
      hay: (s.title + ' ' + (s.en || '') + ' ' + (s.cat || '') + ' ' + (s.scene || '') + ' ' + (s.point || '') + ' ' + steps.join(' ') + ' ' + avoid.join(' ')).toLowerCase()
    };
  });
  var SK_CATS = SK_CAT_ORDER.filter(function (c) { return SKILLS.some(function (s) { return s.cat === c; }); });
  SKILLS.forEach(function (s) { if (SK_CATS.indexOf(s.cat) < 0) SK_CATS.push(s.cat); });
  var skCat = 'all', skQuery = '', skReady = false;
  var SK_PRI_CLASS = { '응급': 'urgent', '핵심': 'core', '기본': 'base' };

  function renderSkCatChips() {
    var box = $('skCatChips');
    if (!box) return;
    var html = '<button class="chip' + (skCat === 'all' ? ' active' : '') + '" type="button" data-cat="all">전체 ' + SKILLS.length + '</button>';
    SK_CATS.forEach(function (c) {
      var n = 0;
      for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].cat === c) n++;
      html += '<button class="chip' + (skCat === c ? ' active' : '') + '" type="button" data-cat="' + esc(c) + '">' + esc(c) + ' ' + n + '</button>';
    });
    box.innerHTML = html;
  }

  function renderSkList() {
    var q = skQuery.trim().toLowerCase();
    var list = SKILLS.filter(function (s) {
      if (q) return s.hay.indexOf(q) >= 0;
      if (skCat !== 'all' && s.cat !== skCat) return false;
      return true;
    });
    var ctx = q ? ' · 전체 검색' : (skCat === 'all' ? ' · 전체' : ' · ' + skCat);
    if ($('skCount')) $('skCount').textContent = list.length + '개 상황 카드' + ctx;
    var box = $('skList');
    if (!box) return;
    if (!list.length) { box.innerHTML = '<div class="empty">조건에 맞는 술기·응급 카드가 없다.</div>'; return; }
    box.innerHTML = list.map(function (s) {
      return '<article class="sk-card" data-id="' + esc(s.id) + '" data-cat="' + esc(s.cat) + '">' +
        '<div class="sk-top"><span class="sk-cat">' + esc(s.cat) + '</span>' + (s.pri !== s.cat ? '<span class="sk-pri ' + (SK_PRI_CLASS[s.pri] || 'core') + '">' + esc(s.pri) + '</span>' : '') + '</div>' +
        '<h3 class="sk-title">' + esc(s.title) + (s.en ? '<span class="sk-en">' + esc(s.en) + '</span>' : '') + '</h3>' +
        (s.scene ? '<p class="sk-scene">' + esc(s.scene) + '</p>' : '') +
        '<div class="sk-point"><span class="sk-point-k">핵심</span><span>' + esc(s.point) + '</span></div>' +
        '<ol class="sk-steps">' + s.steps.map(function (st) { return '<li><span>' + esc(st) + '</span></li>'; }).join('') + '</ol>' +
        (s.avoid.length ? '<div class="sk-avoid"><div class="sk-avoid-k">주의 · 금기</div><ul>' + s.avoid.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>' : '') +
        '</article>';
    }).join('');
  }

  function ensureSkills() {
    if (skReady) return;
    skReady = true;
    renderSkCatChips();
    renderSkList();
    if ($('skSub')) $('skSub').textContent = '상황별 카드 ' + SKILLS.length + ' · 분류 ' + SK_CATS.length + ' · 핵심 순서·금기·주의점 한눈에';
  }

  /* ================= 약물 · 해독제 · 금기 ================= */
  var PH_GROUP_ORDER = ['응고·혈소판', '심혈관', '이뇨·전해질', '혈당', '내분비', '진통·진정', '항생·항결핵', '항바이러스·항진균', '호흡기', '소화기', '신경·정신', '모성', '항암·면역', '응급', '기타'];
  var DRUGS = PHARM.map(function (d) {
    return {
      id: d.id, group: d.group || '기타', name: d.name || '', en: d.en || '',
      antidote: d.antidote || '-', effect: d.effect || '-', contra: d.contra || '-',
      monitor: d.monitor || '-', memo: d.memo || '-', src: d.src || '',
      hay: (d.name + ' ' + (d.en || '') + ' ' + (d.group || '') + ' ' + (d.antidote || '') + ' ' + (d.effect || '') + ' ' + (d.contra || '') + ' ' + (d.monitor || '') + ' ' + (d.memo || '')).toLowerCase()
    };
  });
  var PH_GROUPS = PH_GROUP_ORDER.filter(function (g) { return DRUGS.some(function (d) { return d.group === g; }); });
  DRUGS.forEach(function (d) { if (PH_GROUPS.indexOf(d.group) < 0) PH_GROUPS.push(d.group); });
  var phView = 'card', phGroup = 'all', phQuery = '', phReady = false;

  function renderPhGroupChips() {
    var box = $('phGroupChips');
    if (!box) return;
    var html = '<button class="chip' + (phGroup === 'all' ? ' active' : '') + '" type="button" data-group="all">전체 ' + DRUGS.length + '</button>';
    PH_GROUPS.forEach(function (g) {
      var n = 0;
      for (var i = 0; i < DRUGS.length; i++) if (DRUGS[i].group === g) n++;
      html += '<button class="chip' + (phGroup === g ? ' active' : '') + '" type="button" data-group="' + esc(g) + '">' + esc(g) + ' ' + n + '</button>';
    });
    box.innerHTML = html;
  }

  function phFilteredList() {
    var q = phQuery.trim().toLowerCase();
    return DRUGS.filter(function (d) {
      if (q) return d.hay.indexOf(q) >= 0;
      if (phGroup !== 'all' && d.group !== phGroup) return false;
      return true;
    });
  }

  function renderPhViewChips() {
    var chips = document.querySelectorAll('#phViewChips .chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('active', chips[i].getAttribute('data-ph-view') === phView);
  }

  function renderPhArea() {
    var list = phFilteredList();
    var q = phQuery.trim();
    var ctx = q ? ' · 전체 검색' : (phGroup === 'all' ? ' · 전체' : ' · ' + phGroup);
    if ($('phCount')) $('phCount').textContent = list.length + '개 약물' + ctx;
    var box = $('phArea');
    if (!box) return;
    if (!list.length) { box.innerHTML = '<div class="empty" style="margin-top:10px">조건에 맞는 약물이 없다.</div>'; return; }
    if (phView === 'table') {
      box.innerHTML = '<div class="ph-table-wrap" style="margin-top:10px"><table class="ph-table">' +
        '<thead><tr><th>약물군</th><th>대표약</th><th>해독제</th><th>주요 부작용</th><th>금기·주의</th><th>모니터링</th></tr></thead><tbody>' +
        list.map(function (d) {
          return '<tr>' +
            '<td class="ph-tgroup">' + esc(d.group) + '</td>' +
            '<td class="ph-tname">' + esc(d.name) + '</td>' +
            '<td class="ph-tantidote">' + esc(d.antidote) + '</td>' +
            '<td>' + esc(d.effect) + '</td>' +
            '<td class="ph-tcontra">' + esc(d.contra) + '</td>' +
            '<td>' + esc(d.monitor) + '</td>' +
            '</tr>';
        }).join('') +
        '</tbody></table></div>';
      return;
    }
    box.innerHTML = '<div class="ph-list" style="margin-top:10px">' + list.map(function (d) {
      return '<article class="ph-card" data-id="' + esc(d.id) + '">' +
        '<div class="ph-head">' +
          '<span class="ph-group">' + esc(d.group) + '</span>' +
          '<div><div class="ph-name">' + esc(d.name) + '</div><div class="ph-en">' + esc(d.en) + '</div></div>' +
        '</div>' +
        '<div class="ph-rows">' +
          '<div class="ph-row antidote"><div class="ph-k">해독제</div><div class="ph-v">' + esc(d.antidote) + '</div></div>' +
          '<div class="ph-row"><div class="ph-k">주요 부작용</div><div class="ph-v">' + esc(d.effect) + '</div></div>' +
          '<div class="ph-row contra"><div class="ph-k">금기·주의</div><div class="ph-v">' + esc(d.contra) + '</div></div>' +
          '<div class="ph-row monitor"><div class="ph-k">모니터링</div><div class="ph-v">' + esc(d.monitor) + '</div></div>' +
          '<div class="ph-row memo"><div class="ph-k">간호 메모</div><div class="ph-v">' + esc(d.memo) + '</div></div>' +
        '</div>' +
        '</article>';
    }).join('') + '</div>';
  }

  function ensurePharm() {
    if (phReady) return;
    phReady = true;
    renderPhViewChips();
    renderPhGroupChips();
    renderPhArea();
    if ($('phSub')) $('phSub').textContent = '약물 ' + DRUGS.length + '개 · ' + PH_GROUPS.length + '개 약물군 · 해독제·부작용·금기·모니터링 비교';
  }

  /* ================= 시트 ================= */
  function openSheet(el) {
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function closeSheet(el) {
    el.classList.add('hidden');
    document.body.style.overflow = '';
    if (el && el.id === 'toolsSheet') stopFocusTimer();
  }

  /* ================= 실습 도구 ================= */
  var toolTab = 'skills';
  var toolSkillFilter = 'all';
  var toolSkillQuery = '';
  var toolFlashCat = 'all';

  function customItems(prefix) {
    var out = [];
    try {
      for (var i = 0; i < LS.length; i++) {
        var k = LS.key(i);
        if (k && k.indexOf(prefix) === 0) {
          try {
            var obj = JSON.parse(LS.getItem(k));
            obj.key = k;
            out.push(obj);
          } catch (e) {}
        }
      }
    } catch (e) {}
    return out.sort(function (a, b) { return String(a.key).localeCompare(String(b.key)); });
  }

  function renderToolArea() {
    var area = $('toolArea');
    if (toolTab === 'skills') {
      area.innerHTML =
        '<div class="chips" id="toolSkillChips">' +
          '<button class="chip' + (toolSkillFilter === 'all' ? ' active' : '') + '" type="button" data-f="all">전체 ' + TOOLS.skills.length + '</button>' +
          '<button class="chip' + (toolSkillFilter === 'todo' ? ' active' : '') + '" type="button" data-f="todo">미완료</button>' +
          '<button class="chip' + (toolSkillFilter === '상' ? ' active' : '') + '" type="button" data-f="상">난이도 상</button>' +
          '<button class="chip' + (toolSkillFilter === '중' ? ' active' : '') + '" type="button" data-f="중">난이도 중</button>' +
          '<button class="chip' + (toolSkillFilter === '하' ? ' active' : '') + '" type="button" data-f="하">난이도 하</button>' +
        '</div>' +
        '<div class="search-wrap" style="margin-top:10px">' +
          '<svg class="search-icon glyph" aria-hidden="true"><use href="#glyph-search"></use></svg>' +
          '<input class="search-input" id="toolSkillSearch" type="search" placeholder="술기명 또는 핵심 포인트 검색" value="' + esc(toolSkillQuery) + '">' +
        '</div>' +
        '<div class="list" id="toolSkillList" style="margin-top:10px"></div>';
      $('toolSkillChips').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b) return;
        toolSkillFilter = b.getAttribute('data-f');
        renderToolSkills();
        var chips = $('toolSkillChips').querySelectorAll('.chip');
        for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('active', chips[i] === b);
      });
      $('toolSkillSearch').addEventListener('input', function (e) {
        toolSkillQuery = e.target.value;
        renderToolSkills();
      });
      renderToolSkills();
    } else if (toolTab === 'flash') {
      area.innerHTML =
        '<div class="chips" id="flashCats" style="margin-top:10px"></div>' +
        '<div class="list" id="toolFlashList" style="gap:10px;margin-top:10px"></div>' +
        '<div class="add-box" style="margin-top:12px">' +
          '<input class="add-input" id="newFlashQ" type="text" placeholder="암기할 질문 (예: 칼륨 정상치)">' +
          '<input class="add-input" id="newFlashA" type="text" placeholder="정답·핵심 내용 (예: 3.5~5.0 mEq/L)">' +
          '<button class="primary-btn" id="addFlashBtn" type="button">추가</button>' +
        '</div>';
      $('addFlashBtn').addEventListener('click', function () {
        var qEl = $('newFlashQ'), aEl = $('newFlashA');
        var q = qEl.value.trim(), a = aEl.value.trim();
        if (!q || !a) return;
        lsSet('cflash_' + Date.now(), JSON.stringify({ q: q, a: a }));
        qEl.value = '';
        aEl.value = '';
        renderToolFlash();
      });
      $('flashCats').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b) return;
        toolFlashCat = b.getAttribute('data-cat');
        renderToolFlash();
      });
      renderToolFlash();
    } else if (toolTab === 'drug') {
      area.innerHTML = '<div class="list" id="toolDrugList" style="gap:8px;margin-top:10px"></div>';
      renderToolDrug();
    } else if (toolTab === 'cheat') {
      renderToolCheat();
    } else if (toolTab === 'timer') {
      renderToolTimer();
    } else {
      area.innerHTML =
        '<div class="list" id="toolPracList"></div>' +
        '<div class="add-box" style="margin-top:12px">' +
          '<input class="add-input" id="newPracInput" type="text" placeholder="추가할 실습 준비물·할 일">' +
          '<button class="primary-btn" id="addPracBtn" type="button">추가</button>' +
        '</div>';
      $('addPracBtn').addEventListener('click', function () {
        var el = $('newPracInput');
        var title = el.value.trim();
        if (!title) return;
        lsSet('cprac_item_' + Date.now(), JSON.stringify({ title: title }));
        el.value = '';
        renderToolPrac();
      });
      renderToolPrac();
    }
  }

  /* ---- 응급 치트시트 ---- */
  function renderToolCheat() {
    var area = $('toolArea');
    if (!area) return;
    if (!CHEAT.length) { area.innerHTML = '<div class="empty">치트시트가 없다.</div>'; return; }
    area.innerHTML = CHEAT.map(function (g) {
      return '<div class="cheat-group">' +
        '<div class="cheat-cat">' + esc(g.cat) + '</div>' +
        g.items.map(function (it) {
          return '<div class="cheat-row"><div class="cheat-k">' + esc(it[0]) + '</div><div class="cheat-v">' + esc(it[1]) + '</div></div>';
        }).join('') +
        '</div>';
    }).join('');
  }

  /* ---- 집중 타이머 (레트로 7세그먼트) ---- */
  var focusTimer = { total: 25 * 60, left: 25 * 60, id: null, running: false };
  function fmtClock(sec) {
    var m = Math.floor(sec / 60), ss = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss;
  }
  function stopFocusTimer() {
    if (focusTimer.id) { clearInterval(focusTimer.id); focusTimer.id = null; }
    focusTimer.running = false;
  }
  function paintFocusTimer() {
    if ($('timerDigits')) $('timerDigits').textContent = fmtClock(Math.max(0, focusTimer.left));
    var box = $('timerBox');
    if (box) {
      box.classList.toggle('run', focusTimer.running);
      box.classList.toggle('done', focusTimer.left <= 0);
    }
    if ($('timerStart')) $('timerStart').textContent = focusTimer.running ? '일시정지' : (focusTimer.left <= 0 ? '다시 시작' : '시작');
    var chips = document.querySelectorAll('#timerSet .chip');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle('active', parseInt(chips[i].getAttribute('data-min'), 10) * 60 === focusTimer.total);
    }
    if ($('timerState')) {
      $('timerState').textContent = focusTimer.left <= 0 ? '시간 종료! 잠깐 쉬었다 오자.' : (focusTimer.running ? '집중 중… 타이머를 멈추려면 일시정지.' : (focusTimer.total / 60) + '분 세션 · 시작을 누르면 카운트다운');
    }
  }
  function tickFocusTimer() {
    focusTimer.left -= 1;
    if (focusTimer.left <= 0) {
      focusTimer.left = 0;
      stopFocusTimer();
      SFX.play('level');
      centerConfetti(60);
      showToast('집중 타이머 종료! 수고했다', 'good');
    }
    paintFocusTimer();
  }
  function renderToolTimer() {
    var area = $('toolArea');
    if (!area) return;
    area.innerHTML =
      '<div class="timer-box" id="timerBox">' +
        '<div class="timer-digits" id="timerDigits">' + fmtClock(focusTimer.left) + '</div>' +
        '<div class="timer-set" id="timerSet">' +
          '<button class="chip" type="button" data-min="25">25분</button>' +
          '<button class="chip" type="button" data-min="50">50분</button>' +
          '<button class="chip" type="button" data-min="5">5분</button>' +
        '</div>' +
        '<div class="timer-state" id="timerState"></div>' +
        '<div class="next-row" style="width:100%;margin-top:0">' +
          '<button class="primary-btn" id="timerStart" type="button">시작</button>' +
          '<button class="pill-btn" id="timerReset" type="button">초기화</button>' +
        '</div>' +
      '</div>';
    $('timerStart').addEventListener('click', function () {
      if (focusTimer.running) { stopFocusTimer(); }
      else {
        if (focusTimer.left <= 0) focusTimer.left = focusTimer.total;
        focusTimer.running = true;
        if (focusTimer.id) clearInterval(focusTimer.id);
        focusTimer.id = setInterval(tickFocusTimer, 1000);
        SFX.play('select');
      }
      paintFocusTimer();
    });
    $('timerReset').addEventListener('click', function () {
      stopFocusTimer();
      focusTimer.left = focusTimer.total;
      paintFocusTimer();
    });
    $('timerSet').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      stopFocusTimer();
      focusTimer.total = parseInt(b.getAttribute('data-min'), 10) * 60;
      focusTimer.left = focusTimer.total;
      SFX.play('select');
      paintFocusTimer();
    });
    paintFocusTimer();
  }

  function renderToolSkills() {
    var box = $('toolSkillList');
    if (!box) return;
    var q = toolSkillQuery.trim().toLowerCase();
    var list = TOOLS.skills.filter(function (s) {
      var done = lsGet('skill_' + s.id) === '1';
      if (toolSkillFilter === 'todo' && done) return false;
      if (['상', '중', '하'].indexOf(toolSkillFilter) >= 0 && s.level !== toolSkillFilter) return false;
      if (q && s.name.toLowerCase().indexOf(q) < 0 && s.tip.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    if (!list.length) {
      box.innerHTML = '<div class="empty">조건에 맞는 핵심술기가 없습니다.</div>';
      return;
    }
    box.innerHTML = list.map(function (s) {
      var done = lsGet('skill_' + s.id) === '1';
      var cls = s.level === '상' ? 'badge-high' : s.level === '중' ? 'badge-mid' : 'badge-low';
      return '<div class="row" data-skill="' + esc(s.id) + '">' +
        '<div class="row-head">' +
          '<input class="chk" type="checkbox" ' + (done ? 'checked' : '') + ' aria-label="' + esc(s.name) + '">' +
          '<div class="row-main"><span class="row-title' + (done ? ' done' : '') + '">' + esc(s.id) + '. ' + esc(s.name) + '</span><span class="badge ' + cls + '">' + s.level + '</span></div>' +
          '<button class="chev-btn" type="button" aria-label="핵심 포인트 보기"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-down"></use></svg></button>' +
        '</div>' +
        '<div class="row-detail">' + esc(s.tip) + '</div>' +
        '</div>';
    }).join('');
    var rows = box.querySelectorAll('.row');
    for (var i = 0; i < rows.length; i++) {
      (function (row) {
        var id = row.getAttribute('data-skill');
        var chk = row.querySelector('.chk');
        var title = row.querySelector('.row-title');
        var head = row.querySelector('.row-head');
        chk.addEventListener('click', function (e) {
          e.stopPropagation();
          if (chk.checked) lsSet('skill_' + id, '1'); else lsDel('skill_' + id);
          title.classList.toggle('done', chk.checked);
        });
        head.addEventListener('click', function (e) {
          if (e.target === chk) return;
          row.classList.toggle('open');
        });
      })(rows[i]);
    }
  }

  function renderToolFlash() {
    var box = $('toolFlashList');
    if (!box) return;
    var all = TOOLS.flashcards.map(function (f) {
      return { id: f.id, cat: f.cat, q: f.q, a: f.a, pt: f.pt || '', storeKey: 'flash_' + f.id, custom: false, rawKey: '' };
    }).concat(customItems('cflash_').map(function (f) {
      return { id: f.key, cat: '직접추가', q: f.q, a: f.a, pt: '', storeKey: 'fdone_' + f.key, custom: true, rawKey: f.key };
    }));
    var cats = [];
    all.forEach(function (f) { if (cats.indexOf(f.cat) < 0) cats.push(f.cat); });
    if (toolFlashCat !== 'all' && cats.indexOf(toolFlashCat) < 0) toolFlashCat = 'all';
    var catsBox = $('flashCats');
    if (catsBox) {
      catsBox.innerHTML = '<button class="chip' + (toolFlashCat === 'all' ? ' active' : '') + '" type="button" data-cat="all">전체 ' + all.length + '</button>' +
        cats.map(function (c) {
          var n = all.filter(function (f) { return f.cat === c; }).length;
          return '<button class="chip' + (toolFlashCat === c ? ' active' : '') + '" type="button" data-cat="' + esc(c) + '">' + esc(c) + ' ' + n + '</button>';
        }).join('');
    }
    var list = all.filter(function (f) { return toolFlashCat === 'all' || f.cat === toolFlashCat; });
    if (!list.length) {
      box.innerHTML = '<div class="empty">표시할 암기카드가 없습니다.</div>';
      return;
    }
    box.innerHTML = list.map(function (f) {
      var done = lsGet(f.storeKey) === '1';
      var stateBadge = '<span class="badge ' + (done ? 'badge-low' : 'badge-mid') + '">' + (done ? '암기 완료' : '복습 필요') + '</span>';
      var stateBtn = '<button class="mini-btn' + (done ? ' done' : '') + '" type="button">' + (done ? '완료됨' : '암기 완료') + '</button>';
      return '<div class="flash-card" data-key="' + esc(f.storeKey) + '" data-raw="' + esc(f.rawKey) + '">' +
        '<div class="flash-inner">' +
          '<div class="flash-face flash-front">' +
            '<div class="flash-top" style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
              '<span class="badge badge-cat">' + esc(f.cat) + ' · ' + esc(f.id) + '</span>' +
              (f.custom ? '<button class="del-btn" type="button" aria-label="삭제"><svg class="glyph" aria-hidden="true"><use href="#glyph-trash"></use></svg></button>' : '') +
            '</div>' +
            '<div class="flash-q">' + esc(f.q) + '</div>' +
            '<div class="flash-hint">탭하여 3D 카드 뒤집기 — 정답 확인</div>' +
            '<div class="flash-foot">' + stateBadge + stateBtn + '</div>' +
          '</div>' +
          '<div class="flash-face flash-back">' +
            '<div class="flash-top" style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
              '<span class="badge badge-cat">정답 · ' + esc(f.cat) + '</span>' +
            '</div>' +
            '<div class="flash-a">' + esc(f.a) + '</div>' +
            (f.pt ? '<div class="flash-pt">핵심 · ' + esc(f.pt) + '</div>' : '') +
            '<div class="flash-foot">' + stateBadge + stateBtn + '</div>' +
          '</div>' +
        '</div>' +
        '</div>';
    }).join('');
    var cards = box.querySelectorAll('.flash-card');
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        var key = card.getAttribute('data-key');
        var raw = card.getAttribute('data-raw');
        card.addEventListener('click', function (e) {
          if (e.target.closest('.mini-btn') || e.target.closest('.del-btn')) return;
          card.classList.toggle('revealed');
        });
        var btns = card.querySelectorAll('.mini-btn');
        for (var b = 0; b < btns.length; b++) {
          (function (btn) {
            btn.addEventListener('click', function (e) {
              e.stopPropagation();
              var next = lsGet(key) !== '1';
              if (next) lsSet(key, '1'); else lsDel(key);
              var cb = card.querySelectorAll('.mini-btn');
              for (var k = 0; k < cb.length; k++) {
                cb[k].classList.toggle('done', next);
                cb[k].textContent = next ? '완료됨' : '암기 완료';
              }
              var badges = card.querySelectorAll('.flash-foot .badge');
              for (var m = 0; m < badges.length; m++) {
                badges[m].className = 'badge ' + (next ? 'badge-low' : 'badge-mid');
                badges[m].textContent = next ? '암기 완료' : '복습 필요';
              }
            });
          })(btns[b]);
        }
        var del = card.querySelector('.del-btn');
        if (del) del.addEventListener('click', function (e) {
          e.stopPropagation();
          lsDel(raw);
          lsDel(key);
          renderToolFlash();
        });
      })(cards[i]);
    }
  }

  function renderToolDrug() {
    var box = $('toolDrugList');
    if (!box) return;
    box.innerHTML = DRUG.map(function (d, i) {
      return '<div class="tool-row" data-i="' + i + '">' +
        '<div class="tool-row-head">' +
          '<span class="tool-row-q">' + (i + 1) + '. ' + esc(d.q) + '</span>' +
          '<span class="badge badge-cat">' + esc(d.unit) + '</span>' +
          '<button class="chev-btn" type="button" aria-label="풀이 보기"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-down"></use></svg></button>' +
        '</div>' +
        '<div class="tool-row-detail">' +
          '<div class="tool-row-ans">정답: ' + esc(fmtNum(d.a)) + ' ' + esc(d.unit) + '</div>' +
          '<div>풀이: ' + esc(d.e) + '</div>' +
          (d.pt ? '<div class="lab-note">포인트: ' + esc(d.pt) + '</div>' : '') +
        '</div>' +
        '</div>';
    }).join('');
    var rows = box.querySelectorAll('.tool-row');
    for (var k = 0; k < rows.length; k++) {
      (function (row) {
        row.addEventListener('click', function () { row.classList.toggle('open'); });
      })(rows[k]);
    }
  }

  function renderToolPrac() {
    var box = $('toolPracList');
    if (!box) return;
    var all = TOOLS.prac.map(function (p) {
      return { title: p.title, storeKey: 'prac_' + p.id, custom: false, rawKey: '' };
    }).concat(customItems('cprac_item_').map(function (p) {
      return { title: p.title, storeKey: 'pdone_' + p.key, custom: true, rawKey: p.key };
    }));
    box.innerHTML = all.map(function (p) {
      var done = lsGet(p.storeKey) === '1';
      return '<div class="row" data-key="' + esc(p.storeKey) + '" data-raw="' + esc(p.rawKey) + '">' +
        '<div class="row-head">' +
          '<input class="chk" type="checkbox" ' + (done ? 'checked' : '') + ' aria-label="' + esc(p.title) + '">' +
          '<div class="row-main"><span class="row-title' + (done ? ' done' : '') + '">' + esc(p.title) + '</span>' +
          (p.custom ? '<button class="del-btn" type="button" aria-label="삭제"><svg class="glyph" aria-hidden="true"><use href="#glyph-trash"></use></svg></button>' : '') +
          '</div>' +
        '</div>' +
        '</div>';
    }).join('');
    var rows = box.querySelectorAll('.row');
    for (var i = 0; i < rows.length; i++) {
      (function (row) {
        var key = row.getAttribute('data-key');
        var raw = row.getAttribute('data-raw');
        var chk = row.querySelector('.chk');
        var title = row.querySelector('.row-title');
        var head = row.querySelector('.row-head');
        function toggle() {
          if (chk.checked) lsSet(key, '1'); else lsDel(key);
          title.classList.toggle('done', chk.checked);
        }
        chk.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
        head.addEventListener('click', function (e) {
          if (e.target.closest('.del-btn') || e.target === chk) return;
          chk.checked = !chk.checked;
          toggle();
        });
        var del = row.querySelector('.del-btn');
        if (del) del.addEventListener('click', function (e) {
          e.stopPropagation();
          lsDel(raw);
          lsDel(key);
          renderToolPrac();
        });
      })(rows[i]);
    }
  }

  /* ================= 게임 5종 ================= */
  var GAMES = {
    prof: {
      title: '교수님 피하기', icon: 'icon_prof',
      desc: '칠판 앞 교수님이 "풀어!!!" — 1~3번 12초 → 4~7번 10초 → 8~10번 8초! 5콤보부터 점수 2배 · 10콤보 달성 시 하트 +1(최대 3) · 10문제 생존',
      bestKey: 'np_best_prof', time: 12, exp: 8, basePts: 15, round: 10
    },
    lab: {
      title: '임상검사 정상수치 스피드 퀴즈', icon: 'icon_lab',
      desc: '검사명을 보고 정상 참고치를 맞혀라! (반대로 참고치→검사명 문제도 나온다) · 60초 · 콤보 점수',
      bestKey: 'np_best_lab', time: 60, exp: 5, basePts: 10
    },
    nanda: {
      title: 'NANDA 특성 → 진단 매칭', icon: 'icon_nanda',
      desc: 'NANDA-I 13판의 특성(정의적 특성)을 보고 알맞은 간호진단 카드를 고른다 · 60초',
      bestKey: 'np_best_nanda', time: 60, exp: 6, basePts: 12
    },
    drug: {
      title: '약물계산 타임어택', icon: 'icon_drug',
      desc: 'gtt/min · mL/hr · mcg/kg/min · 소아 용량 — 숫자를 입력해 60초 안에 최대한 많이!',
      bestKey: 'np_best_drug', time: 60, exp: 7, basePts: 15
    },
    survive: {
      title: '오답 서바이벌', icon: 'icon_heart',
      desc: '오답 도감의 미해결 문제에 도전 — 하트 3개, 연속으로 맞히면 콤보 점수가 오른다. 맞히면 정화 처리!',
      bestKey: 'np_best_survive', time: 0, exp: 7, basePts: 10
    }
  };
  var GAME_ORDER = ['prof', 'lab', 'nanda', 'drug', 'survive'];
  var game = null;
  var boss = null;
  var cdTimers = [];
  var cdOverlay = null;

  function renderProfPanel() {
    var el = $('profPanel');
    if (!el) return;
    if (!PROF.length) { el.innerHTML = ''; return; }
    var pts = getAff(), lv = Math.floor(pts / 5) + 1;
    var best = parseInt(lsGet('np_best_prof') || '0', 10) || 0;
    var bcombo = parseInt(lsGet('np_bestcombo_prof') || '0', 10) || 0;
    el.innerHTML =
      '<div class="pp-face">' + pixSvg('prof') + '</div>' +
      '<div class="pp-main">' +
        '<div class="pp-title">교수님 호감도 Lv.' + lv + ' <span class="pp-hearts">' + affHearts(pts) + '</span></div>' +
        '<div class="pp-sub">단답형 ' + PROF.length + '문항 · 최고 ' + best + '점 · 최고 콤보 ' + bcombo + ' · 맞히면 ♥ 상승, 틀리면 뿅망치!</div>' +
      '</div>';
  }

  function renderRankPanel() {
    var el = $('rankPanel');
    if (!el) return;
    var rows = GAME_ORDER.map(function (id) {
      var g = GAMES[id];
      var best = parseInt(lsGet(g.bestKey) || '0', 10) || 0;
      var bc = parseInt(lsGet('np_bestcombo_' + id) || '0', 10) || 0;
      return '<div class="rank-row">' +
        '<span class="rank-icon">' + pixSvg(g.icon, '#ffd93d') + '</span>' +
        '<span class="rank-name">' + esc(g.title) + '</span>' +
        '<span class="rank-score">' + best + '<small>점</small></span>' +
        '<span class="rank-combo">×' + bc + '</span>' +
      '</div>';
    }).join('');
    el.innerHTML = '<div class="rank-title">하이스코어 · 콤보 랭킹</div>' + rows;
  }

  function renderBadgePanel() {
    var el = $('badgePanel');
    if (!el) return;
    var map = getBadgeMap();
    var st = badgeStats();
    var got = 0;
    var grid = BADGES.map(function (b) {
      var on = !!map[b.id];
      if (on) got++;
      return '<div class="badge-item' + (on ? ' on' : '') + '" title="' + esc(b.desc) + '">' +
        '<span class="badge-icon">' + pixSvg('star', on ? b.col : '#3b3a66') + '</span>' +
        '<span class="badge-name">' + esc(b.name) + '</span>' +
        '<span class="badge-desc">' + esc(b.desc) + '</span>' +
      '</div>';
    }).join('');
    el.innerHTML = '<div class="rank-title">뱃지 컬렉션 <span class="badge-count">' + got + ' / ' + BADGES.length + '</span></div>' +
      '<div class="badge-grid">' + grid + '</div>';
  }

  function renderGameHome() {
    renderBossPanel();
    renderProfPanel();
    renderRankPanel();
    renderBadgePanel();
    var grid = $('gameGrid');
    if (!grid) return;
    grid.innerHTML = GAME_ORDER.map(function (id) {
      var g = GAMES[id];
      var best = parseInt(lsGet(g.bestKey) || '0', 10) || 0;
      var bc = parseInt(lsGet('np_bestcombo_' + id) || '0', 10) || 0;
      var extra = '';
      if (id === 'prof') extra = ' · 단답형 ' + PROF.length + '문항';
      if (id === 'lab') extra = ' · 임상검사 ' + LAB_INDEX.length + '항목';
      if (id === 'nanda') extra = ' · NANDA ' + DX.length + '진단';
      if (id === 'drug') extra = ' · 약물계산 ' + DRUG.length + '문제';
      if (id === 'survive') {
        var openCnt = listWrongNotes().filter(function (n) { return !n.r; }).length;
        extra = ' · 미해결 오답 ' + openCnt + '개';
      }
      return '<button class="game-card" type="button" data-game="' + id + '">' +
        '<span class="g-icon" aria-hidden="true">' + pixSvg(g.icon) + '</span>' +
        '<span class="g-title">' + esc(g.title) + '</span>' +
        '<span class="g-desc">' + esc(g.desc) + '</span>' +
        '<span class="g-foot"><span>' + (id === 'prof' ? '10문제 · 12→10→8초' : (g.time ? g.time + '초 도전' : '하트 3개 생존')) + esc(extra) + '</span>' +
        '<span class="g-best">최고 ' + best + '점 · ×' + bc + '</span></span>' +
        '</button>';
    }).join('');
    var cards = grid.querySelectorAll('.game-card');
    for (var i = 0; i < cards.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { requestGame(btn.getAttribute('data-game')); });
      })(cards[i]);
    }
  }

  function cancelCountdown() {
    for (var i = 0; i < cdTimers.length; i++) clearTimeout(cdTimers[i]);
    cdTimers = [];
    if (cdOverlay && cdOverlay.parentNode) cdOverlay.parentNode.removeChild(cdOverlay);
    cdOverlay = null;
  }

  function showCountdown(done) {
    cancelCountdown();
    var overlay = document.createElement('div');
    overlay.className = 'countdown';
    overlay.innerHTML = '<div class="cd-num">3</div>';
    document.body.appendChild(overlay);
    cdOverlay = overlay;
    var steps = ['3', '2', '1', 'START!'];
    var i = 0;
    function showStep() {
      var el = overlay.querySelector('.cd-num');
      if (!el) return;
      el.textContent = steps[i];
      el.className = 'cd-num' + (i === 3 ? ' go' : '');
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
      if (i === 3) burstConfetti(window.innerWidth / 2, window.innerHeight / 2, 34);
      i++;
      if (i < steps.length) {
        cdTimers.push(setTimeout(showStep, 650));
      } else {
        cdTimers.push(setTimeout(function () {
          if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
          if (cdOverlay === overlay) cdOverlay = null;
          done();
        }, 620));
      }
    }
    showStep();
  }

  function requestGame(type) {
    var def = GAMES[type];
    if (!def) return;
    var pool = null;
    if (type === 'survive') {
      pool = listWrongNotes().filter(function (n) { return !!!n.r; });
      if (!pool.length) {
        $('gameHome').classList.add('hidden');
        $('gameRunner').classList.remove('hidden');
        $('gameRunner').innerHTML =
          '<div class="nav-row"><button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button></div>' +
          '<div class="empty">오답노트에 미해결 문제가 없다.<br>과목 퀴즈·통합 사례·게임에서 틀리면 자동으로 모인다.</div>';
        $('gameBackBtn').addEventListener('click', exitGameToList);
        return;
      }
      pool = shuffleArr(pool).slice(0, 30);
    }
    $('gameHome').classList.add('hidden');
    $('gameRunner').classList.remove('hidden');
    $('gameRunner').scrollIntoView({ block: 'start' });
    $('gameRunner').innerHTML = '<div class="empty">준비...</div>';
    showCountdown(function () { beginGame(type, pool); });
  }

  function stopGameForLeave() {
    cancelCountdown();
    stopBoss();
    if (game) {
      if (game.tickId) clearInterval(game.tickId);
      if (game.nextTid) clearTimeout(game.nextTid);
      game = null;
    }
    $('gameRunner').classList.add('hidden');
    $('gameHome').classList.remove('hidden');
  }

  function exitGameToList() {
    cancelCountdown();
    stopBoss();
    if (game) {
      if (game.tickId) clearInterval(game.tickId);
      if (game.nextTid) clearTimeout(game.nextTid);
      game = null;
    }
    $('gameRunner').classList.add('hidden');
    $('gameHome').classList.remove('hidden');
    renderGameHome();
  }

  function beginGame(type, pool) {
    var def = GAMES[type];
    game = {
      type: type, def: def, score: 0, combo: 0, maxCombo: 0,
      correct: 0, wrong: 0, lives: 3,
      pool: pool || null, poolPos: 0,
      timeLeft: def.time, total: def.time,
      q: null, answered: false, done: false,
      tickId: null, nextTid: null, recent: []
    };
    if (type === 'prof') {
      game.queue = shuffleArr(PROF.slice()).slice(0, def.round || 10);
      game.poolPos = 0;
      game.tickId = setInterval(gameTick, 100);
      renderProfShell();
      return;
    }
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">' + esc(def.icon) + ' ' + esc(def.title) + '</span>' +
      '</div>' +
      '<div class="game-hud">' +
        '<span class="hud-chip score">점수 <b id="gScore">0</b></span>' +
        '<span class="hud-chip combo" id="gComboChip">콤보 <b id="gCombo">0</b></span>' +
        '<span class="hud-chip" id="gLivesChip">' + '<span class="lives" id="gLives"></span>' + '</span>' +
        '<span class="hud-chip" id="gTimeChip">남은 시간 <b id="gTime">' + def.time + '</b>초</span>' +
      '</div>' +
      (def.time ? '<div class="game-timer" id="gTimer"><i id="gTimerBar"></i></div>' : '') +
      '<div id="gameBody"></div>';
    $('gameBackBtn').addEventListener('click', exitGameToList);
    updateGameHud(false);
    if (def.time) {
      game.tickId = setInterval(gameTick, 100);
    }
    nextGameQuestion();
  }

  function gameTick() {
    if (!game || game.done) return;
    if (game.type === 'prof' && game.answered) return;
    game.timeLeft -= 0.1;
    var tl = Math.max(0, game.timeLeft);
    if (game.type === 'prof') {
      updateProfClock();
      var sec = Math.ceil(tl);
      if (sec !== game.lastSec) {
        game.lastSec = sec;
        if (sec > 0 && sec <= 3) SFX.play('tick');
      }
      if (tl <= 0) profTimeout();
      return;
    }
    if ($('gTime')) $('gTime').textContent = String(Math.ceil(tl));
    var bar = $('gTimerBar'), wrap = $('gTimer');
    if (bar) bar.style.width = (game.total ? Math.round(tl / game.total * 100) : 0) + '%';
    if (wrap) wrap.classList.toggle('low', tl <= 10);
    if (tl <= 0) endGame('time');
  }

  function updateGameHud(hot) {
    if (!game) return;
    if ($('gScore')) $('gScore').textContent = String(game.score);
    if ($('gCombo')) $('gCombo').textContent = String(game.combo);
    if ($('gTime')) $('gTime').textContent = String(Math.ceil(Math.max(0, game.timeLeft)));
    var chip = $('gComboChip');
    if (chip && hot) { chip.classList.remove('hot'); void chip.offsetWidth; chip.classList.add('hot'); }
    if ($('gTimeChip')) $('gTimeChip').classList.toggle('hidden', game.type === 'survive');
    var livesBox = $('gLives');
    if ($('gRound')) $('gRound').textContent = String(game.poolPos || 1);
    if (livesBox) {
      if (game.type === 'survive' || game.type === 'prof') {
        var html = '';
        for (var i = 0; i < 3; i++) html += '<span class="' + (i < game.lives ? '' : 'dead') + '">❤️</span>';
        livesBox.innerHTML = html;
        if ($('gLivesChip')) $('gLivesChip').classList.remove('hidden');
      } else if ($('gLivesChip')) {
        $('gLivesChip').classList.add('hidden');
      }
    }
  }

  /* ---- 문제 생성: 임상검사 ---- */
  var LAB_UNIQUE_REFS = (function () {
    var cnt = {};
    LAB_INDEX.forEach(function (it) {
      var k = labRefText(it);
      cnt[k] = (cnt[k] || 0) + 1;
    });
    return LAB_INDEX.map(function (it) { return cnt[labRefText(it)] === 1; });
  })();

  function pickRecent(arr, recentSet) {
    var pool = arr.filter(function (x) { return recentSet.indexOf(x) < 0; });
    if (!pool.length) pool = arr;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function makeLabQuestion() {
    var recent = game.recent;
    var item = pickRecent(LAB_INDEX, recent);
    var useName = Math.random() < 0.42 && LAB_UNIQUE_REFS[item.idx];
    var q, o, a, e, pt;
    if (!useName) {
      var correct = labRefText(item);
      var candidates = [];
      var seen = {};
      seen[correct] = true;
      var tries = 0;
      while (candidates.length < 3 && tries < 200) {
        tries++;
        var other = LAB_INDEX[Math.floor(Math.random() * LAB_INDEX.length)];
        var txt = labRefText(other);
        if (seen[txt]) continue;
        seen[txt] = true;
        candidates.push(txt);
      }
      o = shuffleArr([correct].concat(candidates));
      a = o.indexOf(correct);
      q = '「' + item.n + '」' + (item.en ? ' (' + item.en + ')' : '') + '의 정상 참고치는?';
      e = item.n + ' 참고치: ' + correct + '. 상승 시 ' + item.hi + ' / 저하 시 ' + item.lo + '.';
      pt = item.tip || (item.n + ' · ' + correct);
    } else {
      var correctName = item.n;
      var names = [];
      var seen2 = {};
      seen2[correctName] = true;
      var tries2 = 0;
      while (names.length < 3 && tries2 < 300) {
        tries2++;
        var other2 = LAB_INDEX[Math.floor(Math.random() * LAB_INDEX.length)];
        if (!LAB_UNIQUE_REFS[other2.idx]) continue;
        if (seen2[other2.n]) continue;
        // 같은 카테고리를 우선하되 없으면 전체에서
        if (tries2 < 120 && other2.catId !== item.catId) continue;
        seen2[other2.n] = true;
        names.push(other2.n);
      }
      while (names.length < 3) {
        var o3 = LAB_INDEX[Math.floor(Math.random() * LAB_INDEX.length)];
        if (seen2[o3.n]) continue;
        seen2[o3.n] = true;
        names.push(o3.n);
      }
      o = shuffleArr([correctName].concat(names));
      a = o.indexOf(correctName);
      q = '정상 참고치가 「' + labRefText(item) + '」인 검사는?';
      e = '「' + item.n + '」의 참고치는 ' + labRefText(item) + '. ' + (item.tip || '');
      pt = item.n + ' · ' + labRefText(item);
    }
    return {
      uid: 'lab_' + item.idx, src: 'lab', subj: '임상검사 · ' + item.catName, chap: '스피드 퀴즈',
      q: q, o: o, a: a, e: e, pt: pt, clue: ''
    };
  }

  /* ---- 문제 생성: NANDA 매칭 ---- */
  var NANDA_CLUE_POOL = (function () {
    var clueCount = {};
    DX.forEach(function (x) {
      (x.dc || []).forEach(function (c) {
        var k = String(c).trim();
        if (k.length >= 5) clueCount[k] = (clueCount[k] || 0) + 1;
      });
    });
    var pool = [];
    DX.forEach(function (x) {
      (x.dc || []).forEach(function (c) {
        var k = String(c).trim();
        if (k.length >= 5 && clueCount[k] === 1) pool.push({ code: x.code, clue: k });
      });
    });
    return pool;
  })();

  function makeNandaQuestion() {
    var recent = game.recent;
    var entry = pickRecent(NANDA_CLUE_POOL, recent);
    var dx = DX_BY_CODE[entry.code];
    var others = DX.filter(function (x) { return x.code !== dx.code && x.ko !== dx.ko && x.d === dx.d; });
    if (others.length < 3) others = DX.filter(function (x) { return x.code !== dx.code && x.ko !== dx.ko; });
    others = shuffleArr(others);
    var names = [dx.ko];
    for (var i = 0; i < others.length && names.length < 4; i++) {
      if (names.indexOf(others[i].ko) < 0) names.push(others[i].ko);
    }
    var o = shuffleArr(names);
    var a = o.indexOf(dx.ko);
    return {
      uid: 'nanda_' + dx.code, src: 'nanda', subj: 'NANDA · ' + dx.dKo, chap: dx.cKo,
      q: '다음 특성이 나타나는 NANDA 간호진단은?',
      clue: '“' + entry.clue + '”',
      o: o, a: a,
      e: '「' + dx.ko + '」(' + dx.en + ') — ' + dx.def + ' / 제시된 특성: ' + entry.clue,
      pt: dx.ko + ' · 영역 ' + dx.d + ' ' + dx.dKo + ' · 과 ' + dx.c + ' ' + dx.cKo
    };
  }

  /* ---- 문제 생성: 약물계산 ---- */
  function makeDrugQuestion() {
    var recent = game.recent;
    var idxs = DRUG.map(function (d, i) { return 'drug_' + d.id; });
    var wanted = pickRecent(idxs, recent);
    var i = idxs.indexOf(wanted);
    if (i < 0) i = Math.floor(Math.random() * DRUG.length);
    var d = DRUG[i];
    return {
      uid: 'drug_' + d.id, src: 'drug', subj: '약물계산 · 타임어택', chap: '',
      q: d.q, ans: d.a, tol: d.tol, unit: d.unit, e: d.e, pt: d.pt || '',
      o: null, a: null
    };
  }

  function noteToQuestion(note) {
    return {
      uid: note.uid, src: note.src || 'quiz', subj: note.subj || '', chap: note.chap || '',
      q: note.q, o: note.o || null, a: note.a,
      e: note.e || '', pt: note.pt || '',
      ans: note.ans, tol: note.tol, unit: note.unit || ''
    };
  }

  function nextGameQuestion() {
    if (!game || game.done) return;
    if (game.type === 'prof') { nextProfQuestion(); return; }
    var q = null;
    if (game.type === 'survive') {
      if (game.poolPos >= game.pool.length) { endGame('clear'); return; }
      q = noteToQuestion(game.pool[game.poolPos++]);
    } else if (game.type === 'lab') {
      q = makeLabQuestion();
    } else if (game.type === 'nanda') {
      q = makeNandaQuestion();
    } else if (game.type === 'drug') {
      q = makeDrugQuestion();
    }
    if (!q) return;
    game.q = q;
    game.answered = false;
    game.recent.push(q.uid);
    if (game.recent.length > 10) game.recent.shift();
    renderGameQuestion();
  }

  function renderGameQuestion() {
    if (game && game.type === 'prof') { renderProfQuestion(); return; }
    var q = game.q;
    var body = $('gameBody');
    if (!body || !q) return;
    var isNumeric = (q.ans != null && q.ans !== undefined && (!q.o || q.tol != null) && !q.o);
    if (q.o && Array.isArray(q.o)) isNumeric = false;
    if (isNumeric) {
      body.innerHTML =
        '<div class="game-card-q" id="gameQCard">' +
          '<p class="game-q">' + esc(q.q) + '</p>' +
          '<div class="ans-input-row">' +
            '<input class="ans-input" id="gameAnsInput" type="text" inputmode="decimal" autocomplete="off" placeholder="숫자" aria-label="답 입력">' +
            '<span class="ans-unit">' + esc(q.unit || '') + '</span>' +
          '</div>' +
          '<div class="next-row" style="margin-top:10px"><button class="primary-btn" id="gameAnsBtn" type="button">제출</button></div>' +
          '<div id="gameFeedback"></div>' +
        '</div>';
      var inp = $('gameAnsInput');
      var submit = function () { submitNumeric(); };
      $('gameAnsBtn').addEventListener('click', submit);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      try { inp.focus(); } catch (e) {}
    } else {
      var opts = q.o.map(function (txt, i) {
        return '<button class="game-opt" type="button" data-i="' + i + '">' + esc(txt) + '</button>';
      }).join('');
      body.innerHTML =
        '<div class="game-card-q" id="gameQCard">' +
          '<p class="game-q">' + esc(q.q) + '</p>' +
          (q.clue ? '<div class="game-clue">' + esc(q.clue) + '</div>' : '') +
          '<div class="game-opts">' + opts + '</div>' +
          '<div id="gameFeedback"></div>' +
        '</div>';
      var btns = body.querySelectorAll('.game-opt');
      for (var i = 0; i < btns.length; i++) {
        (function (b) {
          b.addEventListener('click', function () { answerGameMCQ(parseInt(b.getAttribute('data-i'), 10)); });
        })(btns[i]);
      }
    }
  }

  function answerGameMCQ(i) {
    if (!game || game.done || game.answered) return;
    var q = game.q;
    game.answered = true;
    var ok = i === q.a;
    var body = $('gameBody');
    var btns = body.querySelectorAll('.game-opt');
    for (var k = 0; k < btns.length; k++) {
      var idx = parseInt(btns[k].getAttribute('data-i'), 10);
      if (idx === q.a) btns[k].classList.add('correct');
      else if (idx === i) btns[k].classList.add('wrong');
      btns[k].disabled = true;
    }
    var fb = $('gameFeedback');
    if (ok) {
      game.combo++;
      if (game.combo > game.maxCombo) game.maxCombo = game.combo;
      game.correct++;
      var gain = recordAnswer(q.uid, true, game.def.exp, 2);
      var pts = game.def.basePts + (game.type === 'survive' ? Math.min(game.combo, 10) * 3 : Math.min(game.combo, 10) * 2);
      game.score += pts;
      if (game.type === 'survive') { resolveWrongNote(q.uid, true); showToast('오답 정화! ✦', 'good'); }
      updateGameHud(true);
      if (game.combo >= 2) comboPop(game.combo + ' COMBO! +' + pts + '점 · +' + gain + ' EXP');
      else comboPop('+' + pts + '점 · +' + gain + ' EXP');
      if (fb) fb.innerHTML = '<div class="game-feedback ok">정답! +' + pts + '점 · +' + gain + ' EXP</div>';
      var rect = $('gameQCard') ? $('gameQCard').getBoundingClientRect() : null;
      if (rect) burstConfetti(rect.left + rect.width / 2, rect.top + Math.min(rect.height / 2, 120), 30);
      else centerConfetti(26);
      game.nextTid = setTimeout(function () { if (game && !game.done) nextGameQuestion(); }, 420);
    } else {
      game.combo = 0;
      game.wrong++;
      if (game.type !== 'survive') {
        writeWrongNote({ uid: q.uid, src: q.src, q: q.q, o: q.o, a: q.a, e: q.e, pt: q.pt, subj: q.subj, chap: q.chap }, false);
      }
      updateGameHud(false);
      profHammer();
      if (fb) fb.innerHTML = '<div class="game-feedback bad">오답! 정답은 ' + CIRCLED[q.a] + (q.o[q.a] ? ' ' + esc(q.o[q.a]) : '') + '<span class="sol">' + esc(q.e) + '</span></div>';
      if (game.type === 'survive') {
        game.lives--;
        updateGameHud(false);
        if (game.lives <= 0) { game.nextTid = setTimeout(function () { if (game && !game.done) endGame('lives'); }, 900); return; }
        game.nextTid = setTimeout(function () { if (game && !game.done) nextGameQuestion(); }, 1500);
      } else {
        game.nextTid = setTimeout(function () { if (game && !game.done) nextGameQuestion(); }, 900);
      }
    }
  }

  function submitNumeric() {
    if (!game || game.done || game.answered) return;
    var q = game.q;
    var inp = $('gameAnsInput');
    if (!inp) return;
    var raw = String(inp.value || '').replace(/,/g, '').trim();
    if (raw === '') { shakeEl(inp); return; }
    var val = Number(raw);
    if (isNaN(val)) { shakeEl(inp); return; }
    game.answered = true;
    var ok = Math.abs(val - q.ans) <= (q.tol != null ? q.tol : 0.01);
    inp.disabled = true;
    if ($('gameAnsBtn')) $('gameAnsBtn').disabled = true;
    var fb = $('gameFeedback');
    if (ok) {
      game.combo++;
      if (game.combo > game.maxCombo) game.maxCombo = game.combo;
      game.correct++;
      var gain = recordAnswer(q.uid, true, game.def.exp, 2);
      var pts = game.def.basePts + (game.type === 'survive' ? Math.min(game.combo, 10) * 3 : Math.min(game.combo, 10) * 2);
      game.score += pts;
      if (game.type === 'survive') { resolveWrongNote(q.uid, true); showToast('오답 정화! ✦', 'good'); }
      updateGameHud(true);
      comboPop((game.combo >= 2 ? game.combo + ' COMBO! ' : '') + '+' + pts + '점 · +' + gain + ' EXP');
      if (fb) fb.innerHTML = '<div class="game-feedback ok">정답! ' + esc(fmtNum(q.ans)) + ' ' + esc(q.unit || '') + ' · +' + pts + '점</div>';
      var rect = $('gameQCard') ? $('gameQCard').getBoundingClientRect() : null;
      if (rect) burstConfetti(rect.left + rect.width / 2, rect.top + Math.min(rect.height / 2, 120), 30);
      else centerConfetti(26);
      game.nextTid = setTimeout(function () { if (game && !game.done) nextGameQuestion(); }, 480);
    } else {
      game.combo = 0;
      game.wrong++;
      if (game.type !== 'survive') {
        writeWrongNote({ uid: q.uid, src: 'drug', q: q.q, ans: q.ans, tol: q.tol, unit: q.unit, e: q.e, pt: q.pt, subj: q.subj, chap: q.chap }, false);
      }
      updateGameHud(false);
      profHammer();
      if (fb) fb.innerHTML = '<div class="game-feedback bad">오답! 정답은 ' + esc(fmtNum(q.ans)) + ' ' + esc(q.unit || '') + '<span class="sol">' + esc(q.e) + '</span></div>';
      if (game.type === 'survive') {
        game.lives--;
        updateGameHud(false);
        if (game.lives <= 0) { game.nextTid = setTimeout(function () { if (game && !game.done) endGame('lives'); }, 1000); return; }
        game.nextTid = setTimeout(function () { if (game && !game.done) nextGameQuestion(); }, 1700);
      } else {
        game.nextTid = setTimeout(function () { if (game && !game.done) nextGameQuestion(); }, 1700);
      }
    }
  }

  function endGame(reason) {
    if (!game || game.done) return;
    game.done = true;
    if (game.tickId) { clearInterval(game.tickId); game.tickId = null; }
    if (game.nextTid) { clearTimeout(game.nextTid); game.nextTid = null; }
    var def = game.def;
    var best = parseInt(lsGet(def.bestKey) || '0', 10) || 0;
    var isNewBest = game.score > best;
    if (isNewBest) { lsSet(def.bestKey, String(game.score)); best = game.score; }
    var comboKey = 'np_bestcombo_' + game.type;
    var bestCombo = parseInt(lsGet(comboKey) || '0', 10) || 0;
    var isNewCombo = game.maxCombo > bestCombo;
    if (isNewCombo) { lsSet(comboKey, String(game.maxCombo)); bestCombo = game.maxCombo; }
    if (game.type === 'prof' && reason === 'profclear') {
      lsSet('np_prof_clears', String((parseInt(lsGet('np_prof_clears') || '0', 10) || 0) + 1));
    }
    var reasonText = '';
    if (reason === 'time') reasonText = '시간 종료!';
    else if (reason === 'lives') reasonText = '하트를 모두 잃었다!';
    else if (reason === 'clear') reasonText = '오답 도감 미해결 문제를 모두 정복했다!';
    else if (reason === 'caught') reasonText = '교수님에게 붙잡혔다!';
    else if (reason === 'profclear') reasonText = '교수님 피하기 성공! ' + game.queue.length + '문제 생존!';
    var runner = $('gameRunner');
    runner.innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">' + esc(def.title) + '</span>' +
      '</div>' +
      '<div class="result-hero">' +
        '<div class="score-label">' + esc(reasonText) + (isNewBest ? ' · NEW RECORD!' : '') + '</div>' +
        '<div class="result-score">' + game.score + '점</div>' +
        '<div class="result-grid">' +
          '<div class="result-cell"><b>' + game.correct + '</b><span>정답</span></div>' +
          '<div class="result-cell"><b>' + game.wrong + '</b><span>오답</span></div>' +
          '<div class="result-cell"><b>' + game.maxCombo + '</b><span>최고 콤보</span></div>' +
        '</div>' +
        '<div class="score-sub">최고 기록 ' + best + '점 · 최고 콤보 ×' + bestCombo + (isNewCombo ? ' (신기록!)' : '') + '</div>' +
        (game.type === 'prof' ? '<div class="score-sub">교수님 호감도 ' + affHearts(getAff()) + ' · 생존 성공 ' + (parseInt(lsGet('np_prof_clears') || '0', 10) || 0) + '회</div>' : '') +
        '<div class="score-sub">' + (game.wrong ? '틀린 문제는 오답 도감에 몬스터로 수집됨' : '오답 없음!') + '</div>' +
      '</div>' +
      '<div class="next-row">' +
        '<button class="primary-btn" id="gameRetryBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-repeat"></use></svg>다시 하기</button>' +
        '<button class="pill-btn" id="gameToListBtn" type="button">게임 목록으로</button>' +
      '</div>';
    if (isNewBest) { centerConfetti(60); showToast('새 기록 ' + game.score + '점!', 'good'); }
    if (isNewCombo) SFX.play('badge');
    SFX.play('start');
    var type = game.type;
    $('gameBackBtn').addEventListener('click', exitGameToList);
    $('gameToListBtn').addEventListener('click', exitGameToList);
    $('gameRetryBtn').addEventListener('click', function () {
      game = null;
      requestGame(type);
    });
    game = null;
    checkBadges();
  }

  /* ================= 교수님 피하기 (주관식 단답형 · 10초) ================= */
  var _ANS_UNIT_RE = /(\d)\s*(회\/분|회|mmhg|mg\/dl|g\/dl|meq\/l|mmol\/l|ug\/dl|mg\/l|pg\/ml|ng\/ml|u\/l|iu\/l|%|℃|도|초|시간|분|일|개|정|ml|mcg|mg|g|l|단위|개월|주|년|세|점|번|명|방울|gtt\/ml|gtt|cm|kg|마다|씩)$/;
  function _normAns(v) {
    var s = String(v == null ? '' : v).toLowerCase();
    s = s.replace(/[\uFF01-\uFF5E]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); });
    s = s.replace(/[\u3000\s]+/g, '');
    s = s.replace(/[~〜∼–—\-−﹣]/g, '~');
    s = s.replace(/[()\[\]{}'"“”‘’`·・.,:;!?]/g, '');
    s = s.replace(/[µμ]/g, 'u');
    s = s.replace(/^(약)(?=\d)/, '');
    s = s.replace(/(\d)\.0+(?=\D|$)/g, '$1');
    for (var i = 0; i < 3; i++) s = s.replace(_ANS_UNIT_RE, '$1');
    return s;
  }
  function _numsOf(v) {
    var m = String(v).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/g);
    if (!m) return [];
    return m.map(function (x) { return String(Number(x)); });
  }
  function gradeProf(q, raw) {
    var s = _normAns(raw);
    if (!s) return false;
    var cands = [q.a].concat(q.alt || []);
    for (var i = 0; i < cands.length; i++) {
      if (_normAns(cands[i]) === s) return true;
    }
    if (q.any) {
      for (var k = 0; k < q.any.length; k++) {
        var tok = _normAns(q.any[k]);
        if (tok && s.indexOf(tok) >= 0) return true;
      }
    }
    var a = _numsOf(q.a), b = _numsOf(raw);
    if (a.length && a.length === b.length && a.join(',') === b.join(',')) return true;
    return false;
  }

  function renderProfShell() {
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">교수님 피하기 · ' + game.queue.length + '문제 생존</span>' +
      '</div>' +
      '<div class="game-hud">' +
        '<span class="hud-chip score">점수 <b id="gScore">0</b></span>' +
        '<span class="hud-chip combo" id="gComboChip">콤보 <b id="gCombo">0</b></span>' +
        '<span class="hud-chip" id="gLivesChip"><span class="lives" id="gLives"></span></span>' +
        '<span class="hud-chip" id="gRoundChip">문제 <b id="gRound">1</b>/' + game.queue.length + '</span>' +
      '</div>' +
      '<div id="gameBody"></div>';
    $('gameBackBtn').addEventListener('click', exitGameToList);
    updateGameHud(false);
    nextProfQuestion();
  }

  function profQuestionTime(roundNo) {
    if (roundNo <= 3) return 12;
    if (roundNo <= 7) return 10;
    return 8;
  }
  function nextProfQuestion() {
    if (!game || game.done) return;
    if (game.poolPos >= game.queue.length) { endGame('profclear'); return; }
    game.q = game.queue[game.poolPos];
    game.poolPos++;
    game.answered = false;
    game.total = profQuestionTime(game.poolPos);
    game.timeLeft = game.total;
    game.lastSec = Math.ceil(game.timeLeft);
    renderProfQuestion();
  }

  function renderProfQuestion() {
    var q = game.q;
    var body = $('gameBody');
    if (!body || !q) return;
    body.innerHTML =
      '<div class="prof-stage">' +
        '<div class="prof-board">' +
          '<div class="prof-sprite" id="profSprite">' + pixSvg('prof') + '</div>' +
          '<div class="prof-bubble" id="profBubble">' + esc(profAffLine('ask')) + '</div>' +
          '<div class="prof-board-hint">단답형 ' + game.poolPos + ' / ' + game.queue.length + '</div>' +
        '</div>' +
        '<div class="prof-chalk" id="profChalk">' +
          '<p class="prof-q">' + esc(q.q) + '</p>' +
          (q.hint ? '<div class="prof-hint">힌트 · ' + esc(q.hint) + '</div>' : '') +
        '</div>' +
        '<div class="prof-clock-row">' +
          '<div class="prof-clock" id="profClock"><b id="gTime">' + Math.ceil(game.timeLeft) + '</b><span>초</span></div>' +
          '<div class="game-timer" id="gTimer" style="flex:1;margin-bottom:0"><i id="gTimerBar" style="width:100%"></i></div>' +
        '</div>' +
        '<div class="prof-input-row">' +
          '<input class="prof-input" id="profAnsInput" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="정답 입력 후 제출" aria-label="답 입력">' +
          '<button class="primary-btn" id="profSubmitBtn" type="button">제출</button>' +
        '</div>' +
        '<div id="gameFeedback"></div>' +
      '</div>';
    if ($('gRound')) $('gRound').textContent = String(game.poolPos);
    var submit = function () { submitProfAnswer(); };
    $('profSubmitBtn').addEventListener('click', submit);
    var inp = $('profAnsInput');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    try { inp.focus(); } catch (e) {}
    updateProfClock();
  }

  function updateProfClock() {
    if (!game) return;
    var tl = Math.max(0, game.timeLeft);
    if ($('gTime')) $('gTime').textContent = String(Math.ceil(tl));
    if ($('gTimerBar')) $('gTimerBar').style.width = (game.total ? Math.round(tl / game.total * 100) : 0) + '%';
    var low = tl <= 3;
    if ($('profClock')) $('profClock').classList.toggle('low', low);
    if ($('gTimer')) $('gTimer').classList.toggle('low', low);
  }

  function submitProfAnswer() {
    if (!game || game.done || game.answered) return;
    var q = game.q;
    var inp = $('profAnsInput');
    if (!inp) return;
    if (String(inp.value || '').trim() === '') { shakeEl(inp); return; }
    var ok = gradeProf(q, inp.value);
    if (ok) {
      game.answered = true;
      inp.disabled = true;
      if ($('profSubmitBtn')) $('profSubmitBtn').disabled = true;
      game.combo++;
      if (game.combo > game.maxCombo) game.maxCombo = game.combo;
      game.correct++;
      var gain = recordAnswer(q.uid, true, game.def.exp, 2);
      var mult = game.combo >= 5 ? 2 : 1;
      var pts = (game.def.basePts + Math.min(game.combo, 10) * 2) * mult;
      var heartGain = false;
      if (game.combo % 10 === 0 && game.lives < 3) { game.lives++; heartGain = true; }
      game.score += pts;
      addAff(1);
      updateGameHud(true);
      SFX.play('correct');
      comboPop((game.combo >= 2 ? game.combo + ' COMBO! ' : '') + (mult > 1 ? '2배! ' : '') + '+' + pts + '점 · ♥+1' + (heartGain ? ' · 하트+1!' : ''));
      if ($('profBubble')) $('profBubble').textContent = profAffLine('praise');
      var fb = $('gameFeedback');
      if (fb) fb.innerHTML = '<div class="game-feedback ok">정답! 교수님: “' + esc(profAffLine('praise')) + '” +' + pts + '점' + (mult > 1 ? ' (5콤보 2배)' : '') + ' · +' + gain + ' EXP · 호감도 ' + affHearts(getAff()) + (heartGain ? ' · 하트 +1' : '') + '</div>';
      var chalk = $('profChalk');
      if (chalk) { var r = chalk.getBoundingClientRect(); burstConfetti(r.left + r.width / 2, r.top + Math.min(r.height / 2, 100), 24); }
      else centerConfetti(22);
      game.nextTid = setTimeout(function () { if (game && !game.done) nextProfQuestion(); }, 650);
    } else {
      profFail('wrong', inp.value);
    }
  }

  function profFail(reason, given) {
    if (!game || game.done || game.answered) return;
    var q = game.q;
    game.answered = true;
    game.combo = 0;
    game.wrong++;
    game.lives--;
    addAff(-1);
    recordAnswer(q.uid, false, game.def.exp, 2);
    writeWrongNote({ uid: q.uid, src: 'prof', q: q.q, txt: q.a, alt: q.alt, any: q.any || null, e: q.e, pt: q.pt, subj: '교수님 피하기 · ' + (q.cat || ''), chap: '' }, true);
    var inp = $('profAnsInput');
    if (inp) inp.disabled = true;
    if ($('profSubmitBtn')) $('profSubmitBtn').disabled = true;
    var spr = $('profSprite');
    if (spr) { spr.innerHTML = pixSvg('prof_angry'); spr.classList.add('angry'); }
    if ($('profBubble')) $('profBubble').textContent = profAffLine('wrong');
    if (reason === 'time') SFX.play('timeup');
    profFireEyes();
    updateGameHud(false);
    var fb = $('gameFeedback');
    if (fb) {
      fb.innerHTML = '<div class="game-feedback bad">' + (reason === 'time' ? '시간 초과!' : '오답!') +
        (given ? ' (내 답: ' + esc(String(given).slice(0, 30)) + ')' : '') +
        ' 정답은 「' + esc(q.a) + '」<span class="sol">' + esc(q.e) + '</span></div>';
    }
    if (game.lives <= 0) {
      game.nextTid = setTimeout(function () { if (game && !game.done) endGame('caught'); }, 1500);
    } else {
      game.nextTid = setTimeout(function () { if (game && !game.done) nextProfQuestion(); }, 1650);
    }
  }

  function profTimeout() {
    if (!game || game.done || game.answered) return;
    profFail('time');
  }

  /* ================= 오늘의 보스전 ================= */
  function getBossLog() { var v = parseJSON(lsGet('np_boss_log')); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function saveBossLog(m) { lsSet('np_boss_log', JSON.stringify(m)); }
  function getBossDaily() { var v = parseJSON(lsGet('np_boss_daily')); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function bossClearsCount() {
    var m = getBossLog(), n = 0;
    for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k)) n++;
    return n;
  }
  function caseById(id) { for (var i = 0; i < CASES.length; i++) if (CASES[i].id === id) return CASES[i]; return null; }

  /* 과목 이름 정규화 — 사례 tag와 오답노트 subj를 같은 과목 키로 맞춘다 */
  function normSubject(s) {
    s = String(s || '').replace(/\s+/g, '');
    if (!s) return '';
    if (s.indexOf('성인') >= 0) return '성인간호학';
    if (s.indexOf('모성') >= 0 || s.indexOf('산과') >= 0) return '모성간호학';
    if (s.indexOf('아동') >= 0) return '아동간호학';
    if (s.indexOf('지역') >= 0) return '지역사회간호학';
    if (s.indexOf('정신') >= 0) return '정신간호학';
    if (s.indexOf('간호관리') >= 0) return '간호관리학';
    if (s.indexOf('기본간호') >= 0 || s.indexOf('활력징후') >= 0) return '기본간호학';
    if (s.indexOf('법규') >= 0 || s.indexOf('보건의약') >= 0 || s.indexOf('윤리') >= 0) return '보건의약관계법규';
    if (s.indexOf('임상검사') >= 0 || s.indexOf('혈액') >= 0) return '임상검사';
    if (s.indexOf('약물') >= 0) return '약물';
    if (s.indexOf('감염') >= 0) return '감염관리';
    return '';
  }
  function caseSubjects(c) {
    var out = [];
    String(c.tag || '').split(/\s*·\s*/).forEach(function (tk) {
      var n = normSubject(tk);
      if (n && out.indexOf(n) < 0) out.push(n);
    });
    return out;
  }
  function wrongNoteSubjects(note) {
    var out = [];
    function add(x) { var k = normSubject(x); if (k && out.indexOf(k) < 0) out.push(k); }
    if (note.src === 'case') {
      for (var i = 0; i < CASES.length; i++) {
        if (CASES[i].title === note.subj) {
          caseSubjects(CASES[i]).forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
          break;
        }
      }
    } else {
      add(note.subj);
      add(note.chap);
    }
    return out;
  }
  function weakSubjectCounts() {
    var counts = {};
    listWrongNotes().forEach(function (n) {
      if (n.r) return;
      wrongNoteSubjects(n).forEach(function (k) { counts[k] = (counts[k] || 0) + 1; });
    });
    return counts;
  }
  function caseWeakScore(c, counts) {
    var sc = 0;
    caseSubjects(c).forEach(function (k) { sc += (counts[k] || 0); });
    return sc;
  }

  /* 오늘의 보스 결정: ① 어제 실패했으면 같은 사례 '복수전' ② 오답 도감이 쌓인 과목 사례 우선 ③ 없으면 KST 날짜 시드. 어제 나온 사례는 제외(이틀 연속 금지) */
  function resolveTodayBoss() {
    var today = todayKST(), yest = dateAdd(today, -1);
    var daily = getBossDaily();
    if (daily[today] && daily[today].c && caseById(daily[today].c)) return daily[today];
    var log = getBossLog();
    var fail = parseJSON(lsGet('np_boss_fail'));
    var pick = null, mode = 'normal';
    if (fail && fail.d === yest && fail.c && caseById(fail.c) && !log[yest]) {
      pick = caseById(fail.c);
      mode = 'revenge';
    } else {
      var yCase = daily[yest] && daily[yest].c ? daily[yest].c : '';
      var counts = weakSubjectCounts();
      var seed = seedHash('nurse-boss|' + today);
      var pool = CASES.filter(function (c) { return c.id !== yCase; });
      var weak = pool.filter(function (c) { return caseWeakScore(c, counts) > 0; });
      if (weak.length) {
        var maxSc = 0;
        weak.forEach(function (c) { var s = caseWeakScore(c, counts); if (s > maxSc) maxSc = s; });
        var top = weak.filter(function (c) { return caseWeakScore(c, counts) === maxSc; });
        pick = top[seed % top.length];
      } else {
        pick = pool[seed % pool.length];
      }
    }
    daily[today] = { c: pick.id, m: mode };
    var keys = Object.keys(daily).sort();
    while (keys.length > 60) { delete daily[keys.shift()]; }
    lsSet('np_boss_daily', JSON.stringify(daily));
    return daily[today];
  }
  function todayBoss() {
    var d = resolveTodayBoss();
    return { date: todayKST(), case: caseById(d.c), mode: d.m === 'revenge' ? 'revenge' : 'normal' };
  }
  function bossSpriteName(hp) {
    if (hp <= 1) return 'boss_r3';
    if (hp === 2) return 'boss_r2';
    if (hp === 3) return 'boss_r1';
    return 'boss';
  }
  function hpCellsHtml(hp) {
    var s = '';
    for (var i = 0; i < 4; i++) s += '<span class="hp-cell' + (i < hp ? '' : ' off') + '"></span>';
    return s;
  }
  function bossFaceHtml(sprite) {
    return '<div class="boss-face">' +
      '<span class="boss-aura"></span>' +
      '<span class="boss-svg">' + pixSvg(sprite) + '</span>' +
      '<span class="boss-flame a">' + pixSvg('flameA') + '</span>' +
      '<span class="boss-flame b">' + pixSvg('flameB') + '</span>' +
      '</div>';
  }
  function calendarHtml() {
    var today = todayKST();
    var p = today.split('-');
    var y = parseInt(p[0], 10), m = parseInt(p[1], 10);
    var log = getBossLog();
    var firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    var days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var dows = ['일', '월', '화', '수', '목', '금', '토'];
    var html = '<span class="cal-dow sun">일</span>';
    for (var k = 1; k < 7; k++) html += '<span class="cal-dow' + (k === 6 ? ' sat' : '') + '">' + dows[k] + '</span>';
    for (var b = 0; b < firstDow; b++) html += '<span class="cal-day empty"></span>';
    for (var d = 1; d <= days; d++) {
      var ymd = y + '-' + pad2(m) + '-' + pad2(d);
      var star = !!log[ymd];
      html += '<span class="cal-day' + (star ? ' star' : '') + (ymd === today ? ' today' : '') + '" data-day="' + ymd + '"><i>' + d + '</i>' + (star ? '<b class="cal-star">★</b>' : '') + '</span>';
    }
    return '<div class="boss-cal" id="bossCal"><div class="cal-top"><span>격파 달력</span><span>' + y + '년 ' + m + '월 · ★ ' + bossClearsCount() + '일</span></div><div class="cal-grid">' + html + '</div></div>';
  }
  function renderBossPanel() {
    var el = $('bossPanel');
    if (!el) return;
    var info = todayBoss();
    var c = info.case;
    if (!c) { el.innerHTML = ''; return; }
    var cleared = !!getBossLog()[info.date];
    var fail = parseJSON(lsGet('np_boss_fail'));
    var failedToday = !!(fail && fail.d === info.date && !cleared);
    var revenge = info.mode === 'revenge';
    el.innerHTML =
      '<div class="boss-panel' + (revenge ? ' revenge' : '') + '" id="bossCard">' +
        '<div class="boss-panel-top">' +
          '<div class="boss-panel-title">👾 오늘의 보스전' + (revenge ? '<span class="boss-mode revenge" id="bossModeTag">복수전</span>' : '') + '<span class="boss-date">' + esc(info.date.slice(5).replace('-', '.')) + '</span></div>' +
        '</div>' +
        '<div class="boss-face-row">' +
          bossFaceHtml('boss') +
          '<div class="boss-face-main">' +
            '<div class="boss-kicker">' + (revenge ? '어제의 원수 · 복수전 보스' : '오늘의 보스 교수님') + '</div>' +
            '<div class="boss-name" id="bossName">' + esc(c.title) + '</div>' +
            '<div class="boss-tag">' + esc(c.tag) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="boss-chips">' +
          '<span class="boss-chip">체력 <span class="boss-hp">' + hpCellsHtml(4) + '</span></span>' +
          '<span class="boss-chip">❤️ 3개</span>' +
          '<span class="boss-chip">⏱ 3분(180초)</span>' +
          (cleared ? '<span class="boss-chip clear" id="bossClearedTag">★ 격파 완료</span>' : (failedToday ? '<span class="boss-chip fail" id="bossFailTag">패배 · 내일 복수전 예고</span>' : '<span class="boss-chip" id="bossReadyTag">도전 전</span>')) +
        '</div>' +
        '<p class="boss-reward-note">4문항 전부 맞히면 <b>보스 격파</b> — ★‘보스 격파’ 뱃지 · <b>EXP 2배</b> · 교수님 호감도 <b>+2</b> · 코인 <b>+2</b> · 달력에 별 스탬프</p>' +
        '<div class="boss-actions"><button class="primary-btn" id="bossStartBtn" type="button">' + (cleared ? '다시 도전 (연습)' : (failedToday ? '복수전 도전!' : '보스전 도전!')) + '</button></div>' +
        calendarHtml() +
      '</div>';
    $('bossStartBtn').addEventListener('click', requestBoss);
  }

  function stopBoss() {
    if (boss) {
      if (boss.tickId) clearInterval(boss.tickId);
      if (boss.nextTid) clearTimeout(boss.nextTid);
      boss = null;
    }
  }
  function requestBoss() {
    cancelCountdown();
    stopBoss();
    $('gameHome').classList.add('hidden');
    $('gameRunner').classList.remove('hidden');
    $('gameRunner').scrollIntoView({ block: 'start' });
    renderBossIntro();
  }
  function renderBossIntro() {
    var info = todayBoss();
    var c = info.case;
    var cleared = !!getBossLog()[info.date];
    var revenge = info.mode === 'revenge';
    var line = revenge ? '복수전이다! 어제의 원수를 갚아 주마!' : (cleared ? '오늘은 이미 격파했다! 연습 경기에는 추가 보상이 없다.' : '오늘의 보스로 나왔다! 4문항을 모두 맞혀 보아라!');
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">' + (revenge ? '오늘의 복수전' : '오늘의 보스전') + ' · ' + esc(info.date) + '</span>' +
      '</div>' +
      '<div class="boss-arena" id="bossArena">' +
        bossFaceHtml('boss') +
        '<div class="boss-bubble" id="bossBubble">' + esc(line) + '</div>' +
      '</div>' +
      '<h3 class="card-title">' + (revenge ? '복수전 · ' : '오늘의 보스 · ') + esc(c.title) + '</h3>' +
      '<div class="boss-tag">' + esc(c.tag) + '</div>' +
      '<div class="boss-rules">' +
        '<div><b>체력 4칸 = 문항 4개</b> — 맞히면 보스 체력이 1칸씩 줄고 교수님 얼굴이 점점 빨개진다.</div>' +
        '<div><b>하트 3개 · 제한 3분(180초)</b> — 틀리면 보스가 반격해 하트가 줄고, 하트 0 또는 시간 초과 시 패배.</div>' +
        '<div><b>격파 보상</b> — ★‘보스 격파’ 뱃지 · EXP 2배 · 교수님 호감도 +2 · 코인 +2 · 격파 달력 별 스탬프.</div>' +
        '<div>같은 사례는 이틀 연속 나오지 않으며, 실패하면 다음 날 같은 보스와 <b>복수전</b>을 치른다.</div>' +
      '</div>' +
      '<div class="boss-actions"><button class="primary-btn" id="bossFightBtn" type="button">' + (cleared ? '다시 도전 (연습)' : '전투 시작!') + '</button></div>' +
      calendarHtml();
    $('gameBackBtn').addEventListener('click', exitGameToList);
    $('bossFightBtn').addEventListener('click', function () {
      showCountdown(function () { startBossBattle(); });
    });
  }
  function startBossBattle() {
    var info = todayBoss();
    var c = info.case;
    var log = getBossLog();
    boss = {
      date: info.date, mode: info.mode, caseId: c.id, caseTitle: c.title, c: c,
      queue: CASES_QUEUE[c.id].slice(),
      pos: 0, hp: 4, maxHp: 4, lives: 3, maxLives: 3,
      timeLeft: 180, total: 180, lastSec: 180,
      answered: false, disabled: {}, done: false, finishing: false,
      wrong: 0, hits: 0,
      firstClear: !log[info.date], expMult: log[info.date] ? 1 : 2,
      tickId: null, nextTid: null
    };
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="bossBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">' + (info.mode === 'revenge' ? '복수전' : '오늘의 보스전') + ' · ' + esc(boss.date) + '</span>' +
      '</div>' +
      '<div class="boss-hud">' +
        '<span class="hud-chip">체력 <span class="boss-hp" id="bossHp">' + hpCellsHtml(boss.hp) + '</span> <b id="bossHpNum">' + boss.hp + '/4</b></span>' +
        '<span class="hud-chip" id="bossLivesChip"><span class="lives" id="bossLives"></span></span>' +
        '<span class="boss-clock" id="bossClock"><b id="bossTime">180</b><span>초</span></span>' +
      '</div>' +
      '<div class="game-timer" id="bossTimerWrap"><i id="bossTimerBar" style="width:100%"></i></div>' +
      '<div class="boss-arena" id="bossArena">' +
        '<div class="boss-face" id="bossFace">' +
          '<span class="boss-aura"></span>' +
          '<span class="boss-svg" id="bossSprite">' + pixSvg(bossSpriteName(boss.hp)) + '</span>' +
          '<span class="boss-flame a">' + pixSvg('flameA') + '</span>' +
          '<span class="boss-flame b">' + pixSvg('flameB') + '</span>' +
        '</div>' +
        '<div class="boss-bubble" id="bossBubble">' + esc(info.mode === 'revenge' ? '복수전이다! 어제의 원수를 갚아 주마!' : profAffLine('ask')) + '</div>' +
      '</div>' +
      '<div id="bossBody"></div>';
    $('bossBackBtn').addEventListener('click', exitGameToList);
    updateBossHud();
    boss.tickId = setInterval(bossTick, 100);
    renderBossQuestion();
  }
  function updateBossHud() {
    if (!boss) return;
    if ($('bossHp')) $('bossHp').innerHTML = hpCellsHtml(boss.hp);
    if ($('bossHpNum')) $('bossHpNum').textContent = boss.hp + '/4';
    if ($('bossLives')) {
      var s = '';
      for (var i = 0; i < boss.maxLives; i++) s += '<span class="' + (i < boss.lives ? '' : 'dead') + '">❤️</span>';
      $('bossLives').innerHTML = s;
    }
    if ($('bossSprite')) $('bossSprite').innerHTML = pixSvg(bossSpriteName(boss.hp));
    var tl = Math.max(0, boss.timeLeft);
    if ($('bossTime')) $('bossTime').textContent = String(Math.ceil(tl));
    if ($('bossTimerBar')) $('bossTimerBar').style.width = (boss.total ? Math.round(tl / boss.total * 100) : 0) + '%';
    if ($('bossClock')) $('bossClock').classList.toggle('low', tl <= 15);
    if ($('bossTimerWrap')) $('bossTimerWrap').classList.toggle('low', tl <= 15);
  }
  function bossTick() {
    if (!boss || boss.done || boss.finishing) return;
    boss.timeLeft -= 0.1;
    var tl = Math.max(0, boss.timeLeft);
    if ($('bossTime')) $('bossTime').textContent = String(Math.ceil(tl));
    if ($('bossTimerBar')) $('bossTimerBar').style.width = (boss.total ? Math.round(tl / boss.total * 100) : 0) + '%';
    var low = tl <= 15;
    if ($('bossClock')) $('bossClock').classList.toggle('low', low);
    if ($('bossTimerWrap')) $('bossTimerWrap').classList.toggle('low', low);
    var sec = Math.ceil(tl);
    if (sec !== boss.lastSec) {
      boss.lastSec = sec;
      if (sec > 0 && sec <= 10) SFX.play('tick');
    }
    if (tl <= 0) bossDefeat('time');
  }
  function renderBossQuestion() {
    if (!boss || boss.done) return;
    var body = $('bossBody');
    if (!body) return;
    if (boss.pos >= boss.queue.length) { bossDefeat('hp'); return; }
    var e = boss.queue[boss.pos];
    var item = e.item;
    var order = orderFor(e.key, item);
    var correctDisp = order.indexOf(item.a);
    var scHtml = boss.c.sc.map(function (row) {
      return '<div class="sc-row"><span class="sc-k">' + esc(row[0]) + '</span><span class="sc-v">' + esc(row[1]) + '</span></div>';
    }).join('');
    var opts = order.map(function (origIdx, d) {
      var cls = 'opt';
      var disabled = boss.answered || !!boss.disabled[d];
      if (boss.disabled[d]) cls += ' wrong';
      if (boss.answered && d === correctDisp) cls += ' correct';
      return '<button class="' + cls + '" type="button" data-i="' + d + '"' + (disabled ? ' disabled' : '') + '>' +
        '<span class="num">' + CIRCLED[d] + '</span><span class="opt-text">' + esc(item.o[origIdx]) + '</span></button>';
    }).join('');
    body.innerHTML =
      '<div class="boss-q-card" id="bossQCard">' +
        '<div class="boss-meta"><span>문제 ' + (boss.pos + 1) + ' / ' + boss.queue.length + '</span><span>보스 체력 ' + boss.hp + ' / 4 · 하트 ' + boss.lives + '</span></div>' +
        '<details class="info-box boss-case"><summary>환자 사례 보기 (탭해서 펼치기)</summary><div class="info-body" style="padding:0 0 8px"><div class="sc">' + scHtml + '</div></div></details>' +
        '<p class="boss-q">' + esc(item.q) + '</p>' +
        '<div class="opts" role="group" aria-label="보기">' + opts + '</div>' +
        '<div id="bossFeedback"></div>' +
      '</div>';
    var btns = body.querySelectorAll('.opt');
    for (var i = 0; i < btns.length; i++) {
      (function (b) { b.addEventListener('click', function () { answerBoss(parseInt(b.getAttribute('data-i'), 10)); }); })(btns[i]);
    }
  }
  function bossLine() {
    if (!boss) return '';
    if (boss.hp <= 1) return '크윽… 마지막 한 칸 남았다! 받아라!';
    if (boss.hp === 2) return '얼굴이 뜨거워지는군…! 한 대 더 맞아 보아라!';
    if (boss.hp === 3) return '으윽… 한 대 맞았다! 하지만 아직이다!';
    return '어디, 다시 한번 맞혀 보아라!';
  }
  function bossWrongLine(lives) {
    if (lives <= 0) return '가랏! 이게 교수님의 힘이다!';
    if (lives === 1) return '하트가 하나 남았다! 정신 차려라!';
    return (boss && boss.hp <= 2) ? '끝이 보이는군! 받아라!' : '어디, 다시 한번 맞혀 보아라!';
  }
  function flashBoss(cls) {
    var el = $('bossSprite');
    if (!el) return;
    el.classList.remove('hit', 'attack');
    void el.offsetWidth;
    el.classList.add(cls);
    if (REDUCE_MOTION) flashScreen();
    setTimeout(function () { if (el) el.classList.remove(cls); }, 480);
  }
  function showBossExplain(e, final) {
    var item = e.item;
    var fb = $('bossFeedback');
    if (!fb) return;
    fb.innerHTML =
      '<div class="explain" id="bossExplain">' +
        '<div class="ans">정답 · 보스 체력 −1</div>' +
        '<div>' + esc(item.e) + '</div>' +
        (item.pt ? '<div class="pt">핵심 · ' + esc(item.pt) + '</div>' : '') +
      '</div>' +
      (final ? '<div class="next-row"><span class="hud-chip clear">★ 보스 격파!!</span></div>'
             : '<div class="next-row"><button class="primary-btn" id="bossNextBtn" type="button">' + (boss.pos + 1 >= boss.queue.length ? '결과 보기' : '다음 문제') + '</button></div>');
    if (!final) {
      $('bossNextBtn').addEventListener('click', function () {
        if (!boss || boss.done) return;
        boss.pos++;
        boss.answered = false;
        boss.disabled = {};
        renderBossQuestion();
      });
    }
  }
  function answerBoss(dispIdx) {
    if (!boss || boss.done || boss.answered || boss.finishing) return;
    if (boss.disabled[dispIdx]) return;
    var e = boss.queue[boss.pos];
    var item = e.item;
    var order = orderFor(e.key, item);
    var ok = order[dispIdx] === item.a;
    if (ok) {
      boss.answered = true;
      boss.hits++;
      boss.hp = Math.max(0, boss.hp - 1);
      lsSet(e.key, 'c');
      if (getWrongNote(e.uid)) resolveWrongNote(e.uid, true);
      var gain = recordAnswer(e.uid, true, boss.expMult * 12, 2);
      updateBossHud();
      SFX.play('correct');
      comboPop('+' + gain + ' EXP' + (boss.expMult > 1 ? ' (2배!)' : '') + ' · 보스 체력 −1');
      flashBoss('hit');
      if ($('bossBubble')) $('bossBubble').textContent = boss.hp <= 0 ? '크윽… 당했다…!' : bossLine();
      var r = $('bossQCard') ? $('bossQCard').getBoundingClientRect() : null;
      if (r) burstConfetti(r.left + r.width / 2, r.top + Math.min(r.height / 2, 100), 26); else centerConfetti(22);
      if (boss.hp <= 0) {
        boss.finishing = true;
        if (boss.tickId) { clearInterval(boss.tickId); boss.tickId = null; }
        renderBossQuestion();
        showBossExplain(e, true);
        boss.nextTid = setTimeout(function () { bossVictory(); }, 1000);
        return;
      }
      renderBossQuestion();
      showBossExplain(e, false);
    } else {
      boss.wrong++;
      boss.disabled[dispIdx] = true;
      boss.lives = Math.max(0, boss.lives - 1);
      profHammer('보스의 반격! 하트 −1');
      recordAnswer(e.uid, false, boss.expMult * 12, 2);
      writeWrongForEntry(e, false);
      flashBoss('attack');
      if ($('bossBubble')) $('bossBubble').textContent = bossWrongLine(boss.lives);
      updateBossHud();
      var opts = $('bossBody') ? $('bossBody').querySelectorAll('.opt[data-i="' + dispIdx + '"]') : [];
      for (var k = 0; k < opts.length; k++) { opts[k].classList.add('wrong'); opts[k].disabled = true; }
      var fb = $('bossFeedback');
      if (fb) fb.innerHTML = '<div class="game-feedback bad" id="bossWrongFb">오답! 보스가 반격했다 · 하트 −1 (남은 하트 ' + boss.lives + '개)<span class="sol">틀린 보기는 지워졌다. 남은 보기에서 다시 골라 보자!</span></div>';
      if (boss.lives <= 0) {
        boss.finishing = true;
        if (boss.tickId) { clearInterval(boss.tickId); boss.tickId = null; }
        SFX.play('timeup');
        profFireEyes();
        boss.nextTid = setTimeout(function () { bossDefeat('lives'); }, 1500);
      }
    }
  }
  function bossVictory() {
    if (!boss || boss.done) return;
    boss.done = true;
    if (boss.tickId) { clearInterval(boss.tickId); boss.tickId = null; }
    if (boss.nextTid) { clearTimeout(boss.nextTid); boss.nextTid = null; }
    var today = boss.date;
    var log = getBossLog();
    var first = !log[today];
    var left = Math.max(0, Math.round(boss.timeLeft));
    var rewards = [];
    if (first) {
      log[today] = { c: boss.caseId, t: left, h: boss.lives, at: nowISO() };
      saveBossLog(log);
      var fail = parseJSON(lsGet('np_boss_fail'));
      if (fail && fail.d === today) lsDel('np_boss_fail');
      addAff(2);
      setCoins(getCoins() + 2);
      rewards.push({ k: '뱃지', v: '★ ‘보스 격파’ 해금' });
      rewards.push({ k: 'EXP', v: '2배 적용' });
      rewards.push({ k: '호감도', v: '교수님 호감도 +2 ' + affHearts(getAff()) });
      rewards.push({ k: '코인', v: '+2 (보유 ' + getCoins() + '개)' });
      rewards.push({ k: '달력', v: today.slice(5).replace('-', '/') + ' ★ 별 스탬프' });
    } else {
      rewards.push({ k: '연습', v: '오늘의 보스는 이미 격파 — 추가 보상 없음 (EXP 기본)' });
    }
    var modeTag = boss.mode === 'revenge' ? '복수전' : '오늘의 보스전';
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">' + modeTag + ' · ' + esc(today) + '</span>' +
      '</div>' +
      '<div class="result-hero" id="bossResult">' +
        '<div class="score-label">' + (boss.mode === 'revenge' ? '복수전 성공!' : '보스 격파!!') + (first ? ' · NEW CLEAR' : ' · 연습 경기') + '</div>' +
        '<div class="result-score">★ 보스 격파!!</div>' +
        '<div class="score-sub">' + esc(boss.caseTitle) + '</div>' +
        '<div class="result-grid">' +
          '<div class="result-cell"><b>' + Math.floor(left / 60) + ':' + pad2(left % 60) + '</b><span>남은 시간</span></div>' +
          '<div class="result-cell"><b>' + boss.lives + ' / ' + boss.maxLives + '</b><span>남은 하트</span></div>' +
          '<div class="result-cell"><b>' + boss.wrong + '</b><span>오답 횟수</span></div>' +
        '</div>' +
        '<div class="boss-rules" id="bossRewards" style="margin-top:6px">' +
          rewards.map(function (r) { return '<div><b>' + esc(r.k) + '</b> · ' + r.v + '</div>'; }).join('') +
        '</div>' +
      '</div>' +
      '<div class="next-row">' +
        '<button class="primary-btn" id="bossToListBtn" type="button">게임 목록으로</button>' +
        '<button class="pill-btn" id="bossRetryBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-repeat"></use></svg>연습 한 판 더</button>' +
      '</div>';
    centerConfetti(70);
    SFX.play('level');
    $('gameBackBtn').addEventListener('click', exitGameToList);
    $('bossToListBtn').addEventListener('click', exitGameToList);
    $('bossRetryBtn').addEventListener('click', function () { requestBoss(); });
    boss = null;
    checkBadges();
  }
  function bossDefeat(reason) {
    if (!boss || boss.done) return;
    boss.done = true;
    if (boss.tickId) { clearInterval(boss.tickId); boss.tickId = null; }
    if (boss.nextTid) { clearTimeout(boss.nextTid); boss.nextTid = null; }
    var today = boss.date;
    if (!getBossLog()[today]) lsSet('np_boss_fail', JSON.stringify({ d: today, c: boss.caseId, at: nowISO() }));
    var reasonText = reason === 'time' ? '시간 초과!' : '하트를 모두 잃었다!';
    if (reason === 'time') { SFX.play('timeup'); profFireEyes(); }
    var modeTag = boss.mode === 'revenge' ? '복수전' : '오늘의 보스전';
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">' + modeTag + ' · ' + esc(today) + '</span>' +
      '</div>' +
      '<div class="result-hero" id="bossDefeatResult">' +
        '<div class="score-label" style="color:var(--red)">패배… ' + esc(reasonText) + '</div>' +
        '<div class="result-score" style="color:var(--red)">보스 격파 실패</div>' +
        '<div class="score-sub">' + esc(boss.caseTitle) + '</div>' +
        '<div class="result-grid">' +
          '<div class="result-cell"><b>' + boss.hp + ' / 4</b><span>남은 보스 체력</span></div>' +
          '<div class="result-cell"><b>' + boss.hits + ' / 4</b><span>맞힌 문항</span></div>' +
          '<div class="result-cell"><b>' + boss.wrong + '</b><span>오답 횟수</span></div>' +
        '</div>' +
        '<div class="score-sub">내일 같은 보스와 <b>복수전</b>이 열린다! 오늘 다시 도전해도 된다.</div>' +
      '</div>' +
      '<div class="next-row">' +
        '<button class="primary-btn" id="bossRetryBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-repeat"></use></svg>다시 도전</button>' +
        '<button class="pill-btn" id="bossToListBtn" type="button">게임 목록으로</button>' +
      '</div>';
    $('gameBackBtn').addEventListener('click', exitGameToList);
    $('bossToListBtn').addEventListener('click', exitGameToList);
    $('bossRetryBtn').addEventListener('click', function () { requestBoss(); });
    boss = null;
  }

  /* ================= 오답 도감 (오답노트) ================= */
  var wnFilter = 'open';
  var wnView = 'list';
  try { wnView = SS.getItem('np_wn_view') || 'list'; } catch (e) {}
  var wrongSession = null;

  function renderWrongHome() {
    var notes = listWrongNotes();
    var open = notes.filter(function (n) { return !!!n.r; });
    var resolved = notes.filter(function (n) { return !!n.r; });
    if ($('wnSummary')) {
      $('wnSummary').innerHTML =
        '<div class="wn-stat"><b>' + open.length + '</b><span>미해결 오답</span></div>' +
        '<div class="wn-stat ok"><b>' + resolved.length + '</b><span>정화 완료</span></div>' +
        '<div class="wn-stat"><b>' + notes.length + '</b><span>도감 전체</span></div>';
    }
    if ($('wnDex')) {
      var pct = notes.length ? Math.round(resolved.length / notes.length * 100) : 0;
      $('wnDex').innerHTML =
        '<div class="dex-top"><span>오답 도감 완성도</span><span><b>' + resolved.length + ' / ' + notes.length + '</b> · ' + pct + '%</span></div>' +
        '<div class="dex-track"><i style="width:' + pct + '%"></i></div>';
    }
    var chips = [
      { id: 'open', label: '미해결 ' + open.length },
      { id: 'all', label: '전체 ' + notes.length },
      { id: 'quiz', label: '과목 퀴즈' },
      { id: 'case', label: '통합 사례' },
      { id: 'lab', label: '임상검사' },
      { id: 'nanda', label: 'NANDA' },
      { id: 'drug', label: '약물계산' },
      { id: 'prof', label: '교수님 피하기' },
      { id: 'medterm', label: '의학용어' }
    ];
    if ($('wnFilterChips')) {
      $('wnFilterChips').innerHTML = chips.map(function (c) {
        return '<button class="chip' + (wnFilter === c.id ? ' active' : '') + '" type="button" data-f="' + c.id + '">' + esc(c.label) + '</button>';
      }).join('');
    }
    if ($('wnViewRow')) {
      $('wnViewRow').innerHTML =
        '<button class="chip' + (wnView === 'list' ? ' active' : '') + '" type="button" data-view="list">목록 보기</button>' +
        '<button class="chip' + (wnView === 'dex' ? ' active' : '') + '" type="button" data-view="dex">몬스터 도감 보기</button>';
    }
    var list = notes.filter(function (n) {
      if (wnFilter === 'open') return !!!n.r;
      if (wnFilter === 'all') return true;
      return (n.src || 'quiz') === wnFilter;
    });
    var box = $('wnList');
    if (!box) return;
    if (!list.length) {
      box.className = 'wn-list';
      box.innerHTML = '<div class="empty">' + (wnFilter === 'open' ? '미해결 오답이 없다. 모두 정화했다!' : '조건에 맞는 오답노트가 없다.') + '</div>';
      return;
    }
    if (wnView === 'dex') {
      box.className = 'dex-grid';
      box.innerHTML = list.map(function (n) {
        var src = n.src || 'quiz';
        return '<button class="mon-card' + (n.r ? ' resolved' : '') + '" type="button" data-uid="' + esc(n.uid) + '">' +
          '<span class="mon-sprite">' + pixSvg('mon', n.r ? '#3d5b4b' : (SRC_COLOR[src] || '#5cf28f')) + '</span>' +
          '<span class="mon-src wn-src ' + esc(src) + '">' + esc(SRC_LABEL[src] || '과목 퀴즈') + '</span>' +
          '<span class="mon-q">' + esc(n.q) + '</span>' +
          '<span class="mon-state">' + (n.r ? '✦ 정화 완료' : '☠ 미해결 · ' + (n.n || 1) + '회 오답') + '</span>' +
          '</button>';
      }).join('');
      return;
    }
    box.className = 'wn-list';
    box.innerHTML = list.map(function (n) {
      var src = n.src || 'quiz';
      return '<div class="wn-card' + (n.r ? ' resolved' : '') + '" data-uid="' + esc(n.uid) + '">' +
        '<div class="wn-top">' +
          '<span class="wn-src ' + esc(src) + '">' + esc(SRC_LABEL[src] || '과목 퀴즈') + '</span>' +
          (n.r ? '<span class="wn-src case">정화 완료</span>' : '') +
          '<span class="wn-meta">' + (n.n || 1) + '회 오답 · ' + esc(shortDate(n.at)) + '</span>' +
        '</div>' +
        '<div class="wn-q">' + esc(n.q) + '</div>' +
        (n.subj ? '<div class="wn-meta" style="margin-left:0">' + esc(n.subj) + (n.chap ? ' · ' + esc(n.chap) : '') + '</div>' : '') +
        '<div class="wn-actions">' +
          '<button class="mini-btn primary" type="button" data-act="solve">다시 풀기</button>' +
          '<button class="mini-btn ' + (n.r ? '' : 'ok') + '" type="button" data-act="resolve">' + (n.r ? '정화 해제' : '정화 처리') + '</button>' +
          '<button class="mini-btn danger" type="button" data-act="del">삭제</button>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  function openWrongRunner(uid) {
    var note = getWrongNote(uid);
    if (!note) { renderWrongHome(); return; }
    wrongSession = { uid: uid, note: note, answered: false, chosen: null, order: null };
    $('wrongHome').classList.add('hidden');
    $('wrongRunner').classList.remove('hidden');
    renderWrongRunner();
    $('panel-wrong').scrollIntoView({ block: 'start' });
  }

  function exitWrongRunner() {
    wrongSession = null;
    $('wrongRunner').classList.add('hidden');
    $('wrongHome').classList.remove('hidden');
    renderWrongHome();
  }

  function renderWrongRunner() {
    var s = wrongSession;
    if (!s) return;
    var n = getWrongNote(s.uid) || s.note;
    s.note = n;
    var src = n.src || 'quiz';
    var isText = !!n.txt && !n.o;
    var isNumeric = !isText && n.ans != null && !n.o;
    var area = $('wrongRunner');
    var head =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="wnExitBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>오답 도감</button>' +
        '<span class="ctx-tag">' + esc(SRC_LABEL[src] || '과목 퀴즈') + (n.r ? ' · 정화 완료' : '') + '</span>' +
      '</div>';
    if (isText) {
      var fbt = '';
      if (s.answered) {
        var okT = s.lastOk;
        fbt = '<div class="game-feedback ' + (okT ? 'ok' : 'bad') + '">' + (okT ? '정답! 몬스터를 정화했다.' : '오답! 정답은 「' + esc(n.txt) + '」') +
          (n.e ? '<span class="sol">' + esc(n.e) + '</span>' : '') + '</div>' +
          '<div class="next-row" style="margin-top:10px"><button class="primary-btn" id="wnNextBtn" type="button">오답 도감으로 돌아가기</button></div>';
      }
      area.innerHTML = head +
        '<div class="game-card-q">' +
          '<div class="q-meta-row"><span class="q-meta">' + esc(SRC_LABEL[src] || '') + (n.subj ? ' · ' + esc(n.subj) : '') + ' · 오답 ' + (n.n || 1) + '회</span></div>' +
          '<p class="game-q">' + esc(n.q) + '</p>' +
          (s.answered ? '' :
            '<div class="prof-input-row" style="margin-top:14px">' +
              '<input class="prof-input" id="wnAnsInput" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="정답 입력" aria-label="답 입력">' +
              '<button class="primary-btn" id="wnAnsBtn" type="button">제출</button>' +
            '</div>') +
          fbt +
        '</div>';
      $('wnExitBtn').addEventListener('click', exitWrongRunner);
      if (!s.answered) {
        $('wnAnsBtn').addEventListener('click', submitWrongText);
        var inp2 = $('wnAnsInput');
        inp2.addEventListener('keydown', function (e) { if (e.key === 'Enter') submitWrongText(); });
        try { inp2.focus(); } catch (e) {}
      } else {
        $('wnNextBtn').addEventListener('click', exitWrongRunner);
      }
      return;
    }
    if (isNumeric) {
      var fb = '';
      if (s.answered) {
        var ok = s.lastOk;
        fb = '<div class="game-feedback ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '정답! 몬스터를 정화했다.' : '오답! 정답은 ' + esc(fmtNum(n.ans)) + ' ' + esc(n.unit || '')) +
          '<span class="sol">' + esc(n.e) + '</span></div>' +
          '<div class="next-row" style="margin-top:10px"><button class="primary-btn" id="wnNextBtn" type="button">오답 도감으로 돌아가기</button></div>';
      }
      area.innerHTML = head +
        '<div class="game-card-q">' +
          '<div class="q-meta-row"><span class="q-meta">' + esc(SRC_LABEL[src] || '') + ' · 오답 ' + (n.n || 1) + '회</span></div>' +
          '<p class="game-q">' + esc(n.q) + '</p>' +
          (s.answered ? '' :
            '<div class="ans-input-row">' +
              '<input class="ans-input" id="wnAnsInput" type="text" inputmode="decimal" autocomplete="off" placeholder="숫자" aria-label="답 입력">' +
              '<span class="ans-unit">' + esc(n.unit || '') + '</span>' +
            '</div>' +
            '<div class="next-row" style="margin-top:10px"><button class="primary-btn" id="wnAnsBtn" type="button">제출</button></div>') +
          fb +
        '</div>';
      $('wnExitBtn').addEventListener('click', exitWrongRunner);
      if (!s.answered) {
        $('wnAnsBtn').addEventListener('click', submitWrongNumeric);
        var inp = $('wnAnsInput');
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submitWrongNumeric(); });
      } else {
        $('wnNextBtn').addEventListener('click', exitWrongRunner);
      }
      return;
    }
    // 객관식
    if (!s.order) s.order = orderFor('wn|' + s.uid, n);
    area.innerHTML = head + '<div id="wnQArea"></div>';
    var qArea = $('wnQArea');
    var nextLabel = s.answered ? '오답 도감으로 돌아가기' : '';
    qArea.innerHTML = buildQuestionHTML({ q: n.q, o: n.o, a: n.a, e: n.e, pt: n.pt }, s.order, s.answered, s.chosen,
      esc(SRC_LABEL[src] || '') + (n.subj ? ' · ' + esc(n.subj) : '') + ' · 오답 ' + (n.n || 1) + '회', null, nextLabel);
    $('wnExitBtn').addEventListener('click', exitWrongRunner);
    bindQuestionEvents(qArea, function (i) {
      if (s.answered) return;
      var okDisp = s.order[i] === n.a;
      s.answered = true;
      s.chosen = i;
      if (okDisp) {
        resolveWrongNote(s.uid, true);
        burstConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 34);
        showToast('오답 정화! ✦', 'good');
        SFX.play('heart');
      } else {
        writeWrongNote({ uid: n.uid, src: src, q: n.q, o: n.o, a: n.a, e: n.e, pt: n.pt, subj: n.subj, chap: n.chap }, false);
        profHammer();
      }
      recordAnswer(s.uid, okDisp, 10, 3);
      renderWrongRunner();
    }, function () {
      exitWrongRunner();
    });
    if (s.answered) {
      var exEl = $('qExplain');
      if (exEl && exEl.scrollIntoView) exEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function submitWrongNumeric() {
    var s = wrongSession;
    if (!s || s.answered) return;
    var n = s.note;
    var inp = $('wnAnsInput');
    if (!inp) return;
    var raw = String(inp.value || '').replace(/,/g, '').trim();
    if (raw === '') { shakeEl(inp); return; }
    var val = Number(raw);
    if (isNaN(val)) { shakeEl(inp); return; }
    var ok = Math.abs(val - n.ans) <= (n.tol != null ? n.tol : 0.01);
    s.answered = true;
    s.lastOk = ok;
    if (ok) {
      resolveWrongNote(s.uid, true);
      centerConfetti(34);
      showToast('오답 정화! ✦', 'good');
      SFX.play('heart');
    } else {
      writeWrongNote({ uid: n.uid, src: 'drug', q: n.q, ans: n.ans, tol: n.tol, unit: n.unit, e: n.e, pt: n.pt, subj: n.subj, chap: n.chap }, false);
      profHammer();
    }
    recordAnswer(s.uid, ok, 10, 3);
    renderWrongRunner();
  }

  function submitWrongText() {
    var s = wrongSession;
    if (!s || s.answered) return;
    var n = s.note;
    var inp = $('wnAnsInput');
    if (!inp) return;
    if (String(inp.value || '').trim() === '') { shakeEl(inp); return; }
    var ok = gradeProf({ a: n.txt, alt: n.alt || [], any: n.any || null }, inp.value);
    s.answered = true;
    s.lastOk = ok;
    if (ok) {
      resolveWrongNote(s.uid, true);
      centerConfetti(34);
      showToast('오답 정화! ✦', 'good');
      SFX.play('heart');
    } else {
      writeWrongNote({ uid: n.uid, src: 'prof', q: n.q, txt: n.txt, alt: n.alt, any: n.any, e: n.e, pt: n.pt, subj: n.subj, chap: n.chap }, false);
      profHammer();
    }
    recordAnswer(s.uid, ok, 10, 3);
    renderWrongRunner();
  }

  /* ================= 이벤트 연결 ================= */
  function init() {
    migrateWrongNotes();
    var syncRes = syncLegacyProgress();

    // 헤더 부제목·동적 카운트
    if ($('heroSub')) {
      $('heroSub').textContent = '국시 8과목 ' + QUIZ_INDEX.length + '문항 · 통합사례 ' + CASE_TOTAL + ' · 의학용어 ' + MT.length + ' · 술기 ' + SKILLS.length + ' · 약물 ' + DRUGS.length + ' · NANDA ' + DX.length + ' · 임상검사 ' + LAB_INDEX.length + ' · 암기카드 ' + TOOLS.flashcards.length + ' · 약물계산 ' + DRUG.length + ' · 교수님 단답 ' + PROF.length;
    }

    // 레트로 효과음 토글
    function paintSfxBtn() {
      var b = $('sfxBtn');
      if (!b) return;
      if (!SFX.supported()) { b.textContent = '♪ OFF'; b.classList.add('off'); b.disabled = true; return; }
      b.textContent = SFX.isOn() ? '♪ ON' : '♪ OFF';
      b.classList.toggle('off', !SFX.isOn());
    }
    if ($('sfxBtn')) {
      $('sfxBtn').addEventListener('click', function () { SFX.toggle(); paintSfxBtn(); });
      paintSfxBtn();
    }

    // 탭
    var tabBtns = document.querySelectorAll('#mainTabs .tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
      })(tabBtns[i]);
    }

    // 퀴즈
    $('subjGrid').addEventListener('click', function (e) {
      var b = e.target.closest('.subj-tile');
      if (b) openQuizSubject(b.getAttribute('data-subj'));
    });
    $('quizBackHome').addEventListener('click', function () {
      quizSel = { subjId: null, chapId: null };
      $('quizChapters').classList.add('hidden');
      $('quizHome').classList.remove('hidden');
      renderQuizHome();
    });
    $('chapterList').addEventListener('click', function (e) {
      var b = e.target.closest('.chap-row');
      if (!b) return;
      var subj = null, chap = null;
      for (var k = 0; k < QUIZ.length; k++) if (QUIZ[k].id === quizSel.subjId) subj = QUIZ[k];
      if (!subj) return;
      for (var j = 0; j < subj.chapters.length; j++) if (subj.chapters[j].id === b.getAttribute('data-chap')) chap = subj.chapters[j];
      if (chap) startQuizSession(subj, chap, false);
    });
    $('quizPromptLink').addEventListener('click', function () { saveQuizContext(); });

    // 통합 사례
    $('caseList').addEventListener('click', function (e) {
      var b = e.target.closest('.case-card');
      if (b) openCase(b.getAttribute('data-case'));
    });
    $('casePromptLink').addEventListener('click', function () {
      lsSet('req_case_context', JSON.stringify({ request: '새 다과목 통합 임상 사례형 문제 추가', at: nowISO() }));
    });

    // NANDA
    $('nandaDomainChips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b || b.disabled) return;
      nandaDomain = b.getAttribute('data-dom');
      nandaClass = 'all';
      if (nandaQuery) {
        nandaQuery = '';
        $('nandaSearch').value = '';
      }
      renderNandaDomainChips();
      renderNandaClassChips();
      renderNandaList();
    });
    $('nandaClassChips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b || b.disabled) return;
      nandaClass = b.getAttribute('data-cls');
      renderNandaClassChips();
      renderNandaList();
    });
    $('nandaSearch').addEventListener('input', function (e) {
      nandaQuery = e.target.value;
      if (nandaQuery.trim() && (nandaDomain !== 'all' || nandaClass !== 'all')) {
        nandaDomain = 'all';
        nandaClass = 'all';
        renderNandaDomainChips();
        renderNandaClassChips();
      }
      renderNandaList();
    });
    $('nandaList').addEventListener('click', function (e) {
      var b = e.target.closest('.dx-row');
      if (b) openDx(b.getAttribute('data-code'));
    });

    // 임상검사
    $('labCats').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b || b.disabled) return;
      labCat = b.getAttribute('data-cat');
      if (labQuery) {
        labQuery = '';
        $('labSearch').value = '';
      }
      renderLabCats();
      renderLabList();
    });
    $('labSearch').addEventListener('input', function (e) {
      labQuery = e.target.value;
      if (labQuery.trim() && labCat !== 'all') {
        labCat = 'all';
        renderLabCats();
      }
      renderLabList();
    });

    // 의학용어
    if ($('mtModeChips')) {
      $('mtModeChips').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b) return;
        mtMode = b.getAttribute('data-mt-mode');
        renderMtMode();
      });
    }
    if ($('mtSearch')) {
      $('mtSearch').addEventListener('input', function (e) {
        mtQuery = e.target.value;
        if (mtQuery.trim() && (mtSys !== 'all' || mtCat !== 'all' || mtFavOnly)) {
          mtSys = 'all'; mtCat = 'all'; mtFavOnly = false;
          renderMtSysChips(); renderMtCatChips(); renderMtFavChip();
        }
        renderMtList();
      });
    }
    if ($('mtSysChips')) {
      $('mtSysChips').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b || b.disabled) return;
        mtSys = b.getAttribute('data-sys');
        if (mtQuery) { mtQuery = ''; if ($('mtSearch')) $('mtSearch').value = ''; }
        renderMtSysChips(); renderMtList();
      });
    }
    if ($('mtCatChips')) {
      $('mtCatChips').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b || b.disabled) return;
        mtCat = b.getAttribute('data-cat');
        if (mtQuery) { mtQuery = ''; if ($('mtSearch')) $('mtSearch').value = ''; }
        renderMtCatChips(); renderMtList();
      });
    }
    if ($('mtFavChip')) {
      $('mtFavChip').addEventListener('click', function () {
        mtFavOnly = !mtFavOnly;
        if (mtQuery) { mtQuery = ''; if ($('mtSearch')) $('mtSearch').value = ''; }
        renderMtFavChip(); renderMtList();
      });
    }
    if ($('mtList')) {
      $('mtList').addEventListener('click', function (e) {
        var b = e.target.closest('.mt-star');
        if (!b) return;
        var card = b.closest('.mt-card');
        if (!card) return;
        var id = card.getAttribute('data-id');
        var next = !mtIsFav(id);
        if (next) lsSet(mtFavKey(id), '1'); else lsDel(mtFavKey(id));
        b.classList.toggle('on', next);
        b.setAttribute('aria-pressed', next ? 'true' : 'false');
        renderMtFavChip();
        if (mtFavOnly) renderMtList();
        SFX.play('select');
      });
    }

    // 핵심 술기·응급 대처
    if ($('skSearch')) {
      $('skSearch').addEventListener('input', function (e) {
        skQuery = e.target.value;
        if (skQuery.trim() && skCat !== 'all') { skCat = 'all'; renderSkCatChips(); }
        renderSkList();
      });
    }
    if ($('skCatChips')) {
      $('skCatChips').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b || b.disabled) return;
        skCat = b.getAttribute('data-cat');
        if (skQuery) { skQuery = ''; if ($('skSearch')) $('skSearch').value = ''; }
        renderSkCatChips(); renderSkList();
      });
    }

    // 약물·해독제·금기
    if ($('phViewChips')) {
      $('phViewChips').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b) return;
        phView = b.getAttribute('data-ph-view');
        renderPhViewChips(); renderPhArea();
      });
    }
    if ($('phSearch')) {
      $('phSearch').addEventListener('input', function (e) {
        phQuery = e.target.value;
        if (phQuery.trim() && phGroup !== 'all') { phGroup = 'all'; renderPhGroupChips(); }
        renderPhArea();
      });
    }
    if ($('phGroupChips')) {
      $('phGroupChips').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b || b.disabled) return;
        phGroup = b.getAttribute('data-group');
        if (phQuery) { phQuery = ''; if ($('phSearch')) $('phSearch').value = ''; }
        renderPhGroupChips(); renderPhArea();
      });
    }

    // 오답 도감
    $('wnFilterChips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      wnFilter = b.getAttribute('data-f');
      renderWrongHome();
    });
    if ($('wnViewRow')) {
      $('wnViewRow').addEventListener('click', function (e) {
        var b = e.target.closest('.chip');
        if (!b) return;
        wnView = b.getAttribute('data-view');
        try { SS.setItem('np_wn_view', wnView); } catch (err) {}
        renderWrongHome();
      });
    }
    $('wnList').addEventListener('click', function (e) {
      var mon = e.target.closest('.mon-card');
      if (mon) { openWrongRunner(mon.getAttribute('data-uid')); return; }
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      var card = b.closest('.wn-card');
      if (!card) return;
      var uid = card.getAttribute('data-uid');
      var act = b.getAttribute('data-act');
      if (act === 'solve') { openWrongRunner(uid); }
      else if (act === 'resolve') {
        var ex = getWrongNote(uid);
        if (!ex) return;
        resolveWrongNote(uid, !!!ex.r);
        renderWrongHome();
      } else if (act === 'del') {
        deleteWrongNote(uid);
        renderWrongHome();
      }
    });

    // 도트 간호사 진화 안내
    if ($('nurseRow')) $('nurseRow').addEventListener('click', openNurseSheet);
    if ($('nurseClose')) $('nurseClose').addEventListener('click', function () { closeSheet($('nurseSheet')); });
    if ($('nurseSheet')) $('nurseSheet').addEventListener('click', function (e) { if (e.target === $('nurseSheet')) closeSheet($('nurseSheet')); });

    // 오늘 목표 시트
    $('goalBtn').addEventListener('click', function () {
      checkGoalCoin();
      renderGoalOpts();
      openSheet($('goalSheet'));
    });
    $('goalClose').addEventListener('click', function () { closeSheet($('goalSheet')); });
    $('goalSheet').addEventListener('click', function (e) { if (e.target === $('goalSheet')) closeSheet($('goalSheet')); });
    $('goalOpts').addEventListener('click', function (e) {
      var b = e.target.closest('.goal-opt');
      if (!b) return;
      lsSet('np_goal', b.getAttribute('data-v'));
      updateHeader(false);
      renderGoalOpts();
      closeSheet($('goalSheet'));
      showToast('오늘 목표 ' + getGoal() + '문항으로 설정', 'good');
    });

    // 시트
    $('dxClose').addEventListener('click', function () { closeSheet($('dxSheet')); });
    $('toolsClose').addEventListener('click', function () { closeSheet($('toolsSheet')); });
    ['dxSheet', 'toolsSheet'].forEach(function (id) {
      $(id).addEventListener('click', function (e) {
        if (e.target === $(id)) closeSheet($(id));
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        ['dxSheet', 'toolsSheet', 'goalSheet', 'nurseSheet'].forEach(function (id) {
          var el = $(id);
          if (el && !el.classList.contains('hidden')) closeSheet(el);
        });
      }
    });

    // 실습 도구
    $('openToolsBtn').addEventListener('click', function () {
      openSheet($('toolsSheet'));
      renderToolArea();
    });
    $('toolTabs').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      toolTab = b.getAttribute('data-tool');
      if (toolTab !== 'timer') stopFocusTimer();
      var chips = $('toolTabs').querySelectorAll('.chip');
      for (var k = 0; k < chips.length; k++) chips[k].classList.toggle('active', chips[k] === b);
      renderToolArea();
    });

    // 초기 렌더
    renderQuizHome();
    renderCaseHome();
    renderNandaDomainChips();
    renderNandaClassChips();
    renderNandaList();
    renderLabCats();
    renderLabList();
    renderGameHome();
    renderWrongHome();
    updateHeader(false);
    switchTab(activeTab);
    if (syncRes) setTimeout(function () { showToast('기존 진도 동기화! +' + syncRes.exp + ' EXP · ' + syncRes.count + '문항', 'good'); }, 350);
    setTimeout(function () { checkBadges(); }, syncRes ? 1900 : 400);
  }

  function renderGoalOpts() {
    var cur = getGoal();
    var opts = [10, 20, 30, 50];
    $('goalOpts').innerHTML = opts.map(function (v) {
      return '<button class="goal-opt' + (v === cur ? ' active' : '') + '" type="button" data-v="' + v + '">' + v + '문항</button>';
    }).join('');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
