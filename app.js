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
      else if (name === 'capsule') { for (var ci = 0; ci < 6; ci++) beep(200 + ci * 30 + Math.random() * 40, ci * 0.09, 0.06, 'square', 0.035); beep(660, 0.7, 0.12, 'square', 0.05); beep(880, 0.82, 0.2, 'square', 0.05); }
      else if (name === 'j_common') { beep(440, 0, 0.06, 'square', 0.04); }
      else if (name === 'j_rare') { beep(523, 0, 0.06, 'square', 0.045); beep(784, 0.07, 0.1, 'square', 0.045); }
      else if (name === 'j_epic') { beep(523, 0, 0.06, 'square', 0.05); beep(659, 0.07, 0.06, 'square', 0.05); beep(784, 0.14, 0.06, 'square', 0.05); beep(1047, 0.21, 0.16, 'square', 0.055); }
      else if (name === 'j_legend') { [523, 659, 784, 987, 1047, 1319].forEach(function (f, i) { beep(f, i * 0.07, 0.07, 'square', 0.055); }); beep(1568, 0.44, 0.3, 'triangle', 0.06); }
      else if (name === 'j_mythic') { [523, 659, 784, 1047, 1319, 1568, 2093].forEach(function (f, i) { beep(f, i * 0.06, 0.08, 'square', 0.06); }); beep(1047, 0.48, 0.18, 'square', 0.065); beep(1319, 0.66, 0.18, 'square', 0.065); beep(1568, 0.84, 0.5, 'triangle', 0.07); }
      else if (name === 'pity') { beep(988, 0, 0.07, 'square', 0.055); beep(1319, 0.08, 0.09, 'square', 0.055); beep(1760, 0.17, 0.22, 'triangle', 0.06); }
      else if (name === 'harp') { [523, 587, 659, 784, 880, 1047, 1175, 1319].forEach(function (f, i) { beep(f, i * 0.045, 0.12, 'triangle', 0.045); }); }
      else if (name === 'dance') { [262, 330, 392, 330, 262, 330, 392, 523].forEach(function (f, i) { beep(f, i * 0.1, 0.09, 'square', 0.045); }); }
      else if (name === 'rainbow') { [523, 659, 784, 1047, 1319, 1047, 784, 659, 523, 659, 784, 1047].forEach(function (f, i) { beep(f, i * 0.07, 0.09, 'triangle', 0.05); }); }
      else if (name === 'milestone') { beep(660, 0, 0.07, 'square', 0.05); beep(990, 0.07, 0.07, 'square', 0.05); beep(1320, 0.14, 0.14, 'square', 0.055); }
      else if (name === 'coin') { beep(988, 0, 0.05, 'square', 0.045); beep(1319, 0.05, 0.12, 'square', 0.05); }
      else if (name === 'sigh') { beep(196, 0, 0.3, 'triangle', 0.05, 120); }
      else if (name === 'heartBig') { [784, 988, 1175, 1568].forEach(function (f, i) { beep(f, i * 0.07, 0.14, 'triangle', 0.055); }); }
    }
    function toggle() { on = !on; lsSet('np_sfx', on ? 'on' : 'off'); if (on) play('select'); return on; }
    return { play: play, toggle: toggle, isOn: function () { return on; }, supported: function () { return supported; } };
  })();

  /* ================= 8비트 BGM 루프 (게임 탭 전용 · 기본 OFF) ================= */
  var BGM = (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    var supported = !!AC;
    var ctx = null, timer = null, step = 0;
    var on = lsGet('np_bgm') === 'on';
    var melody = [523, 0, 659, 784, 659, 0, 587, 523, 440, 0, 523, 659, 587, 0, 440, 392,
                  523, 0, 659, 784, 880, 784, 659, 523, 587, 523, 440, 392, 440, 0, 523, 0];
    var bass = [131, 0, 131, 0, 110, 0, 110, 0, 98, 0, 98, 0, 110, 0, 110, 0,
                131, 0, 131, 0, 110, 0, 110, 0, 98, 0, 98, 0, 110, 0, 110, 0];
    function ensure() {
      if (!supported) return null;
      if (!ctx) { try { ctx = new AC(); } catch (e) { supported = false; return null; } }
      if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      return ctx;
    }
    function tone(c, freq, t, dur, type, vol) {
      if (!freq) return;
      try {
        var o = c.createOscillator(), g = c.createGain();
        o.type = type || 'square';
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + dur + 0.02);
      } catch (e) {}
    }
    function playStep() {
      var c = ensure(); if (!c) return;
      var t = c.currentTime + 0.02;
      tone(c, melody[step % melody.length], t, 0.19, 'square', 0.022);
      if (step % 2 === 0) tone(c, bass[Math.floor(step / 2) % bass.length], t, 0.3, 'triangle', 0.035);
      step++;
    }
    function start() { if (!supported || timer) return; ensure(); step = 0; playStep(); timer = setInterval(playStep, 220); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function toggle() { on = !on; lsSet('np_bgm', on ? 'on' : 'off'); if (on) { if (activeTab === 'games') start(); } else stop(); SFX.play('select'); return on; }
    function sync(tab) { if (on && tab === 'games') start(); else stop(); }
    return { toggle: toggle, isOn: function () { return on; }, supported: function () { return supported; }, sync: sync, start: start, stop: stop };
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
  /* ===== 확장 스프라이트 (진화 15단계 · 가챠 파츠 · 신규 게임 아이콘) ===== */
  var PIX_EXT = {
    nurse_a1: ["....KKKKKKKK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHSSSSSSHHK..", "..KHSSSSSSSSHK..", "..KSSKKSSKKSSK..", "..KSSSSSSSSSSK..", "..KSSSSKKSSSSK..", "...KSSSSSSSSK...", "....KKSSSSKK....", "..KNNWWWWWWNNK..", "..KNNWTTWWNNKK..", "..KBNNNNNNNNBK..", "..KBNYYNNNNNBK..", "..KBNNNNNNNNBK..", "...KNNNNNNNNK...", "....KNNNNNNK....", "....KNNKKNNK....", "....KNNK..KNNK..", "....KWWK..KWWK.."],
    nurse_a2: ["....KKKKKKKK....", "...KUUUUUUUUK...", "..KUUUUUUUUUUK..", "..KUUSSSSSSSUK..", "..KUSKKSSKKSUK..", "..KUSGGSSGGSUK..", "..KUSSSSSSSSUK..", "..KUSSSKKSSSUK..", "...KUSSSSSSUK...", "....KKSSSSKK....", "...KWWWWWWWWK...", "..KWWCWWWWCWWK..", "..KWWWWWWWWWWK..", "..KWWWWCCWWWWK..", "..KWWWWWWWWWWK..", "...KWWWWWWWWK...", "....KWWWWWWK....", "....KNNKKNNK....", "....KNNK..KNNK..", "....KWWK..KWWK.."],
    nurse_a3: ["....KKKKKKKK....", "...KUUUUUUUUK...", "..KUUUUUUUUUUK..", "..KUUSSSSSSSUK..", "..KUSKKSSKKSUK..", "..KUSSSSSSSSUK..", "..KUSSSSSSSSUK..", "..KUSSSKKSSSUK..", "...KUSSSSSSUK...", "....KKSSSSKK....", "..KMMMMMMMMMMK..", "..KMMMMMMMMMMK..", "..KMMMGGGGMMMMK.", "..KMMMGYYGMMMMK.", "..KMMMGGGGMMMMK.", "...KMMMMMMMMK...", "....KMMMMMMK....", "....KMMKKMMK....", "....KMMK..KMMK..", "...KWWK..KWWK..."],
    nurse_a4: ["....KKKKKKKK....", "...KUUUUUUUUK...", "..KUUUUUUUUUUK..", "..KUUSSSSSSSUK..", "..KUSSSSSSSSUK..", "..KUSKKSSKKSUK..", "..KUSSSSSSSSUK..", "..KUSSSKKSSSUK..", "...KUSSSSSSUK...", "....KKSSSSKK....", "...KMMMMMMMMK...", "..KMMMMMMMMMMK..", "..KMMCCMMMMMMK..", "..KMMCCMMMCCMK..", "..KMCCMMMMCMMK..", "...KMMMMMMMMK...", "....KMMMMMMK....", "....KMMKKMMK....", "....KMMK..KMMK..", "...KWWK..KWWK..."],
    nurse_a5: ["....KKKKKKKK....", "...KUUUUUUUUK...", "..KUUUUUUUUUUK..", "..KUUSSSSSSSUK..", "..KUSSSSSSSSUK..", "..KUSKKSSKKSUK..", "..KUSSSSSSSSUK..", "..KUSSSKKSSSUK..", "...KUSSSSSSUK...", "....KKSSSSKK....", "...KQQQQQQQQK...", "..KQQQQQQQQQQK..", "..KBYYBQQQQWWK..", "..KBYYBQQQQWBK..", "..KBBBBQQQQWWK..", "...KQQQQQQQQK...", "....KQQQQQQK....", "....KNNKKNNK....", "....KNNK..KNNK..", "....KWWK..KWWK.."],
    nurse6: ["....KKKKKKKK....", "...KUUUUUUUUK...", "..KUUUUUUUUUUK..", "..KUUSSSSSSSUK..", "..KUSKKSSKKSUK..", "..KUSSSSSSSSUK..", "..KUSSSSSSSSUK..", "..KUSSSKKSSSUK..", "...KUSSSSSSUK...", "....KKSSSSKK....", "...KVVVVVVVVK...", "..KVVVVVVVVVVK..", "..KYYVVVVVVWWK..", "..KYYVVVVVVWWK..", "..KYYVVVVVVWWK..", "...KVVVVVVVVK...", "....KVVVVVVK....", "....KVVKKVVK....", "....KVVK..KVVK..", "...KGGK..KGGK..."],
    nurse7: ["....KKKKKKKK....", "...KUUUUUUUUK...", "..KUUUUUUUUUUK..", "..KUUSSSSSSSUK..", "..KUSKKSSKKSUK..", "..KUSSSSSSSSUK..", "..KUSSSSSSSSUK..", "..KUSSSKKSSSUK..", "...KUSSSSSSUK...", "....KKSSSSKK....", "...KDDWWWWDDK...", "..KDDDWTWWDDDK..", "..KDDDWTWWDDCK..", "..KDDDWTWWDCCK..", "..KDDDWTWDDDDK..", "...KDDDDDDDDK...", "....KDDDDDDK....", "....KDDKKDDK....", "....KDDK..KDDK..", "....KGGK..KGGK.."],
    nurse8: ["....KKKKKKKK....", "...KHHHHHHHHK...", "..KHHHHHHHHHHK..", "..KHHSSSSSSHHK..", "..KHSSSSSSSSHK..", "..KSSKKSSKKSSK..", "..KSSSSSSSSSSK..", "..KSSSSKKSSSSK..", "...KSSSSSSSSK...", "....KKSSSSKK....", "...KWWWWWWWWK...", "..KWWWWWWWWWWK..", "..KWWWYYWWWWWK..", "..KWWWYYWWWWWK..", "..KWWWWWWWWWWK..", "...KWWWWWWWWK...", "....KWWWWWWK....", "....KNNKKNNK....", "....KNNK..KNNK..", "....KGGK..KGGK.."],
    nurse9: ["...KKKKKKKKKK...", "..KNNNNNNNNNNK..", "...KKNNNNNNKK...", "..KHHSSSSSSHHK..", "..KHSSSSSSSSHK..", "..KSSGGSSGGSSK..", "..KSSSSSSSSSSK..", "..KSSSSKKSSSSK..", "...KSSSSSSSSK...", "....KKSSSSKK....", "...KWWWWWWWWK...", "..KWWWWWWWWWWK..", "..KWWBYYBWWWWK..", "..KWWBBBBWWWWK..", "..KWWBYYBWWWWK..", "...KWWWWWWWWK...", "....KWWWWWWK....", "....KNNKKNNK....", "....KNNK..KNNK..", "....KGGK..KGGK.."],
    nurse10: ["...KKKKKKKKKK...", "..KDDDDDDDDDDK..", "...KKDDDDDDKK...", "..KHHSSSSSSHHK..", "..KHSSSSSSSSHK..", "..KSSKKSSKKSSK..", "..KSSSSSSSSSSK..", "..KSSSSKKSSSSK..", "...KSSSSSSSSK...", "....KKSSSSKK....", "...KDDDDDDDDK...", "..KDDDDDDDDDDK..", "..KDDYYDDDDWWK..", "..KDDYYDDDDWWK..", "..KDDDDDDDDDDK..", "...KDDDDDDDDK...", "....KDDDDDDK....", "....KDDKKDDK....", "....KDDK..KDDK..", "....KGGK..KGGK.."],
    nurse11: ["....KKKKKKKK....", "...KWWWWWWWWK...", "..KWWWWWWWWWWK..", "..KWWSSSSSSWWK..", "..KUUUSSSSUUUK..", "..KUSKKSSKKSUK..", "..KUSSSSSSSSUK..", "..KUSSSKKSSSUK..", "...KUSSSSSSUK...", "....KKSSSSKK....", "...KDDDDDDDDK...", "..KDDWWWWWWDDK..", "..KDWWWWWWWWCK..", "..KDWWWWWWWWYK..", "..KDWWWWWWWWLK..", "..KDDWWWWWWDDK..", "..KDDDDDDDDDDK..", "..KDDDDDDDDDDK..", ".KDDDDDDDDDDDDK.", "..KKKKKKKKKKKK.."],
    cap_santa: [".....KKKKKKK....", "...KKRRRRRRRKK..", "..KRRRRRRRRRRK..", ".KRRRRRRRRRRRRK.", ".KKKKKKKKKKKKKK.", ".KWWWWWWWWWWWWK."],
    cap_jokduri: ["....KKKKKKKK....", "...KYYKKKKYYK...", "..KYYYYYYYYYYK..", "..KKKKKKKKKKKK..", "...KYYKKKKYYK...", "....KKKKKKKK...."],
    cap_space: ["....KKKKKKKK....", "...KWWWWWWWWK...", "..KWWCCCCCCWWK..", "..KWCCWWWWCCWK..", "..KWWCCCCCCWWK..", "...KWWWWWWWWK...", "....KKKKKKKK...."],
    cap_chef: ["....KKKKKKKK....", "..KKWWWWWWWWKK..", ".KWWWWWWWWWWWWK.", ".KWWWWWWWWWWWWK.", "..KKKKKKKKKKKK..", "...KWWWWWWWWK..."],
    cap_pirate: ["....KKKKKKKK....", "..KKKKKKKKKKKK..", ".KKWWKKKKKKWWKK.", ".KKKWKKWWKKWKKK.", "..KKKKKKKKKKKK.."],
    cap_halo: ["...KKKKKKKKKK...", "..KYYLLLLLLYYK..", "...KKKKKKKKKK..."],
    gown_white: ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "...KWWWWWWWWK...", "..KWWKWWWWKWWK..", "..KWWWWKKWWWWK..", "..KWWWWWWWWWWK..", "..KWWWWYYWWWWK..", "..KWWWWWWWWWWK..", "...KWWWWWWWWK...", "....KWWWWWWK....", "................", "................"],
    gown_mint: ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "...KMMMMMMMMK...", "..KMMKMMMMKMMK..", "..KMMMMKKMMMMK..", "..KMMMMMMMMMMK..", "..KMMMMYYMMMMK..", "..KMMMMMMMMMMK..", "...KMMMMMMMMK...", "....KMMMMMMK....", "................", "................"],
    gown_pink: ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "...KPPPPPPPPK...", "..KPPKPPPPKPPK..", "..KPPPPKKPPPPK..", "..KPPPPPPPPPPK..", "..KPPPPYYPPPPK..", "..KPPPPPPPPPPK..", "...KPPPPPPPPK...", "....KPPPPPPK....", "................", "................"],
    gown_navy: ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "...KNNNNNNNNK...", "..KNNKNNNNKNNK..", "..KNNNNKKNNNNK..", "..KNNNNNNNNNNK..", "..KNNNNYYNNNNK..", "..KNNNNNNNNNNK..", "...KNNNNNNNNK...", "....KNNNNNNK....", "................", "................"],
    gown_hanbok: ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "...KPPPPPPPPK...", "..KPPKPPPPKPPK..", "..KPPPPKKPPPPK..", "..KPPPYYYYPPPK..", "..KPPPPPPPPPPK..", "..KPPPPPPPPPPK..", ".KPPPPPPPPPPPPK.", ".KPPPPPPPPPPPPK.", ".KPPPPPPYYYYPPK.", "..KKKKKKKKKKKK.."],
    gown_astro: ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "...KCCCCCCCCK...", "..KCWWWWWWWWCK..", "..KCWWKKKKWWCK..", "..KCWWWCCWWWCK..", "..KCWWCCCCWWCK..", "...KCWWWWWWCK...", "....KCCCCCCK....", "....KCCKKCCK....", "....KCCK..KCCK..", "....KGGK..KGGK.."],
    gown_detective: ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "...KBBBBBBBBK...", "..KBBKBBBBKBBK..", "..KBBBBKKBBBBK..", "..KBBBYYYYBBBK..", "..KBBBBBBBBBBK..", "..KBBBBBBBBBBK..", "...KBBBBBBBBK...", "...KBBBBBBBBK...", "....KBBKKBBK....", "....KGGK.KGGK..."],
    gown_idol: ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "...KQQYYYYQQK...", "..KQQPPQQPPQQK..", "..KQQPPQQPPQQK..", "..KQQQYYYYQQQK..", "..KQQPPYYPPQQK..", "..KQQPPPPPPQQK..", "...KQQPPPPQQK...", "...KQQPPPPQQK...", "..KQQPPYYPPQQK..", "..KKKKKKKKKKKK.."],
    pet_chick: ["...KKKK...", "..KYYYYK..", ".KYYYKYYK.", ".KYKYYKYK.", "KYYYOOYYYK", "KYYYOOYYYK", ".KYYYYYYK.", "..KYYYYK..", "...KOOK...", "..KO..OK.."],
    pet_hamster: [".KK....KK.", "KBBK..KBBK", "KBBBBBBBBK", "KBKBBBBKBK", "KBBBBBBBBK", "KBBPKKBBBK", ".KBBWWBBK.", "..KBBBBK..", "..KBKKBK..", "..KK..KK.."],
    pet_penguin: ["...KKKK...", "..KNNNNK..", ".KNWWWWNK.", ".KNWKWKWNK", ".KNWWWWWNK", ".KNWWWWWNK", ".KNNNWWNNK", "..KNNNNK..", "..KYYYYK..", "..KK..KK.."],
    pet_axolotl: ["K.K....K.K", "KPPK..KPPK", ".KPPPPPPK.", "KPKPPPPKPK", "KPPPPPPPPK", "KPPKKKKPPK", ".KPPPPPPK.", "..KPPPPK..", "..KPKKPK..", "..KK..KK.."],
    pet_dragon: ["K........K", "KK.K..K.KK", "KMMKKKKMMK", "KMMYMMYMMK", "KMMMMMMMMK", "KMMMKKMMMK", ".KMMMMMMK.", "..KMMMMK..", "..KYKKYK..", "..KK..KK.."],
    pet_phoenix: ["....KK....", "..KKOOKK..", ".KOYOOYOK.", "KOYOOOOYOK", "KOOYKKYOOK", ".KOOOOOOK.", "..KOYYOK..", "...KOOK...", "..KR..RK..", ".KR....RK."],
    tool_syringe: [".....CC...", "....CC....", "...CC.....", "..CC......", ".CC.......", "KKKK......", "KWWK......", "KWWK......", "KWWK......", "KPPK......", "KPPK......", "KKKK......"],
    tool_hammer: [".KKKKK....", "KRRRRRK...", "KRRRRRK...", ".KKKKK....", "...KK.....", "...BB.....", "...BB.....", "...BB.....", "...BB.....", "...BB.....", "...BB.....", "...KK....."],
    tool_ivpole: ["....KK....", "...KWWK...", "..KCCCCK..", "...KKKK...", "....KK....", "....YY....", "....YY....", "....YY....", "....YY....", "....YY....", "....YY....", "...KKKK..."],
    tool_chart: ["KKKKKKKKKK", "KYYYYYYYYK", ".KYYYYYYK.", ".KYYKKYYK.", ".KYYKKYYK.", ".KYYYYYYK.", "..KYYYYK..", "..KYYYYK..", "...KYYK...", "...KYYK...", "....KK....", ".........."],
    eff_iv: ["..KKKK..", ".KWWCCK.", ".KWWCCK.", "..KCCK..", "...KK...", "...YY...", "...YY...", "...YY...", "...YY...", "...YY...", "..KKKK.."],
    eff_mug: ["..KKKK..", ".KBBBBK.", ".KWWWWK.", "..KWWK..", "..KWWK..", ".KWWWWKK", ".KWWWWK.", "..KKKK.."],
    eff_chart: ["KKKKKKKK", "KYYYYYYK", "KYKKKKYK", "KYYKKYYK", "KYYYYYYK", "KYKKKKYK", "KYYYYYYK", ".KKKKKK.", "..KYYK..", "..KYYK.."],
    eff_bolt: ["...KK...", "..KYYK..", "..KYK...", ".KYYYK..", ".KYYK...", "KYYYYKK.", "..KYYK..", "..KYK...", ".KYK....", ".KK....."],
    steth_rainbow: ["...KKK....KKK...", "....KRRK.KYYK...", ".....KRRKYYK....", "......KGGK......", ".......KK.......", ".......KK.......", "......KWWK......", "......KWCK......"],
    steth_galaxy: ["...KKK....KKK...", "....KQQK.KQQK...", ".....KQQKQQK....", "......KWWK......", ".......KK.......", ".......KK.......", "......KQQK......", "......KQCK......"],
    steth_dragon: ["...KKK....KKK...", "....KYYK.KYYK...", ".....KYYKYYK....", "......KGGK......", ".......KK.......", ".......KK.......", "......KYYK......", "......KYCK......"],
    icon_ecg: ["KKKKKKKKKK", "KGGGGGGGGK", "KGGGCCGGGK", "KGGCCCCGGK", "KGGCGGCGGK", "KGGGCCGGGK", "KGGGGGGGGK", "KGGGGGGGGK", "KKKKKKKKKK", ".........."],
    icon_memory: ["KKKK.KKKK.", "KPPK.KCCK.", "KPPK.KCCK.", "KKKK.KKKK.", "..........", "KKKK.KKKK.", "KYYK.KMMK.", "KYYK.KMMK.", "KKKK.KKKK.", ".........."],
    icon_triage: ["KKKKKKKKKK", "KWWWWWWWWK", "KWRRRWWWWK", "KWRRRWWWWK", "KWWWWWWWWK", "KWWWWWWWWK", "KWWWWWWWWK", "KWWWWWWWWK", "KKKKKKKKKK", ".........."],
    icon_anatomy: ["...KKKK...", "..KSSSSK..", "...KKKK...", "..KCCCCK..", ".KCCCCCCK.", "..KCCCCK..", "..KCCCCK..", "..KCCCCK..", "..KC..CK..", "..KK..KK.."],
    icon_relay: ["KKKKKKKKKK", "KGGGGGGGGK", "KGKKKKKKGK", "KGGGGGGGGK", "KGKKGKKGKK", "KGKKGKKGKK", "KGKKGKKGKK", "KGKKGKKGKK", "KKKKKKKKKK", ".........."],
  };
  for (var _pk in PIX_EXT) if (Object.prototype.hasOwnProperty.call(PIX_EXT, _pk)) PIX[_pk] = PIX_EXT[_pk];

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
    { idx: 1, min: 1, spr: 'nurse_a1', name: '간호학과 지망생', title: '꿈나무', quote: '간호사가 될 거야!', desc: '교복과 책가방을 멘 꿈나무' },
    { idx: 2, min: 2, spr: 'nurse_a2', name: '간호학생 1학년', title: '해부학 입문', quote: '뼈 이름은 다 외웠어!', desc: '실험복을 입은 해부학 입문자' },
    { idx: 3, min: 3, spr: 'nurse_a3', name: '간호학생 2학년', title: '기본간호 실습생', quote: '혈압계는 내 친구야', desc: '실습복과 혈압계를 든 기본간호 실습생' },
    { idx: 4, min: 4, spr: 'nurse_a4', name: '간호학생 3학년', title: '병동 실습생', quote: '병동 실습 나갔다!', desc: '실습복에 청진기를 멘 병동 실습생' },
    { idx: 5, min: 5, spr: 'nurse_a5', name: '간호학생 4학년', title: '국시 준비생', quote: '문제집과 커피가 내 무기야', desc: '문제집과 커피를 든 국시 준비생' },
    { idx: 6, min: 6, spr: 'nurse2', name: '신규간호사', title: '프리셉티 졸업', quote: '프리셉티 졸업했어! 이제 진짜 간호사야', desc: '흰 유니폼과 적십자 캡, 주사기를 든 첫 간호사' },
    { idx: 7, min: 7, spr: 'nurse3', name: '주임간호사', title: '병동 해결사', quote: '이 병동 문제는 내가 알아', desc: '청록 유니폼에 손전등과 메모지를 든 베테랑' },
    { idx: 8, min: 8, spr: 'nurse6', name: '책임간호사', title: '야간 근무 마스터', quote: '야간 당직은 내가 지킨다', desc: '손전등과 차트를 든 야간 근무 마스터' },
    { idx: 9, min: 9, spr: 'nurse4', name: '수간호사', title: '병동의 지배자', quote: '병동은 내가 지배한다', desc: '남색 스트라이프 캡과 청진기, 차트를 든 병동 리더' },
    { idx: 10, min: 10, spr: 'nurse7', name: '간호과장', title: '운영의 달인', quote: '병동 운영은 계획대로다', desc: '정장과 태블릿을 든 운영의 달인' },
    { idx: 11, min: 11, spr: 'nurse8', name: '간호부장', title: '병원 수호자', quote: '병원의 기준은 내가 세운다', desc: '흰 가운과 금빛 명패를 단 병원 수호자' },
    { idx: 12, min: 12, spr: 'nurse9', name: '간호학 교수', title: '지식 전파자', quote: '오늘도 한 문제 풀어라', desc: '학사모와 책을 든 지식 전파자' },
    { idx: 13, min: 13, spr: 'nurse10', name: '석학', title: '논문 마스터', quote: '근거중심간호가 답이다', desc: '졸업모자와 논문을 든 석학' },
    { idx: 14, min: 14, spr: 'nurse5', name: '간호의 신', title: '나이팅게일의 후예', quote: '환자가 먼저다', desc: '흰 가운과 후광, 날개를 펼친 간호의 신' },
    { idx: 15, min: 15, spr: 'nurse11', name: '나이팅게일', title: '등불을 든 여인', quote: '등불을 들고 모두의 곁으로 간다', desc: '등불과 빅토리아 드레스를 갖춘 최종 진화' }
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
    el.className = 'evo-toast' + (t.idx >= 14 ? ' divine' : '');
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
        setTimeout(function () {
          showEvoToast(t); centerConfetti(60);
          if (t.idx >= 15) { SFX.play('harp'); if (typeof fireworksShow === 'function') fireworksShow(6); }
          else SFX.play('level');
        }, 350);
      }
    }
  }
  /* ================= 간호사 도트 가챠 · 5등급 대확장 · 도감(61종) ================= */
  var GACHA_TIERS = {
    1: { key: 'common', label: '일반', col: '#c3bdf3', rate: 60, refund: 1, cls: 't1' },
    2: { key: 'rare', label: '희귀', col: '#3ae8ff', rate: 25, refund: 2, cls: 't2' },
    3: { key: 'epic', label: '에픽', col: '#b191ff', rate: 11, refund: 5, cls: 't3' },
    4: { key: 'legendary', label: '전설', col: '#ffd93d', rate: 3.5, refund: 15, cls: 't4' },
    5: { key: 'mythic', label: '신화', col: '#ff5fa2', rate: 0.5, refund: 40, cls: 't5' }
  };
  var GACHA_ITEMS = [
    /* --- 청진기 9 (기존 3 + 신규 6) --- */
    { id: 'steth_red', cat: 'steth', name: '빨강 청진기', col: '#ff6272', tier: 1, desc: '심장 소리를 듣는 빨간 청진기' },
    { id: 'steth_mint', cat: 'steth', name: '민트 청진기', col: '#5cf28f', tier: 1, desc: '민트빛 청진기' },
    { id: 'steth_gold', cat: 'steth', name: '금색 청진기', col: '#ffd93d', tier: 1, desc: '반짝이는 금색 청진기' },
    { id: 'steth_blue', cat: 'steth', name: '하늘 청진기', col: '#3ae8ff', tier: 1, desc: '하늘빛 청진기' },
    { id: 'steth_pink', cat: 'steth', name: '핑크 청진기', col: '#ff5fa2', tier: 1, desc: '핑크빛 청진기' },
    { id: 'steth_violet', cat: 'steth', name: '보라 청진기', col: '#b191ff', tier: 2, desc: '희귀 보라 청진기' },
    { id: 'steth_rainbow', cat: 'steth', name: '무지개 청진기', spr: 'steth_rainbow', tier: 3, desc: '에픽 무지개 청진기' },
    { id: 'steth_galaxy', cat: 'steth', name: '은하 청진기', spr: 'steth_galaxy', tier: 4, desc: '전설 — 별가루가 흐르는 은하 청진기', flavor: '심장 소리가 우주 같아' },
    { id: 'steth_dragon', cat: 'steth', name: '황금 드래곤 청진기', spr: 'steth_dragon', tier: 5, desc: '신화 — 황금빛 용의 기운이 깃든 청진기' },
    /* --- 캡·모자 10 (기존 3 + 신규 7) --- */
    { id: 'cap_ribbon', cat: 'cap', name: '리본 캡', spr: 'cap_ribbon', tier: 1, desc: '분홍 리본이 달린 흰 캡' },
    { id: 'cap_star', cat: 'cap', name: '별 캡', spr: 'cap_star', tier: 1, desc: '금별이 박힌 남색 캡' },
    { id: 'cap_crown', cat: 'cap', name: '왕관 캡', spr: 'cap_crown', tier: 2, desc: '왕관 모양 캡' },
    { id: 'cap_grad', cat: 'cap', name: '학사모', spr: 'grad_cap', tier: 2, desc: '졸업의 학사모' },
    { id: 'cap_santa', cat: 'cap', name: '산타 모자', spr: 'cap_santa', tier: 2, desc: '겨울 한정 산타 모자' },
    { id: 'cap_chef', cat: 'cap', name: '요리사 모자', spr: 'cap_chef', tier: 2, desc: '폭신한 요리사 모자' },
    { id: 'cap_jokduri', cat: 'cap', name: '한복 족두리', spr: 'cap_jokduri', tier: 3, desc: '에픽 — 금빛 족두리' },
    { id: 'cap_space', cat: 'cap', name: '우주 헬멧', spr: 'cap_space', tier: 3, desc: '에픽 — 반짝이는 우주 헬멧' },
    { id: 'cap_pirate', cat: 'cap', name: '해적 모자', spr: 'cap_pirate', tier: 3, desc: '에픽 — 해골 문양 해적 두건' },
    { id: 'cap_halo', cat: 'cap', name: '천사 후광모', spr: 'cap_halo', tier: 4, desc: '전설 — 머리 위에 뜬 황금 후광' },
    /* --- 가운·유니폼 8 (신규) --- */
    { id: 'gown_white', cat: 'gown', name: '흰 가운', spr: 'gown_white', tier: 1, desc: '단정한 흰 가운' },
    { id: 'gown_mint', cat: 'gown', name: '민트 스크럽', spr: 'gown_mint', tier: 1, desc: '병동 기본 민트 스크럽' },
    { id: 'gown_pink', cat: 'gown', name: '핑크 스크럽', spr: 'gown_pink', tier: 1, desc: '소아병동 인기 핑크 스크럽' },
    { id: 'gown_navy', cat: 'gown', name: '네이비 간호복', spr: 'gown_navy', tier: 2, desc: '희귀 네이비 간호복' },
    { id: 'gown_hanbok', cat: 'gown', name: '한복 간호사', spr: 'gown_hanbok', tier: 3, desc: '에픽 — 새해 한복 간호사', flavor: '명절에도 병동을 지킨다' },
    { id: 'gown_astro', cat: 'gown', name: '우주복', spr: 'gown_astro', tier: 3, desc: '에픽 — 우주 정거장용 우주복' },
    { id: 'gown_detective', cat: 'gown', name: '탐정 코트', spr: 'gown_detective', tier: 3, desc: '에픽 — 사건을 해결하는 탐정 코트' },
    { id: 'gown_idol', cat: 'gown', name: '아이돌 무대 의상', spr: 'gown_idol', tier: 4, desc: '전설 — 무대 위에서 반짝이는 의상' },
    /* --- 도트 펫 9 (기존 3 + 신규 6) --- */
    { id: 'pet_cat', cat: 'pet', name: '고양이 펫', spr: 'pet_cat', tier: 1, desc: '병동을 순찰하는 고양이' },
    { id: 'pet_dog', cat: 'pet', name: '강아지 펫', spr: 'pet_dog', tier: 1, desc: '충직한 강아지 펫' },
    { id: 'pet_owl', cat: 'pet', name: '부엉이 펫', spr: 'pet_owl', tier: 1, desc: '밤샘 공부를 지켜보는 부엉이' },
    { id: 'pet_chick', cat: 'pet', name: '병아리 펫', spr: 'pet_chick', tier: 1, desc: '삐약삐약 병아리' },
    { id: 'pet_hamster', cat: 'pet', name: '햄스터 펫', spr: 'pet_hamster', tier: 2, desc: '볼주머니 가득 햄스터' },
    { id: 'pet_penguin', cat: 'pet', name: '펭귄 펫', spr: 'pet_penguin', tier: 2, desc: '뒤뚱뒤뚱 펭귄' },
    { id: 'pet_axolotl', cat: 'pet', name: '아홀로틀 펫', spr: 'pet_axolotl', tier: 3, desc: '에픽 — 아가미가 귀여운 아홀로틀' },
    { id: 'pet_dragon', cat: 'pet', name: '아기 드래곤', spr: 'pet_dragon', tier: 4, desc: '전설 — 병동을 지키는 아기 드래곤', flavor: '뿅망치를 무서워한다' },
    { id: 'pet_phoenix', cat: 'pet', name: '불사조', spr: 'pet_phoenix', tier: 5, desc: '신화 — 불꽃에서 다시 태어난 불사조', flavor: '시험 전날 밤에만 운다' },
    /* --- 배경 10 (기존 3 + 신규 7) --- */
    { id: 'bg_ward', cat: 'bg', name: '병동 배경', spr: 'bg-ward', tier: 1, desc: '민트빛 병동 배경' },
    { id: 'bg_er', cat: 'bg', name: '응급실 배경', spr: 'bg-er', tier: 1, desc: '붉은 응급실 배경' },
    { id: 'bg_library', cat: 'bg', name: '도서관 배경', spr: 'bg-library', tier: 1, desc: '책이 꽂힌 도서관 배경' },
    { id: 'bg_or', cat: 'bg', name: '수술실 배경', spr: 'bg-or', tier: 2, desc: '수술등이 켜진 수술실' },
    { id: 'bg_icu', cat: 'bg', name: '중환자실 배경', spr: 'bg-icu', tier: 2, desc: '모니터가 반짝이는 중환자실' },
    { id: 'bg_night', cat: 'bg', name: '야간병동 배경', spr: 'bg-night', tier: 2, desc: '별이 보이는 야간병동' },
    { id: 'bg_lab', cat: 'bg', name: '연구실 배경', spr: 'bg-lab', tier: 3, desc: '에픽 — 현미경과 논문이 쌓인 고요한 연구실' },
    { id: 'bg_cherry', cat: 'bg', name: '벚꽃 캠퍼스 배경', spr: 'bg-cherry', tier: 3, desc: '에픽 — 벚꽃이 흩날리는 캠퍼스' },
    { id: 'bg_beach', cat: 'bg', name: '해변 진료소 배경', spr: 'bg-beach', tier: 3, desc: '에픽 — 바다가 보이는 진료소' },
    { id: 'bg_space', cat: 'bg', name: '우주 정거장 배경', spr: 'bg-space', tier: 4, desc: '전설 — 은하가 펼쳐진 우주 정거장', flavor: '무중력에서도 활력징후는 잰다' },
    /* --- 이펙트 10 (신규) --- */
    { id: 'eff_sparkle', cat: 'effect', name: '반짝임 트레일', fx: 'sparkle', tier: 2, desc: '희귀 — 반짝이는 별가루가 따라온다' },
    { id: 'eff_hearts', cat: 'effect', name: '하트 버블', fx: 'hearts', tier: 2, desc: '희귀 — 하트가 피어오른다' },
    { id: 'eff_iv', cat: 'effect', name: '수액 스탠드', fx: 'iv', spr: 'eff_iv', tier: 2, desc: '희귀 — 옆에 세워진 수액 스탠드' },
    { id: 'eff_mug', cat: 'effect', name: '커피 머그', fx: 'mug', spr: 'eff_mug', tier: 1, desc: '따뜻한 커피 머그' },
    { id: 'eff_bolt', cat: 'effect', name: '번개 오라', fx: 'bolt', spr: 'eff_bolt', tier: 3, desc: '에픽 — 번쩍이는 번개 오라' },
    { id: 'eff_sakura', cat: 'effect', name: '벚꽃잎', fx: 'sakura', tier: 3, desc: '에픽 — 흩날리는 벚꽃잎' },
    { id: 'eff_halo', cat: 'effect', name: '후광', fx: 'halo', tier: 3, desc: '에픽 — 머리 뒤에 빛나는 후광' },
    { id: 'eff_halo_gold', cat: 'effect', name: '황금 후광 업그레이드', fx: 'halo_gold', tier: 4, desc: '전설 — 황금빛 광선이 뻗치는 후광' },
    { id: 'eff_chart', cat: 'effect', name: '황금 차트', fx: 'chart', spr: 'eff_chart', tier: 4, desc: '전설 — 반짝이는 황금 차트' },
    { id: 'eff_rainbow', cat: 'effect', name: '무지개 오라', fx: 'rainbow', tier: 5, desc: '신화 — 일곱 빛깔 무지개 오라' },
    /* --- 무기·도구 4 (신규) --- */
    { id: 'tool_chart', cat: 'tool', name: '차트 방패', spr: 'tool_chart', tier: 2, desc: '희귀 — 단단한 차트 방패' },
    { id: 'tool_hammer', cat: 'tool', name: '리플렉스 해머', spr: 'tool_hammer', tier: 2, desc: '희귀 — 교수님표 리플렉스 해머' },
    { id: 'tool_syringe', cat: 'tool', name: '거대 주사기 검', spr: 'tool_syringe', tier: 3, desc: '에픽 — 거대 주사기 검' },
    { id: 'tool_ivpole', cat: 'tool', name: '수액 폴 랜스', spr: 'tool_ivpole', tier: 3, desc: '에픽 — 수액 폴 랜스' },
    /* --- 등불 1 (기존) --- */
    { id: 'rare_lantern', cat: 'lamp', name: '나이팅게일 등불', spr: 'lamp', tier: 2, desc: '나이팅게일의 등불' }
  ];
  var GACHA_CATS = [
    { id: 'steth', name: '청진기' }, { id: 'cap', name: '캡·모자' }, { id: 'gown', name: '가운·유니폼' },
    { id: 'pet', name: '도트 펫' }, { id: 'bg', name: '배경' }, { id: 'effect', name: '이펙트' },
    { id: 'tool', name: '무기·도구' }, { id: 'lamp', name: '등불' }
  ];
  GACHA_ITEMS.forEach(function (it) {
    var c = null;
    for (var i = 0; i < GACHA_CATS.length; i++) if (GACHA_CATS[i].id === it.cat) c = GACHA_CATS[i];
    it.catName = c ? c.name : it.cat;
    it.rarity = GACHA_TIERS[it.tier].label;
  });
  function gachaItem(id) { for (var i = 0; i < GACHA_ITEMS.length; i++) if (GACHA_ITEMS[i].id === id) return GACHA_ITEMS[i]; return null; }
  function getCoins() { var v = parseInt(lsGet('np_coins') || '0', 10); return (isNaN(v) || v < 0) ? 0 : v; }
  function setCoins(n) { lsSet('np_coins', String(Math.max(0, Math.floor(n)))); }
  function getOwned() { var v = parseJSON(lsGet('np_gacha_owned')); return Array.isArray(v) ? v : []; }
  function getEquip() { var v = parseJSON(lsGet('np_gacha_equip')); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function getShards() { var v = parseInt(lsGet('np_gacha_shards') || '0', 10); return (isNaN(v) || v < 0) ? 0 : v; }
  function getPity() {
    var v = parseJSON(lsGet('np_gacha_pity'));
    if (!v || typeof v !== 'object') v = {};
    return { r: parseInt(v.r || '0', 10) || 0, e: parseInt(v.e || '0', 10) || 0, l: parseInt(v.l || '0', 10) || 0, total: parseInt(v.total || '0', 10) || 0 };
  }
  function savePity(c) { lsSet('np_gacha_pity', JSON.stringify(c)); }
  function equipForItem(item) {
    var e = {};
    if (!item) return e;
    if (item.cat === 'steth') e.steth = item.id;
    else if (item.cat === 'cap') e.cap = item.id;
    else if (item.cat === 'gown') e.gown = item.id;
    else if (item.cat === 'pet') e.pet = item.id;
    else if (item.cat === 'bg') e.bg = item.id;
    else if (item.cat === 'effect') e.effect = item.id;
    else if (item.cat === 'tool') e.tool = item.id;
    else if (item.cat === 'lamp') e.lamp = item.id;
    return e;
  }
  function hasFullSet(cat) {
    var owned = getOwned();
    var list = GACHA_ITEMS.filter(function (it) { return it.cat === cat; });
    if (!list.length) return false;
    for (var i = 0; i < list.length; i++) if (owned.indexOf(list[i].id) < 0) return false;
    return true;
  }
  function gachaSetInfo() {
    var owned = getOwned();
    var pets = GACHA_ITEMS.filter(function (it) { return it.cat === 'pet'; });
    var bgs = GACHA_ITEMS.filter(function (it) { return it.cat === 'bg'; });
    var pc = 0, bc = 0;
    pets.forEach(function (it) { if (owned.indexOf(it.id) >= 0) pc++; });
    bgs.forEach(function (it) { if (owned.indexOf(it.id) >= 0) bc++; });
    return { petFull: pc === pets.length, bgFull: bc === bgs.length, petCount: pc, petTotal: pets.length, bgCount: bc, bgTotal: bgs.length };
  }
  function getSeasonalBanner() {
    var t = todayKST(), md = t.slice(5);
    var exam = lsGet('np_exam_date');
    var dd = null;
    if (exam && /^\d{4}-\d{2}-\d{2}$/.test(exam)) {
      var p = exam.split('-');
      var ex = Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
      var tp = t.split('-');
      var td = Date.UTC(parseInt(tp[0], 10), parseInt(tp[1], 10) - 1, parseInt(tp[2], 10));
      dd = Math.round((ex - td) / 86400000);
    }
    if (md >= '12-28' || md <= '01-07') {
      return { id: 'newyear', name: '새해 한정 배너', desc: '새해 복 많이 받으세요! 한복·족두리·벚꽃잎·산타 픽업 UP', featured: ['cap_jokduri', 'gown_hanbok', 'eff_sakura', 'cap_santa'] };
    }
    if (dd !== null && dd >= 0 && dd <= 100) {
      return { id: 'd100', name: '국시 D-100 응원 배너', desc: '국시 D-' + dd + '! 황금 차트·황금 후광·금색 청진기 픽업 UP', featured: ['eff_chart', 'eff_halo_gold', 'steth_gold'] };
    }
    if (md >= '06-01' && md <= '06-14') {
      return { id: 'birthday', name: '생일 축하 배너', desc: '생일 축하! 하트 버블·고양이 펫·아이돌 의상 픽업 UP', featured: ['eff_hearts', 'pet_cat', 'gown_idol'] };
    }
    return { id: 'standard', name: '상시 배너', desc: '은하 청진기·아기 드래곤·불사조 픽업 UP', featured: ['steth_galaxy', 'pet_dragon', 'pet_phoenix', 'steth_dragon'] };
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
    var gw = equip && equip.gown ? gachaItem(equip.gown) : null;
    if (gw && gw.spr) layers.push({ name: gw.spr });
    var st = equip && equip.steth ? gachaItem(equip.steth) : null;
    if (st) { if (st.spr) layers.push({ name: st.spr }); else layers.push({ name: 'steth', recolor: st.col }); }
    var cp = equip && equip.cap ? gachaItem(equip.cap) : null;
    if (cp) layers.push({ name: cp.spr });
    return layers;
  }
  function effectHtml(ef) {
    if (!ef) return '';
    var cssOnly = { sparkle: 1, hearts: 1, sakura: 1, halo: 1, halo_gold: 1, rainbow: 1 };
    if (cssOnly[ef.fx]) return '<span class="nurse-fx fx-' + ef.fx + '" aria-hidden="true"></span>';
    return '<span class="nurse-fx fx-' + ef.fx + '" aria-hidden="true">' + pixSvg(ef.spr) + '</span>';
  }
  function nurseStageHtml(tier, equip) {
    var eq = equip || getEquip();
    var html = '';
    if (eq.bg) { var bg = gachaItem(eq.bg); if (bg) html += '<span class="nurse-bg ' + bg.spr + '"></span>'; }
    html += '<span class="nurse-svg">' + pixSvgMulti(nurseSpriteLayers(tier, eq)) + '</span>';
    if (eq.tool) { var tl = gachaItem(eq.tool); if (tl) html += '<span class="nurse-tool" aria-hidden="true">' + pixSvg(tl.spr) + '</span>'; }
    if (eq.pet) { var pet = gachaItem(eq.pet); if (pet) html += '<span class="nurse-pet" aria-hidden="true">' + pixSvg(pet.spr) + '</span>'; }
    if (eq.effect) { var ef = gachaItem(eq.effect); if (ef) html += effectHtml(ef); }
    if (eq.lamp) { var lamp = gachaItem(eq.lamp); if (lamp) html += '<span class="nurse-lamp" aria-hidden="true">' + pixSvg(lamp.spr || 'lamp') + '</span>'; }
    return html;
  }
  function equipSig(eq) {
    return ['steth', 'cap', 'gown', 'pet', 'bg', 'effect', 'tool', 'lamp'].map(function (k) { return eq[k] || ''; }).join('|');
  }
  function paintHeroNurse(level) {
    var box = $('heroNurse');
    if (!box) return;
    var t = nurseTierFor(level);
    var eq = getEquip();
    var sig = String(t.idx) + '#' + equipSig(eq);
    var prevTier = box.getAttribute('data-tier') || '';
    if (box.getAttribute('data-sig') === sig) return;
    box.classList.add('nurse-stage');
    box.innerHTML = nurseStageHtml(t, eq);
    box.setAttribute('data-sig', sig);
    box.setAttribute('data-tier', String(t.idx));
    ['steth', 'cap', 'gown', 'pet', 'bg', 'effect', 'tool', 'lamp'].forEach(function (k) { box.setAttribute('data-' + k, eq[k] || ''); });
    if (prevTier !== String(t.idx)) {
      box.classList.remove('evolve'); void box.offsetWidth; box.classList.add('evolve');
    }
  }

  function tierTagHtml(tier) {
    var ti = GACHA_TIERS[tier] || GACHA_TIERS[1];
    return '<span class="gacha-tier-tag ' + ti.cls + '">' + ti.label + '</span>';
  }
  function renderGachaResultHtml(lv) {
    if (!gachaLast || !gachaLast.results || !gachaLast.results.length) return '';
    var results = gachaLast.results;
    var top = 1;
    results.forEach(function (r) { if (r.tier > top) top = r.tier; });
    var html = '<div class="capsule-anim' + (gachaLast.fresh ? ' play' : '') + '" aria-hidden="true">' +
      '<div class="capsule-machine"><i class="cm-top"></i><i class="cm-glass"></i><i class="cm-knob"></i><i class="cm-base"></i></div>' +
      '<div class="capsule"><i class="cap-top"></i><i class="cap-bot"></i></div>' +
    '</div><div class="gacha-cards' + (results.length > 1 ? ' multi' : '') + '">';
    results.forEach(function (r, i) {
      var it = gachaItem(r.id); if (!it) return;
      var ti = GACHA_TIERS[r.tier] || GACHA_TIERS[1];
      html += '<div class="gacha-reveal ' + ti.cls + (r.dup ? ' dup' : '') + (gachaLast.fresh ? ' pop' : '') + '" style="--i:' + i + ';animation-delay:' + (gachaLast.fresh ? (1.05 + i * 0.12) : 0) + 's" data-tier="' + r.tier + '">' +
        '<span class="gacha-reveal-spr nurse-stage">' + nurseStageHtml(nurseTierFor(lv), equipForItem(it)) + '</span>' +
        '<div class="gacha-reveal-txt">' +
          '<b>' + (r.dup ? '중복! ' : 'NEW! ') + esc(it.name) + '</b>' +
          '<span>' + esc(it.catName) + ' · ' + tierTagHtml(r.tier) + (r.pity ? ' · <em class="pity-tag">천장!</em>' : '') + '</span>' +
          '<em>' + (r.dup ? '보유 중인 아이템 — 코인 ' + r.refund + '개 환급 + 중복 파편 +' + (r.tier >= 3 ? 2 : 1) : (it.flavor ? '“' + esc(it.flavor) + '”' : '새 아이템 획득! 도감에서 탭해 장착할 수 있다.')) + '</em>' +
        '</div>' +
        '<span class="gacha-beam ' + ti.cls + '" aria-hidden="true"></span>' +
      '</div>';
    });
    html += '</div>';
    return html;
  }

  function renderGachaBox() {
    var box = $('gachaBox');
    if (!box) return;
    var coins = getCoins(), owned = getOwned(), eq = getEquip();
    var lv = levelOf(getExp());
    var total = GACHA_ITEMS.length;
    var ownedUnique = GACHA_ITEMS.filter(function (it) { return owned.indexOf(it.id) >= 0; }).length;
    var pct = total ? Math.round(ownedUnique / total * 100) : 0;
    var pity = getPity();
    var banner = getSeasonalBanner();
    var sets = gachaSetInfo();
    var resHtml = renderGachaResultHtml(lv);
    var catsHtml = GACHA_CATS.map(function (c) {
      var items = GACHA_ITEMS.filter(function (it) { return it.cat === c.id; });
      var ownCnt = items.filter(function (it) { return owned.indexOf(it.id) >= 0; }).length;
      var tiles = items.map(function (it) {
        var own = owned.indexOf(it.id) >= 0;
        var on = eq[it.cat] === it.id;
        var ti = GACHA_TIERS[it.tier];
        if (!own) {
          return '<div class="gacha-item locked ' + ti.cls + '" data-item="' + it.id + '">' +
            '<span class="nurse-stage gacha-preview silhouette">' + nurseStageHtml(nurseTierFor(lv), equipForItem(it)) + '</span>' +
            '<span class="gacha-name">???</span>' + tierTagHtml(it.tier) + '<span class="gacha-state">미보유</span></div>';
        }
        return '<button class="gacha-item owned ' + ti.cls + (on ? ' equipped' : '') + '" type="button" data-item="' + it.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(it.flavor ? (it.desc + ' · ' + it.flavor) : it.desc) + '">' +
          '<span class="nurse-stage gacha-preview">' + nurseStageHtml(nurseTierFor(lv), equipForItem(it)) + '</span>' +
          '<span class="gacha-name">' + esc(it.name) + '</span>' + tierTagHtml(it.tier) +
          '<span class="gacha-state">' + (on ? '장착 중 · 탭해서 해제' : '탭해서 장착') + '</span></button>';
      }).join('');
      return '<div class="gacha-cat" data-cat="' + c.id + '"><div class="gacha-cat-title"><span>' + esc(c.name) + '</span><span>' + ownCnt + ' / ' + items.length + '</span></div>' +
        '<div class="gacha-grid">' + tiles + '</div></div>';
    }).join('');
    var featNames = banner.featured.map(function (id) { var it = gachaItem(id); return it ? it.name : id; }).join(' · ');
    box.innerHTML =
      '<div class="gacha-box">' +
        '<div class="gacha-head"><span class="gacha-title">간호사 도트 가챠</span>' +
          '<span class="gacha-pills"><span class="coin-pill" id="coinPill">🪙 코인 <b id="coinCount">' + coins + '</b>개</span>' +
          '<span class="coin-pill shard-pill">💠 파편 <b id="shardCount">' + getShards() + '</b></span></span></div>' +
        '<div class="gacha-progress"><div class="gp-top"><span>도감 완성도</span><b id="gachaPct">' + pct + '%</b><span>' + ownedUnique + ' / ' + total + '종</span></div>' +
          '<div class="bar-track"><div class="bar-fill" id="gachaPctBar" style="width:' + pct + '%"></div></div></div>' +
        '<div class="gacha-banner banner-' + banner.id + '"><b>🎀 ' + esc(banner.name) + '</b><span>' + esc(banner.desc) + '</span><em>픽업: ' + esc(featNames) + '</em></div>' +
        '<p class="gacha-note">등급 확률 · 일반 60% / 희귀 25% / 에픽 11% / 전설 3.5% / 신화 0.5% · 10연차 9코인(희귀+ 확정) · 5연차 5코인 · 1회 1코인</p>' +
        '<p class="gacha-note">천장: 희귀+ 10회 · 에픽+ 30회 · 전설+ 80회 — 남은 횟수 <b>' + Math.max(0, 10 - pity.r) + ' / ' + Math.max(0, 30 - pity.e) + ' / ' + Math.max(0, 80 - pity.l) + '</b> · 중복 환급(일반1·희귀2·에픽5·전설15·신화40)+파편</p>' +
        '<div class="gacha-btn-row">' +
          '<button class="primary-btn gacha-draw" id="gachaDrawBtn" type="button"' + (coins < 1 ? ' disabled' : '') + '>1회 뽑기' + (coins < 1 ? ' (부족)' : ' · 1🪙') + '</button>' +
          '<button class="pill-btn gacha-draw5" id="gachaDraw5Btn" type="button"' + (coins < 5 ? ' disabled' : '') + '>5연차 · 5🪙</button>' +
          '<button class="primary-btn gacha-draw10" id="gachaDraw10Btn" type="button"' + (coins < 9 ? ' disabled' : '') + '>10연차 · 9🪙</button>' +
        '</div>' +
        '<div class="gacha-result" id="gachaResult">' + resHtml + '</div>' +
        '<div class="gacha-set-row"><span class="gacha-set-chip' + (sets.petFull ? ' on' : '') + '">펫 풀세트: EXP +5% (' + sets.petCount + '/' + sets.petTotal + ')</span>' +
          '<span class="gacha-set-chip' + (sets.bgFull ? ' on' : '') + '">배경 풀세트: 일일 출석 코인 +1 (' + sets.bgCount + '/' + sets.bgTotal + ')</span></div>' +
        '<div class="gacha-foot"><span class="gacha-note">보유 ' + ownedUnique + ' / ' + total + '종 · 오늘 목표 달성 +1 · 보스 격파 +2 · 일일 출석 +1 · 주간 보상 +3</span>' +
        '<button class="mini-btn" id="gachaUnequipBtn" type="button">장착 모두 해제</button></div>' +
        catsHtml +
      '</div>';
    if (gachaLast) gachaLast.fresh = false;
    var draw1 = $('gachaDrawBtn'); if (draw1) draw1.addEventListener('click', function () { drawGacha(1); });
    var draw5 = $('gachaDraw5Btn'); if (draw5) draw5.addEventListener('click', function () { drawGacha(5); });
    var draw10 = $('gachaDraw10Btn'); if (draw10) draw10.addEventListener('click', function () { drawGacha(10); });
    if ($('gachaUnequipBtn')) $('gachaUnequipBtn').addEventListener('click', function () {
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

  function rollTier() {
    var r = Math.random() * 100;
    if (r < 0.5) return 5;
    if (r < 4.0) return 4;
    if (r < 15.0) return 3;
    if (r < 40.0) return 2;
    return 1;
  }
  function rollOneGacha() {
    var c = getPity();
    c.r++; c.e++; c.l++; c.total++;
    var tier = rollTier();
    var pityHit = false;
    if (c.l >= 80 && tier < 4) { tier = Math.random() < 0.125 ? 5 : 4; pityHit = true; }
    else if (c.e >= 30 && tier < 3) { tier = 3; pityHit = true; }
    else if (c.r >= 10 && tier < 2) { tier = 2; pityHit = true; }
    if (pityHit) lsSet('np_pity_hit', '1');
    if (tier >= 2) c.r = 0;
    if (tier >= 3) c.e = 0;
    if (tier >= 4) c.l = 0;
    savePity(c);
    var pool = GACHA_ITEMS.filter(function (it) { return it.tier === tier; });
    var banner = getSeasonalBanner();
    var feat = pool.filter(function (it) { return banner.featured.indexOf(it.id) >= 0; });
    var item = (feat.length && Math.random() < 0.18) ? feat[Math.floor(Math.random() * feat.length)] : pool[Math.floor(Math.random() * pool.length)];
    var owned = getOwned();
    var dup = owned.indexOf(item.id) >= 0;
    var refund = 0;
    if (dup) {
      refund = GACHA_TIERS[tier].refund;
      setCoins(getCoins() + refund);
      lsSet('np_gacha_shards', String(getShards() + (tier >= 3 ? 2 : 1)));
    } else {
      owned.push(item.id);
      lsSet('np_gacha_owned', JSON.stringify(owned));
    }
    return { id: item.id, dup: dup, tier: tier, pity: pityHit, refund: refund };
  }
  function drawGacha(mode) {
    var count = mode === 10 ? 10 : (mode === 5 ? 5 : 1);
    var cost = mode === 10 ? 9 : count;
    var coins = getCoins();
    if (coins < cost) { showToast('코인이 부족하다! 오늘 목표를 달성해 보자', 'bad'); SFX.play('wrong'); return; }
    setCoins(coins - cost);
    var results = [];
    for (var i = 0; i < count; i++) results.push(rollOneGacha());
    gachaLast = { results: results, mode: mode, fresh: true, at: Date.now() };
    SFX.play('capsule');
    var top = 0;
    results.forEach(function (r) { if (r.tier > top) top = r.tier; });
    if (top >= 5) {
      SFX.play('j_mythic');
      mythicShow();
      if (typeof setEgg === 'function') setEgg('mythic');
    } else if (top === 4) {
      SFX.play('j_legend');
      flashScreen();
      centerConfetti(70);
      showToast('교수님: “오호?! 전설이 나왔군!”', 'good');
    } else if (top === 3) {
      SFX.play('j_epic');
      centerConfetti(34);
    } else if (top === 2) {
      SFX.play('j_rare');
    } else {
      SFX.play('j_common');
    }
    if (results.some(function (r) { return r.pity; })) SFX.play('pity');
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
    var eggs = getEggMap();
    var eggHtml = '';
    Object.keys(eggs).forEach(function (k) {
      var nm = EGG_NAMES[k] || k;
      eggHtml += '<span class="egg-chip">✦ ' + esc(nm) + '</span>';
    });
    hero.innerHTML =
      '<div class="ns-hero-figure">' +
        '<div class="ns-hero-spr nurse-stage' + (cur.idx >= 14 ? ' divine' : '') + (cur.idx === 15 ? ' final' : '') + '" style="--ns:52px">' + nurseStageHtml(cur) + '</div>' +
        (hasResearcherTitle() ? '<span class="researcher-title" id="sheetResearcherTitle">간호 연구자</span>' : '') +
      '</div>' +
      '<div class="ns-hero-main">' +
        '<div class="ns-hero-kicker">현재 Lv.' + lv + ' · ' + cur.idx + '단계 / 15</div>' +
        '<div class="ns-hero-name">' + esc(cur.name) + '</div>' +
        '<div class="ns-hero-title">칭호 · ' + esc(cur.title) + '</div>' +
        '<div class="ns-hero-next">' + (next ? ('다음 진화: Lv.' + next.min + ' ' + esc(next.name) + ' · <span class="ns-rem" id="nsRemExp">' + remTxt + '</span>') : '최종 진화 완료!') + '</div>' +
        '<div class="ns-bar"><i style="width:' + pct + '%"></i></div>' +
        (eggHtml ? '<div class="egg-badges">' + eggHtml + '</div>' : '') +
      '</div>';
    list.innerHTML = NURSE_TIERS.map(function (t) {
      var state = t.idx === cur.idx ? 'now' : (lv >= t.min ? 'done' : 'locked');
      var stateText = state === 'now' ? '현재' : (state === 'done' ? '완료' : 'Lv.' + t.min + ' 필요');
      return '<div class="tier-card ' + state + (t.idx >= 14 ? ' divine' : '') + (t.idx === 15 ? ' final' : '') + '" data-tier="' + t.idx + '" role="button" tabindex="0">' +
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
    bindKonami();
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
      if (lsGet('np_hidden_consolation_day') !== todayKST()) {
        lsSet('np_hidden_consolation_day', todayKST());
        setCoins(getCoins() + 1);
      }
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
      if (lv >= 7) return '한 번 더 잘 생각해 보게.';
      if (lv >= 5) return '아직 배우는 중이지.';
      if (lv >= 3) return '또 틀렸군! 공부해!';
      return '또 틀렸잖아!';
    }
    if (kind === 'praise') {
      if (lv >= 10) return '내 제자 중 최고다!';
      if (lv >= 7) return '기대한다, 다음 문제도.';
      if (lv >= 5) return '자네, 가능성이 보여.';
      if (lv >= 3) return '흠, 제법이구나.';
      return '운이 좋았군';
    }
    if (kind === 'wrong3') return '뿅망치 맛 좀 봐라!';
    if (kind === 'perfect') return hasResearcherTitle() ? '...대학원 생각 없나?' : '';
    if (lv >= 10) return '내 제자 중 최고다. 풀어라!';
    if (lv >= 7) return '오늘도 왔구나. 기대한다.';
    if (lv >= 5) return '자네, 가능성이 보여.';
    if (lv >= 3) return '흠, 제법이구나.';
    return '풀어!!!';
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
    { id: 'lv5', name: 'Lv.5 달성', desc: '국시 준비생 진화', col: '#b191ff', cond: function (st) { return st.level >= 5; } },
    { id: 'subject', name: '과목 마스터', desc: '한 과목 100% 완료', col: '#ffd93d', cond: function (st) { return st.mastered >= 1; } },
    { id: 'combo10', name: '콤보 10', desc: '게임에서 10콤보 달성', col: '#ff6272', cond: function (st) { return st.maxCombo >= 10; } },
    { id: 'profclear', name: '교수님 피하기 성공', desc: '10문제 라운드 생존', col: '#ffd93d', cond: function (st) { return st.profClears >= 1; } },
    { id: 'purify5', name: '오답 정화 5', desc: '오답 도감 5개 해결', col: '#5cf28f', cond: function (st) { return st.resolved >= 5; } },
    { id: 'hammer', name: '뿅망치 데뷔', desc: '오답으로 뿅망치를 맞았다', col: '#ffa63d', cond: function (st) { return st.hammered >= 1; } },
    { id: 'boss', name: '보스 격파', desc: '오늘의 보스전 보스 격파', col: '#ff5fa2', cond: function (st) { return st.bossClears >= 1; } },
    { id: 'ecg', name: 'ECG 마스터', desc: '심전도 게임에서 10콤보', col: '#5cf28f', cond: function (st) { return st.ecgCombo >= 10; } },
    { id: 'triage', name: '분류의 달인', desc: 'KTAS 분류에서 20콤보', col: '#ff6272', cond: function (st) { return st.triageCombo >= 20; } },
    { id: 'memory', name: '짝 맞추기 왕', desc: '약물 짝 맞추기에서 20쌍 성공', col: '#b191ff', cond: function (st) { return st.memoryBest >= 20; } },
    { id: 'relay', name: '계산기 인간', desc: '계산 릴레이 15연속 정답', col: '#ffa63d', cond: function (st) { return st.relayBest >= 15; } },
    { id: 'anatomy', name: '해부학 박사', desc: '해부학 라벨링에서 10문제 정답', col: '#3ae8ff', cond: function (st) { return st.anatomyBest >= 10; } },
    { id: 'collector', name: '가챠 수집가', desc: '가챠 도감 50% 달성', col: '#ffd93d', cond: function (st) { return st.gachaPct >= 50; } },
    { id: 'mythic', name: '신화 수집가', desc: '신화 등급 아이템 보유', col: '#ff5fa2', cond: function (st) { return st.mythic; } },
    { id: 'pity', name: '천장 돌파', desc: '가챠 천장(확정) 발동', col: '#ff5fa2', cond: function (st) { return st.pityHit; } },
    { id: 'nightingale', name: '나이팅게일', desc: '최종 진화 Lv.15 달성', col: '#fff1a8', cond: function (st) { return st.finalForm; } },
    { id: 'night_worker', name: '야간 근무자', desc: '숨은 업적', hidden: true, col: '#b191ff', cond: function (st) { return st.nightWorker; } }
  ];
  function badgeGrades() {
    var owned = getOwned();
    var ownedCnt = GACHA_ITEMS.filter(function (it) { return owned.indexOf(it.id) >= 0; }).length;
    return {
      pct: Math.round(ownedCnt / GACHA_ITEMS.length * 100),
      mythic: GACHA_ITEMS.some(function (it) { return it.tier === 5 && owned.indexOf(it.id) >= 0; })
    };
  }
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
    (typeof GAME_ORDER !== 'undefined' ? GAME_ORDER : ['prof', 'lab', 'nanda', 'drug', 'survive']).forEach(function (g) { var v = parseInt(lsGet('np_bestcombo_' + g) || '0', 10) || 0; if (v > maxCombo) maxCombo = v; });
    var gg = badgeGrades();
    return {
      answered: q.done + c.done, streak: st.n || 0, exp: exp, level: levelOf(exp), mastered: mastered,
      maxCombo: maxCombo, profClears: parseInt(lsGet('np_prof_clears') || '0', 10) || 0,
      resolved: resolved, hammered: parseInt(lsGet('np_hammered') || '0', 10) || 0,
      bossClears: bossClearsCount(),
      ecgCombo: parseInt(lsGet('np_bestcombo_ecg') || '0', 10) || 0,
      triageCombo: parseInt(lsGet('np_bestcombo_triage') || '0', 10) || 0,
      memoryBest: parseInt(lsGet('np_memory_best') || '0', 10) || 0,
      relayBest: parseInt(lsGet('np_relay_best') || '0', 10) || 0,
      anatomyBest: parseInt(lsGet('np_anatomy_best') || '0', 10) || 0,
      gachaPct: gg.pct, mythic: gg.mythic,
      pityHit: lsGet('np_pity_hit') === '1',
      finalForm: levelOf(exp) >= 15,
      nightWorker: hasEgg('night_worker')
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
    if (sp) {
      var sn = st.n || 0;
      sp.classList.toggle('flame-1', sn >= 3);
      sp.classList.toggle('flame-2', sn >= 7);
      sp.classList.toggle('flame-3', sn >= 14);
    }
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
    if (bumped) {
      var ms = [3, 7, 14, 30];
      var given = parseJSON(lsGet('np_streak_ms')) || [];
      if (!Array.isArray(given)) given = [];
      for (var mi = 0; mi < ms.length; mi++) {
        if (st.n >= ms[mi] && given.indexOf(ms[mi]) < 0) {
          given.push(ms[mi]);
          lsSet('np_streak_ms', JSON.stringify(given));
          (function (dayNo) {
            var bonus = dayNo === 3 ? 1 : (dayNo === 7 ? 2 : (dayNo === 14 ? 3 : 5));
            setCoins(getCoins() + bonus);
            setTimeout(function () { showToast('🔥 연속학습 ' + dayNo + '일 달성! 🪙 코인 +' + bonus, 'good'); SFX.play('coin'); }, 900);
          })(ms[mi]);
        }
      }
    }
    var before = getExp();
    var lvBefore = levelOf(before);
    var gain = correct ? baseExp : (wrongExp == null ? 2 : wrongExp);
    if (correct && hasFullSet('pet')) gain = Math.max(gain + 1, Math.round(gain * 1.05));
    var log = parseJSON(lsGet('np_daily_log')) || {};
    if (log[t]) { log[t] = { a: (log[t].a || 0) + 1, c: (log[t].c || 0) + (correct ? 1 : 0) }; }
    else { log[t] = { a: 1, c: correct ? 1 : 0 }; }
    var cutoff = dateAdd(t, -30), logKeep = {};
    for (var dk in log) if (Object.prototype.hasOwnProperty.call(log, dk) && dk >= cutoff) logKeep[dk] = log[dk];
    lsSet('np_daily_log', JSON.stringify(logKeep));
    if (!correct) {
      var ws = (parseInt(lsGet('np_wrong_streak') || '0', 10) || 0) + 1;
      lsSet('np_wrong_streak', String(ws));
      if (ws > 0 && ws % 3 === 0) setTimeout(function () { showToast('교수님: “뿅망치 맛 좀 봐라!”', 'bad'); SFX.play('wrong'); }, 260);
    } else {
      lsSet('np_wrong_streak', '0');
    }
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
    if (typeof fireworksShow === 'function') fireworksShow(5);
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
    if (typeof checkWrongEgg === 'function') checkWrongEgg();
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
    if (ex.r) { checkBadges(); if (typeof questMark === 'function') questMark('wn', uid); }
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
    if (typeof BGM !== 'undefined') BGM.sync(tab);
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
    if (n > 0 && c === n) {
      if (typeof questMark === 'function') questMark('perfect');
      if (typeof checkMidnightWorker === 'function') checkMidnightWorker(true);
      maybeHiddenStage();
    }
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
  var phView = 'card', phGroup = 'all', phQuery = '', phReady = false, phAntidoteOnly = false;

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

  function phHasAntidote(d) { return !!(d && d.antidote && d.antidote !== '-' && !/^없음/.test(d.antidote)); }
  function renderPhAntidoteChip() {
    var b = $('phAntidoteChip');
    if (!b) return;
    var n = 0;
    for (var i = 0; i < DRUGS.length; i++) if (phHasAntidote(DRUGS[i])) n++;
    b.textContent = '💊 해독제 있는 약물만 (' + n + ')';
    b.classList.toggle('active', phAntidoteOnly);
    b.setAttribute('aria-pressed', phAntidoteOnly ? 'true' : 'false');
  }
  function phFilteredList() {
    var q = phQuery.trim().toLowerCase();
    return DRUGS.filter(function (d) {
      if (phAntidoteOnly && !phHasAntidote(d)) return false;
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
    if (phAntidoteOnly) ctx += ' · 해독제 있음';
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
    renderPhAntidoteChip();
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
    if (typeof questMark === 'function') questMark('flash');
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

  /* ================= 게임 10종 (기존 5 + 신규 5) ================= */
  var GAMES = {
    prof: {
      title: '교수님 피하기', icon: 'icon_prof',
      desc: '칠판 앞 교수님이 "풀어!!!" — 1~3번 17초 → 4~7번 15초 → 8~10번 13초! 5콤보부터 점수 2배 · 10콤보 달성 시 하트 +1(최대 3) · 10문제 생존',
      bestKey: 'np_best_prof', time: 17, exp: 8, basePts: 15, round: 10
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
    },
    ecg: {
      title: '심전도 응급 판독', icon: 'icon_ecg',
      desc: '도트 ECG 파형을 보고 리듬·응급 상황을 10초 안에 맞혀라! 문제마다 10초 제한 · 60초 · 콤보 점수',
      bestKey: 'np_best_ecg', time: 60, exp: 8, basePts: 15
    },
    memory: {
      title: '약물 짝 맞추기 메모리', icon: 'icon_memory',
      desc: '카드를 뒤집어 약물↔해독제·길항제 짝을 맞혀라! 4쌍 보드 클리어 보너스 +40점 · 60초',
      bestKey: 'np_best_memory', time: 60, exp: 7, basePts: 12
    },
    triage: {
      title: '응급실 KTAS 분류', icon: 'icon_triage',
      desc: '환자 카드를 보고 KTAS 1~5를 빠르게 분류! 틀리면 교수님 뿅망치 · 60초 · 콤보 점수',
      bestKey: 'np_best_triage', time: 60, exp: 8, basePts: 14
    },
    anatomy: {
      title: '해부학 라벨링', icon: 'icon_anatomy',
      desc: '도트 인체 그림에서 장기 위치를 탭! 장기 이름을 보고 빠르게 찾아라 · 60초',
      bestKey: 'np_best_anatomy', time: 60, exp: 7, basePts: 12
    },
    relay: {
      title: '간호 계산 릴레이', icon: 'icon_relay',
      desc: '약물계산을 연달아 풀어라! 정답마다 +4초 · 하트 3개 · 30초 시작 · 연속 정답 보너스',
      bestKey: 'np_best_relay', time: 30, exp: 7, basePts: 15
    }
  };
  var GAME_ORDER = ['prof', 'lab', 'nanda', 'drug', 'survive', 'ecg', 'memory', 'triage', 'anatomy', 'relay'];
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
    var party = (lv >= 10 && getSeasonalBanner().id === 'birthday');
    var sprite = party ? pixSvgMulti([{ name: 'prof' }, { name: 'cap_crown' }]) : pixSvg('prof');
    el.innerHTML =
      '<div class="pp-face" title="교수님">' + sprite + '</div>' +
      '<div class="pp-main">' +
        '<div class="pp-title">교수님 호감도 Lv.' + lv + ' <span class="pp-hearts">' + affHearts(pts) + '</span></div>' +
        '<div class="pp-sub">단답형 ' + PROF.length + '문항 · 최고 ' + best + '점 · 최고 콤보 ' + bcombo + ' · 맞히면 ♥ 상승, 틀리면 뿅망치!</div>' +
      '</div>';
    bindProfTap();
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
      var nm = (b.hidden && !on) ? '???' : b.name;
      var ds = (b.hidden && !on) ? '숨은 업적' : b.desc;
      return '<div class="badge-item' + (on ? ' on' : '') + (b.hidden && !on ? ' secret' : '') + '" title="' + esc(ds) + '">' +
        '<span class="badge-icon">' + pixSvg('star', on ? b.col : '#3b3a66') + '</span>' +
        '<span class="badge-name">' + esc(nm) + '</span>' +
        '<span class="badge-desc">' + esc(ds) + '</span>' +
      '</div>';
    }).join('');
    el.innerHTML = '<div class="rank-title">뱃지 컬렉션 <span class="badge-count">' + got + ' / ' + BADGES.length + '</span></div>' +
      '<div class="badge-grid">' + grid + '</div>';
  }

  function renderGameHome() {
    renderBossPanel();
    renderProfPanel();
    renderQuestPanel();
    renderRankPanel();
    renderBadgePanel();
    if (typeof paintBgmBtn === 'function') paintBgmBtn();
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
      if (id === 'ecg') extra = ' · 심전도 ' + ((window.NP_ECG || []).length) + '리듬';
      if (id === 'memory') extra = ' · 약물 짝 ' + ((window.NP_MEMORY_PAIRS || []).length) + '쌍';
      if (id === 'triage') extra = ' · KTAS ' + ((window.NP_TRIAGE || []).length) + '건';
      if (id === 'anatomy') extra = ' · 장기 ' + ((window.NP_ANATOMY || []).length) + '개';
      if (id === 'relay') extra = ' · 계산 ' + ((window.NP_RELAY || []).length) + '문제';
      var foot = id === 'prof' ? '10문제 · 17→15→13초' : (id === 'relay' ? '하트 3개 · +4초' : (g.time ? g.time + '초 도전' : '하트 3개 생존'));
      return '<button class="game-card" type="button" data-game="' + id + '">' +
        '<span class="g-icon" aria-hidden="true">' + pixSvg(g.icon) + '</span>' +
        '<span class="g-title">' + esc(g.title) + '</span>' +
        '<span class="g-desc">' + esc(g.desc) + '</span>' +
        '<span class="g-foot"><span>' + foot + esc(extra) + '</span>' +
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
    if (type === 'memory') {
      game.mem = { board: [], selected: null, lock: false, matched: 0, boards: 0, recent: [], moves: 0 };
      game.memPairs = 0;
      game.tickId = setInterval(gameTick, 100);
      renderMemoryShell();
      return;
    }
    if (type === 'anatomy') {
      game.ana = { target: null, recent: [], correct: 0, locked: false };
      game.tickId = setInterval(gameTick, 100);
      renderAnatomyShell();
      return;
    }
    if (type === 'relay') {
      game.relay = { chain: 0, maxChain: 0, recent: [] };
      game.lives = 3;
      game.timeLeft = def.time;
      game.total = def.time;
      game.tickId = setInterval(gameTick, 100);
      renderRelayShell();
      return;
    }
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">' + esc(def.title) + '</span>' +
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
    if (game.type === 'ecg' && !game.answered && game.qLeft != null) {
      game.qLeft -= 0.1;
      if ($('ecgQLeft')) $('ecgQLeft').textContent = String(Math.max(0, Math.ceil(game.qLeft)));
      if (game.qLeft <= 0) ecgTimeout();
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
    } else if (game.type === 'ecg') {
      q = makeEcgQuestion();
    } else if (game.type === 'triage') {
      q = makeTriageQuestion();
    }
    if (!q) return;
    game.q = q;
    game.answered = false;
    if (game.type === 'ecg') { game.qLeft = 10; }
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
      var preHtml = '';
      if (q.ecg) preHtml = '<div class="ecg-wrap">' + ecgWaveSvg(q.ecg) + '<span class="ecg-qleft">⏱ 남은 시간 <b id="ecgQLeft">' + Math.max(0, Math.ceil(game.qLeft != null ? game.qLeft : 10)) + '</b>초</span></div>';
      if (q.triage) preHtml = '<div class="triage-badge">🚑 응급실 KTAS 분류 — 환자 카드를 보고 등급을 고르라</div>';
      body.innerHTML =
        '<div class="game-card-q' + (q.ecg ? ' ecg-card' : '') + '" id="gameQCard">' + preHtml +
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
      if (typeof comboMilestone === 'function') comboMilestone(game.combo);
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
      if (typeof comboMilestone === 'function') comboMilestone(game.combo);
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
    var _gtype = game.type;
    if (_gtype === 'memory') { var mb = parseInt(lsGet('np_memory_best') || '0', 10) || 0; if ((game.memPairs || 0) > mb) lsSet('np_memory_best', String(game.memPairs || 0)); }
    if (_gtype === 'anatomy') { var ab = parseInt(lsGet('np_anatomy_best') || '0', 10) || 0; if (((game.ana && game.ana.correct) || 0) > ab) lsSet('np_anatomy_best', String(game.ana.correct)); }
    if (_gtype === 'relay') { var rb = parseInt(lsGet('np_relay_best') || '0', 10) || 0; if (((game.relay && game.relay.maxChain) || 0) > rb) lsSet('np_relay_best', String(game.relay.maxChain)); }
    if (_gtype === 'ecg' && game.wrong === 0 && game.correct >= 10) lsSet('np_ecg_perfect', '1');
    if (game.wrong === 0 && game.correct >= 5 && typeof checkMidnightWorker === 'function') checkMidnightWorker(true);
    if (typeof questMark === 'function') questMark('win');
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

  /* ================= 교수님 피하기 (주관식 단답형 · 17→15→13초) ================= */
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
    if (roundNo <= 3) return 17;
    if (roundNo <= 7) return 15;
    return 13;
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
      if (typeof comboMilestone === 'function') comboMilestone(game.combo);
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
    var arenaEl = $('bossArena');
    if (arenaEl) arenaEl.classList.toggle('cracked', boss.hp <= 2);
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
    if (cls === 'hit') {
      var ar = $('bossArena');
      if (ar) { ar.classList.remove('crack-flash'); void ar.offsetWidth; ar.classList.add('crack-flash'); setTimeout(function () { ar.classList.remove('crack-flash'); }, 520); }
    }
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
    if (typeof fireworksShow === 'function') fireworksShow(6);
    if (typeof questMark === 'function') questMark('win');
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

    // 도트 간호사 진화 안내 (7연타 이스터에그 포함 — initExpansion 의 bindNurseTap)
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
    initExpansion();
  }

  function renderGoalOpts() {
    var cur = getGoal();
    var opts = [10, 20, 30, 50];
    $('goalOpts').innerHTML = opts.map(function (v) {
      return '<button class="goal-opt' + (v === cur ? ' active' : '') + '" type="button" data-v="' + v + '">' + v + '문항</button>';
    }).join('');
  }

  /* =====================================================================
     초대형 확장 팩 (2026-12-28) — 퀘스트 · D-day · 통합검색 · 오늘의 한 문제 ·
     모의고사 · 학습 통계 · 이스터에그 · 이펙트 · 신규 게임 5종 엔진
     ===================================================================== */
  var mockExam = null;
  var profTapCount = 0, profTapTimer = null;
  var nurseTapCount = 0, nurseTapTimer = null;
  var konamiSeq = [], konamiAt = 0;

  /* ---------------- 공통 유틸 ---------------- */
  function kstHourNow() { return new Date(Date.now() + 9 * 3600 * 1000).getUTCHours(); }
  function kstMinNow() { return new Date(Date.now() + 9 * 3600 * 1000).getUTCMinutes(); }

  /* ---------------- 이스터에그 기록 ---------------- */
  var EGG_NAMES = {
    prof_dance: '춤추는 교수님', nightingale_name: '등불의 주인', night_worker: '야간 근무자',
    wrong100: '포기란 없다', rainbow: '무지개 모드', nurse_hearts: '간호사의 하트',
    night_banner: '야간 당직', combo30: '30콤보의 전설', mythic: '신화 수집가'
  };
  function getEggMap() { var v = parseJSON(lsGet('np_eggs')); return (v && typeof v === 'object') ? v : {}; }
  function setEgg(id) { var m = getEggMap(); if (!m[id]) { m[id] = nowISO(); lsSet('np_eggs', JSON.stringify(m)); } }
  function hasEgg(id) { return !!getEggMap()[id]; }

  /* ---------------- 국시 D-day ---------------- */
  function getExamDate() { var v = lsGet('np_exam_date'); return (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : ''; }
  function daysToExam() {
    var e = getExamDate(); if (!e) return null;
    var p = e.split('-'); var ex = Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    var t = todayKST().split('-'); var td = Date.UTC(parseInt(t[0], 10), parseInt(t[1], 10) - 1, parseInt(t[2], 10));
    return Math.round((ex - td) / 86400000);
  }
  function paintDday() {
    var b = $('ddayBtn'); if (!b) return;
    var d = daysToExam();
    if (d === null) { b.textContent = '📅 D-day 설정'; b.classList.remove('on'); }
    else if (d === 0) { b.textContent = '📅 D-DAY'; b.classList.add('on'); }
    else if (d > 0) { b.textContent = '📅 D-' + d; b.classList.add('on'); }
    else { b.textContent = '📅 D+' + Math.abs(d); b.classList.remove('on'); }
  }

  /* ---------------- 설정 시트 (닉네임 · D-day · BGM) ---------------- */
  function normNick(v) { return String(v || '').replace(/\s+/g, '').toLowerCase(); }
  function paintNickLamp() {
    var wrap = $('heroNurseWrap'); if (!wrap) return;
    var old = wrap.querySelector('#heroLamp');
    var nk = normNick(lsGet('np_nickname'));
    if (nk === '나이팅게일' || nk === 'nightingale') {
      if (!old) {
        var el = document.createElement('span');
        el.className = 'hero-lamp';
        el.id = 'heroLamp';
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML = pixSvg('lamp');
        wrap.appendChild(el);
      }
    } else if (old && old.parentNode) {
      old.parentNode.removeChild(old);
    }
  }
  function applyFontSize() { document.documentElement.setAttribute('data-fontsize', lsGet('np_fontsize') || 'normal'); }
  function applyTheme() { document.documentElement.setAttribute('data-theme', lsGet('np_theme') || 'dark'); }
  function paintSettingsButtons() {
    var fs = lsGet('np_fontsize') || 'normal';
    var th = lsGet('np_theme') || 'dark';
    var fchips = document.querySelectorAll('#setFontChips .chip');
    for (var i = 0; i < fchips.length; i++) fchips[i].classList.toggle('active', fchips[i].getAttribute('data-fs') === fs);
    var tchips = document.querySelectorAll('#setThemeChips .chip');
    for (var j = 0; j < tchips.length; j++) tchips[j].classList.toggle('active', tchips[j].getAttribute('data-theme') === th);
    if ($('setBgmBtn')) { $('setBgmBtn').textContent = '🎵 BGM ' + (BGM.isOn() ? 'ON' : 'OFF'); $('setBgmBtn').classList.toggle('active', BGM.isOn()); }
    if ($('setSfxBtn')) { $('setSfxBtn').textContent = '♪ 효과음 ' + (SFX.isOn() ? 'ON' : 'OFF'); $('setSfxBtn').classList.toggle('active', SFX.isOn()); }
    if ($('setGoalOpts')) {
      var cur = getGoal();
      $('setGoalOpts').innerHTML = [10, 20, 30, 50].map(function (v) {
        return '<button class="goal-opt' + (v === cur ? ' active' : '') + '" type="button" data-v="' + v + '">' + v + '문항</button>';
      }).join('');
    }
  }
  function paintSettings() {
    if ($('nickInput')) $('nickInput').value = lsGet('np_nickname') || '';
    if ($('examDateInput')) $('examDateInput').value = getExamDate();
    paintBgmBtn();
    paintSettingsButtons();
  }
  function collectBackup() {
    var out = {};
    try {
      for (var i = 0; i < LS.length; i++) {
        var k = LS.key(i);
        if (k && k.indexOf('np_') === 0) out[k] = LS.getItem(k);
      }
    } catch (e) {}
    return out;
  }
  function exportBackup() {
    var data = collectBackup();
    var txt = JSON.stringify(data);
    if ($('backupArea')) $('backupArea').value = txt;
    try {
      var blob = new Blob([txt], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'nursing-note-backup-' + todayKST().replace(/-/g, '') + '.json';
      document.body.appendChild(a); a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 500);
    } catch (e) {}
    showToast('백업 JSON을 만들었다 (아래 칸 · 다운로드)', 'good');
  }
  function importBackup() {
    var txt = $('backupArea') ? String($('backupArea').value || '').trim() : '';
    if (!txt) { showToast('복원할 JSON을 붙여넣어라', 'bad'); return; }
    var obj = parseJSON(txt);
    if (!obj || typeof obj !== 'object') { showToast('JSON 형식이 아니다', 'bad'); return; }
    var n = 0;
    Object.keys(obj).forEach(function (k) {
      if (k.indexOf('np_') === 0 && typeof obj[k] === 'string') { lsSet(k, obj[k]); n++; }
    });
    applyFontSize(); applyTheme(); paintDday(); paintNickLamp(); paintSettings(); updateHeader(false);
    showToast('백업 복원 완료 · ' + n + '개 항목', 'good');
  }
  var resetArmed = false;
  function handleResetClick() {
    var btn = $('resetBtn'); if (!btn) return;
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = '⚠ 한 번 더 누르면 초기화!';
      btn.classList.add('danger-armed');
      setTimeout(function () { resetArmed = false; if (btn) { btn.textContent = '⚠ 데이터 초기화'; btn.classList.remove('danger-armed'); } }, 3200);
      return;
    }
    resetArmed = false;
    var keys = [];
    try { for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (k && k.indexOf('np_') === 0) keys.push(k); } } catch (e) {}
    keys.forEach(function (k) { lsDel(k); });
    showToast('학습 데이터를 초기화했다', 'good');
    setTimeout(function () { try { location.reload(); } catch (e) {} }, 400);
  }
  function openSettingsSheet(focusId) {
    paintSettings();
    openSheet($('settingsSheet'));
    if (focusId === 'dday') { try { $('examDateInput').focus(); } catch (e) {} }
  }

  /* ---------------- BGM 버튼 ---------------- */
  function paintBgmBtn() {
    var b = $('bgmBtn'); if (!b) return;
    if (!BGM.supported()) { b.textContent = '🎵 BGM 불가'; b.disabled = true; b.classList.add('off'); return; }
    b.textContent = BGM.isOn() ? '🎵 BGM ON' : '🎵 BGM OFF';
    b.classList.toggle('off', !BGM.isOn());
    b.setAttribute('aria-pressed', BGM.isOn() ? 'true' : 'false');
  }

  /* ---------------- 통합 검색 ---------------- */
  var searchCat = 'all';
  var searchQuery = '';
  function unifiedSearch(q, cat) {
    var key = String(q || '').trim().toLowerCase();
    var res = [];
    if (!key) return res;
    var filter = cat || 'all';
    var limit = 8;
    var c1 = 0;
    for (var i = 0; i < MT.length && c1 < limit; i++) {
      var mt = MT[i];
      if (mt.hay.indexOf(key) >= 0) { res.push({ tab: 'medterms', label: '의학용어', icon: 'icon_lab', title: mt.ko + ' · ' + mt.en, sub: mt.def, q: mt.ko }); c1++; }
    }
    var c2 = 0;
    for (var j = 0; j < DRUGS.length && c2 < limit; j++) {
      var d = DRUGS[j];
      if (d.hay.indexOf(key) >= 0) { res.push({ tab: 'pharm', label: '약물', icon: 'icon_drug', title: d.name + ' · ' + d.en, sub: '해독제: ' + d.antidote + ' · ' + d.group, q: d.name }); c2++; }
    }
    var c3 = 0;
    for (var k = 0; k < SKILLS.length && c3 < limit; k++) {
      var s = SKILLS[k];
      if (s.hay.indexOf(key) >= 0) { res.push({ tab: 'skills', label: '핵심 술기', icon: 'icon_heart', title: s.title, sub: s.point, q: s.title }); c3++; }
    }
    var c4 = 0;
    for (var m = 0; m < DX.length && c4 < limit; m++) {
      var x = DX[m];
      if ((x.ko + ' ' + x.en + ' ' + x.def).toLowerCase().indexOf(key) >= 0) { res.push({ tab: 'nanda', label: 'NANDA', icon: 'icon_nanda', title: x.ko + ' · ' + x.en, sub: x.def, q: x.ko }); c4++; }
    }
    var c5 = 0;
    for (var n = 0; n < LAB_INDEX.length && c5 < limit; n++) {
      var l = LAB_INDEX[n];
      if (((l.n || '') + ' ' + (l.en || '') + ' ' + (l.tip || '') + ' ' + (l.hi || '') + ' ' + (l.lo || '')).toLowerCase().indexOf(key) >= 0) {
        res.push({ tab: 'labs', label: '임상검사', icon: 'icon_lab', title: l.n + (l.en ? ' (' + l.en + ')' : ''), sub: '참고치 ' + labRefText(l), q: l.n }); c5++;
      }
    }
    if (filter && filter !== 'all') res = res.filter(function (r) { return r.label === filter; });
    return res;
  }
  function getRecentSearches() { var v = parseJSON(lsGet('np_recent_search')); return Array.isArray(v) ? v : []; }
  function pushRecentSearch(q) {
    q = String(q || '').trim(); if (!q) return;
    var list = getRecentSearches().filter(function (x) { return x !== q; });
    list.unshift(q); if (list.length > 5) list = list.slice(0, 5);
    lsSet('np_recent_search', JSON.stringify(list));
  }
  function paintSearchChips() {
    var c = $('searchCatChips');
    if (c) {
      var btns = c.querySelectorAll('.chip');
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('active', btns[i].getAttribute('data-sc') === searchCat);
    }
    var r = $('searchRecentChips');
    if (r) {
      var recent = getRecentSearches();
      r.innerHTML = recent.length ? ('<span class="recent-label">최근 검색</span>' + recent.map(function (q) {
        return '<button class="chip" type="button" data-recent="' + esc(q) + '">' + esc(q) + '</button>';
      }).join('')) : '';
    }
  }
  function runUnifiedSearch(q) {
    var box = $('searchResults'); if (!box) return;
    var key = String(q || '').trim();
    searchQuery = key;
    paintSearchChips();
    if (!key) { box.innerHTML = '<div class="empty">의학용어 · 약물 · 술기 · NANDA · 임상검사를 한 번에 검색한다.<br>예: 칼륨, 날록손, 흡인, 낙상, 산소</div>'; return; }
    var res = unifiedSearch(key, searchCat);
    if (!res.length) { box.innerHTML = '<div class="empty">검색 결과가 없다.</div>'; return; }
    var counts = {};
    res.forEach(function (r) { counts[r.label] = (counts[r.label] || 0) + 1; });
    var summary = Object.keys(counts).map(function (l) { return l + ' ' + counts[l]; }).join(' · ');
    box.innerHTML = '<div class="result-count">' + esc(summary) + ' (총 ' + res.length + '건)</div>' + res.map(function (r) {
      return '<button class="search-item" type="button" data-tab="' + r.tab + '" data-q="' + esc(r.q) + '">' +
        '<span class="search-badge">' + esc(r.label) + '</span>' +
        '<span class="search-main"><b>' + esc(r.title) + '</b><small>' + esc(r.sub) + '</small></span>' +
      '</button>';
    }).join('');
  }
  function gotoSearchResult(tab, q) {
    pushRecentSearch(searchQuery);
    closeSheet($('searchSheet'));
    switchTab(tab);
    if (tab === 'medterms') {
      mtSys = 'all'; mtCat = 'all'; mtFavOnly = false; mtQuery = q; mtMode = 'dict';
      if ($('mtSearch')) $('mtSearch').value = q;
      renderMtMode(); renderMtSysChips(); renderMtCatChips(); renderMtFavChip(); renderMtList();
    } else if (tab === 'pharm') {
      phGroup = 'all'; phQuery = q;
      if ($('phSearch')) $('phSearch').value = q;
      renderPhGroupChips(); renderPhArea();
    } else if (tab === 'skills') {
      skCat = 'all'; skQuery = q;
      if ($('skSearch')) $('skSearch').value = q;
      renderSkCatChips(); renderSkList();
    } else if (tab === 'nanda') {
      nandaDomain = 'all'; nandaClass = 'all'; nandaQuery = q;
      if ($('nandaSearch')) $('nandaSearch').value = q;
      renderNandaDomainChips(); renderNandaClassChips(); renderNandaList();
    } else if (tab === 'labs') {
      labCat = 'all'; labQuery = q;
      if ($('labSearch')) $('labSearch').value = q;
      renderLabCats(); renderLabList();
    }
  }

  /* ---------------- 오늘의 한 문제 ---------------- */
  function maybeDailyQuestion() {
    if (lsGet('np_daily_q_day') === todayKST()) return;
    if (hiddenStage) { setTimeout(maybeDailyQuestion, 2500); return; }
    if (document.querySelector('.sheet-backdrop:not(.hidden)')) { setTimeout(maybeDailyQuestion, 2000); return; }
    openDailyQuestion();
  }
  function openDailyQuestion() {
    lsSet('np_daily_q_day', todayKST());
    var wrongNotes = listWrongNotes().filter(function (n) { return !n.r; });
    var weakSubs = [];
    wrongNotes.forEach(function (n) {
      var s = wrongNoteSubjects(n);
      s.forEach(function (x) { if (weakSubs.indexOf(x) < 0) weakSubs.push(x); });
    });
    var pool = QUIZ_INDEX.filter(function (e) { return weakSubs.length && weakSubs.indexOf(e.subjId) >= 0; });
    if (!pool.length) pool = QUIZ_INDEX.filter(function (e) { return !lsGet(e.key); });
    if (!pool.length) pool = QUIZ_INDEX.slice();
    var e = pool[Math.floor(Math.random() * pool.length)];
    var order = orderFor('daily_' + e.uid + '_' + todayKST(), e.item);
    var body = $('dailyQBody'); if (!body) return;
    var answered = false, chosen = -1;
    function paint() {
      body.innerHTML =
        '<div class="daily-q-head"><span class="badge badge-cat">' + esc(e.subjName) + ' · ' + esc(e.chapName) + '</span><span class="daily-q-reward">정답 +6 EXP</span></div>' +
        buildQuestionHTML(e.item, order, answered, chosen, '오늘의 한 문제', '', '닫기');
      bindQuestionEvents(body, function (i) {
        if (answered) return;
        answered = true; chosen = i;
        var ok = order[i] === e.item.a;
        lsSet('np_daily_q_day', todayKST());
        recordAnswer(e.uid, ok, 6, 2);
        if (ok) {
          if (getWrongNote(e.uid)) resolveWrongNote(e.uid, true);
          burstConfetti(window.innerWidth / 2, window.innerHeight * 0.4, 30);
        } else {
          lsSet(e.key, 'w');
          writeWrongForEntry(e, false);
          profHammer();
        }
        paint();
      }, function () { closeSheet($('dailyQSheet')); });
    }
    paint();
    openSheet($('dailyQSheet'));
  }

  /* ---------------- 학습 통계 ---------------- */
  function openStatsSheet() {
    renderStatsSheet();
    openSheet($('statsSheet'));
    var body = $('statsBody');
    if (body && !body.getAttribute('data-wired')) {
      body.setAttribute('data-wired', '1');
      body.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('.stat-review-btn') : null;
        if (!b) return;
        var sid = b.getAttribute('data-subj');
        closeSheet($('statsSheet'));
        switchTab('quiz');
        if (sid) openQuizSubject(sid);
      });
    }
  }
  function renderStatsSheet() {
    var box = $('statsBody'); if (!box) return;
    var rows = QUIZ.map(function (s) {
      var st = subjectStats(s);
      var acc = st.done ? Math.round(st.correct / st.done * 100) : 0;
      return { s: s, st: st, acc: acc };
    });
    var tried = rows.filter(function (r) { return r.st.done > 0; });
    var weakSorted = (tried.length ? tried : rows).slice().sort(function (a, b) { return a.acc - b.acc || a.st.done - b.st.done; });
    var log = parseJSON(lsGet('np_daily_log')) || {};
    var days = weekDates();
    var maxA = 1;
    days.forEach(function (d) { var v = log[d] ? log[d].a || 0 : 0; if (v > maxA) maxA = v; });
    var weekBars = days.map(function (d) {
      var v = log[d] ? log[d].a || 0 : 0;
      var h = Math.max(3, Math.round(v / maxA * 100));
      return '<div class="stat-col"><span class="stat-col-v">' + v + '</span><div class="stat-col-bar"><i style="height:' + h + '%"></i></div><span class="stat-col-d">' + d.slice(5).replace('-', '/') + '</span></div>';
    }).join('');
    // 28일 스트릭 히트맵
    var heat = '';
    for (var hi = 27; hi >= 0; hi--) {
      var hd = dateAdd(todayKST(), -hi);
      var hv = log[hd] ? log[hd].a || 0 : 0;
      var lv = hv === 0 ? 0 : (hv < 5 ? 1 : (hv < 15 ? 2 : (hv < 30 ? 3 : 4)));
      heat += '<span class="heat-cell heat-' + lv + '" title="' + hd + ' · ' + hv + '문항"></span>';
    }
    var bl = getBossLog();
    var thisMonth = todayKST().slice(0, 7);
    var stars = Object.keys(bl).filter(function (k) { return k.indexOf(thisMonth) === 0; }).length;
    var exp = getExp(), lvNow = levelOf(exp), tierNow = nurseTierFor(lvNow);
    var owned = getOwned();
    var gachaPct = Math.round(GACHA_ITEMS.filter(function (it) { return owned.indexOf(it.id) >= 0; }).length / GACHA_ITEMS.length * 100);
    var qs = quizStats(), cs = caseStats();
    box.innerHTML =
      '<div class="stats-top"><div class="stats-kpi"><b>' + (qs.done + cs.done) + '</b><span>푼 문항</span></div>' +
        '<div class="stats-kpi"><b>' + (getExp()) + '</b><span>누적 EXP</span></div>' +
        '<div class="stats-kpi"><b>' + (getStreak().n || 0) + '일</b><span>연속학습</span></div>' +
        '<div class="stats-kpi"><b>' + gachaPct + '%</b><span>가챠 수집률</span></div></div>' +
      '<div class="stats-meta-row">🧬 진화: <b>Lv.' + lvNow + ' ' + esc(tierNow.name) + '</b> (' + tierNow.idx + '/15단계) · ⭐ 이번 달 보스 별: <b>' + stars + '개</b></div>' +
      '<div class="stats-section-title">과목별 정답률</div>' +
      rows.map(function (r) {
        return '<div class="stat-row"><span class="stat-name">' + esc(r.s.name.replace('간호학', '')) + '</span>' +
          '<span class="stat-bar"><i style="width:' + r.acc + '%"></i></span>' +
          '<span class="stat-val">' + (r.st.done ? r.acc + '%' : '–') + ' <small>' + r.st.done + '/' + r.st.total + '</small></span></div>';
      }).join('') +
      '<div class="stats-section-title">약한 과목 TOP 3 — 지금 복습</div>' +
      weakSorted.slice(0, 3).map(function (r) {
        return '<div class="stat-weak-row"><span><b>' + esc(r.s.name) + '</b> · ' + (r.st.done ? ('정답률 ' + r.acc + '%') : '아직 안 풀었음') + '</span>' +
          '<button class="mini-btn stat-review-btn" type="button" data-subj="' + r.s.id + '">지금 복습</button></div>';
      }).join('') +
      '<div class="stats-section-title">최근 7일 학습량 (푼 문항)</div>' +
      '<div class="week-bars">' + weekBars + '</div>' +
      '<div class="stats-section-title">28일 연속학습 히트맵</div>' +
      '<div class="heat-grid">' + heat + '</div>' +
      '<div class="stat-foot">푼 문항 수·정답률은 저장된 풀이 기록에서 집계한다. 최근 7일·28일 기록은 업데이트 이후부터 쌓인다.</div>';
  }

  /* ---------------- 모의고사 (50문항 · 60분 · 즉시 피드백 없음 · 저장/이어하기) ---------------- */
  var MOCK_PICK = { adult: 14, maternal: 6, child: 6, community: 6, psych: 6, mgmt: 6, fund: 4, law: 2 };
  var MOCK_MINUTES = 60;
  var MOCK_SAVE_KEY = 'np_mock_save';
  function startMockExam() {
    var saved = parseJSON(lsGet(MOCK_SAVE_KEY));
    if (saved && Array.isArray(saved.uids) && saved.pos < saved.uids.length && saved.at && (Date.now() - saved.at < 24 * 3600 * 1000)) {
      var byUid = {};
      QUIZ_INDEX.forEach(function (e) { byUid[e.uid] = e; });
      var rq = [];
      saved.uids.forEach(function (u) { if (byUid[u]) rq.push(byUid[u]); });
      if (rq.length) {
        quizSession = null;
        mockExam = {
          queue: rq, pos: saved.pos || 0, answered: false, chosen: null,
          correct: saved.correct || 0, wrong: saved.wrong || 0, wrongEntries: [],
          perSubj: saved.perSubj || {}, timeLeft: saved.timeLeft != null ? saved.timeLeft : MOCK_MINUTES * 60,
          total: MOCK_MINUTES * 60, tickId: null, bonusGiven: false
        };
        $('quizHome').classList.add('hidden');
        $('quizChapters').classList.add('hidden');
        $('quizRunner').classList.remove('hidden');
        renderMockShell();
        mockExam.tickId = setInterval(mockTick, 1000);
        $('panel-quiz').scrollIntoView({ block: 'start' });
        showToast('저장된 모의고사를 이어서 진행한다', 'good');
        return;
      }
    }
    quizSession = null;
    var queue = [];
    QUIZ.forEach(function (sub) {
      var n = MOCK_PICK[sub.id] || 0; if (!n) return;
      var entries = QUIZ_INDEX.filter(function (e) { return e.subjId === sub.id; });
      shuffleArr(entries).slice(0, n).forEach(function (e) { queue.push(e); });
    });
    queue = shuffleArr(queue);
    mockExam = {
      queue: queue, pos: 0, answered: false, chosen: null,
      correct: 0, wrong: 0, wrongEntries: [],
      perSubj: {}, timeLeft: MOCK_MINUTES * 60, total: MOCK_MINUTES * 60, tickId: null, bonusGiven: false
    };
    $('quizHome').classList.add('hidden');
    $('quizChapters').classList.add('hidden');
    $('quizRunner').classList.remove('hidden');
    renderMockShell();
    mockExam.tickId = setInterval(mockTick, 1000);
    $('panel-quiz').scrollIntoView({ block: 'start' });
  }
  function saveMockExam() {
    if (!mockExam || !mockExam.tickId) return;
    lsSet(MOCK_SAVE_KEY, JSON.stringify({
      at: Date.now(), uids: mockExam.queue.map(function (e) { return e.uid; }),
      pos: mockExam.pos, correct: mockExam.correct, wrong: mockExam.wrong,
      perSubj: mockExam.perSubj, timeLeft: mockExam.timeLeft
    }));
  }
  function exitMockExam() {
    saveMockExam();
    if (mockExam && mockExam.tickId) { clearInterval(mockExam.tickId); mockExam.tickId = null; }
    mockExam = null;
    $('quizRunner').classList.add('hidden');
    $('quizHome').classList.remove('hidden');
    renderQuizHome();
    showToast('모의고사를 저장했다 — 다음에 이어서 풀 수 있다', 'good');
  }
  function mockClockText(sec) { var s = Math.max(0, sec); return Math.floor(s / 60) + ':' + pad2(s % 60); }
  function renderMockShell() {
    $('quizRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="mockExitBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>나가기 (저장)</button>' +
        '<span class="ctx-tag">국시 모의고사 · ' + mockExam.queue.length + '문항 · ' + MOCK_MINUTES + '분 · 즉시 피드백 없음</span>' +
      '</div>' +
      '<div class="mock-top-row"><span class="hud-chip">남은 시간 <b id="mockClock">' + mockClockText(mockExam.timeLeft) + '</b></span>' +
      '<div class="prog-wrap" style="flex:1;margin:0"><div class="prog"><i id="qProgBar"></i></div><span class="prog-text" id="qProgText"></span></div></div>' +
      '<div id="quizQArea"></div>';
    $('mockExitBtn').addEventListener('click', exitMockExam);
    renderMockQuestion();
  }
  function updateMockProgress() {
    if (!mockExam) return;
    var m = mockExam;
    var bar = $('qProgBar'), txt = $('qProgText');
    if (bar) bar.style.width = (m.queue.length ? Math.round(m.pos / m.queue.length * 100) : 0) + '%';
    if (txt) txt.textContent = Math.min(m.pos + 1, m.queue.length) + ' / ' + m.queue.length;
    if ($('mockClock')) $('mockClock').textContent = mockClockText(m.timeLeft);
  }
  function mockTick() {
    if (!mockExam) return;
    mockExam.timeLeft--;
    if ($('mockClock')) $('mockClock').textContent = mockClockText(mockExam.timeLeft);
    if (mockExam.timeLeft % 10 === 0) saveMockExam();
    if (mockExam.timeLeft <= 0) {
      if (mockExam.tickId) { clearInterval(mockExam.tickId); mockExam.tickId = null; }
      renderMockSummary($('quizQArea'));
    }
  }
  function renderMockQuestion() {
    var m = mockExam; if (!m) return;
    var area = $('quizQArea'); if (!area) return;
    updateMockProgress();
    if (m.pos >= m.queue.length) { if (m.tickId) { clearInterval(m.tickId); m.tickId = null; } renderMockSummary(area); return; }
    var e = m.queue[m.pos];
    var order = orderFor('mock_' + e.uid, e.item);
    area.innerHTML = buildQuestionHTML(e.item, order, false, -1, esc(e.subjName) + ' · ' + esc(e.chapName) + ' · ' + (m.pos + 1) + ' / ' + m.queue.length, '', '');
    bindQuestionEvents(area, function (i) {
      if (m.answered) return;
      m.answered = true;
      var ok = order[i] === e.item.a;
      if (!m.perSubj[e.subjId]) m.perSubj[e.subjId] = { c: 0, n: 0 };
      m.perSubj[e.subjId].n++;
      if (ok) { m.correct++; if (getWrongNote(e.uid)) resolveWrongNote(e.uid, true); }
      else { m.wrong++; m.wrongEntries.push(e); writeWrongForEntry(e, true); }
      recordAnswer(e.uid, ok, 10, 3);
      var btns = area.querySelectorAll('.opt');
      for (var k = 0; k < btns.length; k++) { btns[k].disabled = true; if (k === i) btns[k].classList.add('sel'); }
      m.pos++; m.answered = false; m.chosen = null;
      saveMockExam();
      setTimeout(function () { if (mockExam) renderMockQuestion(); }, 170);
    }, function () {});
  }
  function renderMockSummary(area) {
    if (!mockExam || !area) return;
    var m = mockExam;
    var total = m.correct + m.wrong;
    var pct = total ? Math.round(m.correct / total * 100) : 0;
    var bonus = 0;
    if (pct >= 80 && !m.bonusGiven) {
      m.bonusGiven = true; bonus = 30;
      lsSet('np_exp', String(getExp() + bonus));
      updateHeader(false);
      SFX.play('level');
      centerConfetti(60);
    }
    lsDel(MOCK_SAVE_KEY);
    var subs = QUIZ.filter(function (sub) { return m.perSubj[sub.id]; }).map(function (sub) {
      var p = m.perSubj[sub.id]; var acc = p.n ? Math.round(p.c / p.n * 100) : 0;
      return { id: sub.id, name: sub.name, acc: acc, c: p.c, n: p.n };
    });
    var weakList = subs.slice().sort(function (a, b) { return a.acc - b.acc; }).slice(0, 3);
    area.innerHTML =
      '<div class="score-box">' +
        '<div class="score-label">국시 모의고사 결과</div>' +
        '<div class="score-num">' + m.correct + ' / ' + total + ' 정답 · ' + pct + '%</div>' +
        '<div class="score-sub">' + (bonus ? '80% 이상 달성! 보너스 +' + bonus + ' EXP · ' : '') + '틀린 문항 ' + m.wrong + '개는 오답 도감에 자동 수집되었다.' + '</div>' +
      '</div>' +
      '<div class="stats-section-title">과목별 정답률</div>' +
      '<div class="mock-sub-list">' + subs.map(function (s) {
        return '<div class="stat-row"><span class="stat-name">' + esc(s.name.replace('간호학', '')) + '</span><span class="stat-bar"><i style="width:' + s.acc + '%"></i></span><span class="stat-val">' + s.acc + '% <small>' + s.c + '/' + s.n + '</small></span></div>';
      }).join('') + '</div>' +
      (weakList.length ? '<div class="stat-weak">💡 약한 과목 추천: ' + weakList.map(function (s) { return esc(s.name.replace('간호학', '')) + ' ' + s.acc + '%'; }).join(' · ') + ' — 이 과목부터 복습하자!</div>' : '') +
      '<div class="next-row">' +
        '<button class="primary-btn" id="mockRetryBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-repeat"></use></svg>새 모의고사</button>' +
        '<button class="pill-btn" id="mockHomeBtn" type="button">퀴즈 홈으로</button>' +
      '</div>';
    $('mockRetryBtn').addEventListener('click', function () { if (mockExam && mockExam.tickId) clearInterval(mockExam.tickId); mockExam = null; startMockExam(); });
    $('mockHomeBtn').addEventListener('click', function () { mockExam = null; $('quizRunner').classList.add('hidden'); $('quizHome').classList.remove('hidden'); renderQuizHome(); });
  }

  /* ---------------- 일일·주간 퀘스트 ---------------- */
  var DAILY_QUESTS = [
    { id: 'q20', name: '오늘 20문항 풀기', target: 20, reward: { exp: 10 }, prog: function () { return Math.min(20, getToday().keys.length); } },
    { id: 'win', name: '보스 격파 또는 게임 1판 완료', target: 1, reward: { coin: 1 }, prog: function () { return getQuestObj().win ? 1 : 0; } },
    { id: 'wn', name: '오답 몬스터 5개 복습(해결)', target: 5, reward: { exp: 10 }, prog: function () { return Math.min(5, getQuestObj().wnIds.length); } },
    { id: 'flash', name: '암기카드 세트 1회 열기', target: 1, reward: { exp: 5 }, prog: function () { return getQuestObj().flash ? 1 : 0; } },
    { id: 'perfect', name: '과목 퀴즈 한 세션 만점', target: 1, reward: { coin: 1 }, prog: function () { return getQuestObj().perfect ? 1 : 0; } }
  ];
  function getQuestObj() {
    var v = parseJSON(lsGet('np_quest_' + todayKST()));
    if (!v || typeof v !== 'object') v = {};
    if (!v.claimed) v.claimed = {};
    if (!Array.isArray(v.wnIds)) v.wnIds = [];
    return v;
  }
  function saveQuestObj(q) { lsSet('np_quest_' + todayKST(), JSON.stringify(q)); }
  function questMark(kind, val) {
    var q = getQuestObj();
    if (kind === 'win') q.win = true;
    else if (kind === 'flash') q.flash = true;
    else if (kind === 'perfect') q.perfect = true;
    else if (kind === 'wn' && val && q.wnIds.indexOf(val) < 0) q.wnIds.push(val);
    saveQuestObj(q);
    if ($('questPanel')) renderQuestPanel();
  }
  function isoWeekKey(dstr) {
    var p = (dstr || todayKST()).split('-');
    var d = new Date(Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10)));
    var day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    var y = d.getUTCFullYear();
    var start = Date.UTC(y, 0, 1);
    var wk = Math.ceil((((d - start) / 86400000) + 1) / 7);
    return y + '-W' + (wk < 10 ? '0' : '') + wk;
  }
  function weekDates() { var out = []; for (var i = 6; i >= 0; i--) out.push(dateAdd(todayKST(), -i)); return out; }
  function weeklyProgress() {
    var log = parseJSON(lsGet('np_daily_log')) || {};
    var days = weekDates(), qs = 0;
    days.forEach(function (d) { if (log[d]) qs += log[d].a || 0; });
    var bl = getBossLog(), bc = 0;
    days.forEach(function (d) { if (bl[d]) bc++; });
    var streak = getStreak().n || 0;
    var wk = isoWeekKey();
    var claimed = lsGet('np_weekly_claim') === wk;
    return { week: wk, qs: qs, boss: bc, streak: streak, claimed: claimed, canClaim: qs >= 100 && bc >= 3 && streak >= 7 };
  }
  function grantReward(rw) {
    if (!rw) return;
    if (rw.exp) { lsSet('np_exp', String(getExp() + rw.exp)); }
    if (rw.coin) { setCoins(getCoins() + rw.coin); }
    updateHeader(false);
  }
  function renderQuestPanel() {
    var el = $('questPanel'); if (!el) return;
    var q = getQuestObj();
    var wp = weeklyProgress();
    var rows = DAILY_QUESTS.map(function (d) {
      var pr = Math.min(d.target, d.prog ? d.prog() : 0);
      var done = pr >= d.target;
      var claimed = !!q.claimed[d.id];
      var rw = d.reward.exp ? ('+ ' + d.reward.exp + ' EXP') : ('+ ' + d.reward.coin + ' 🪙');
      return '<div class="quest-item' + (claimed ? ' done' : '') + '">' +
        '<div class="qmain"><b>' + esc(d.name) + '</b><span class="qprog">' + pr + ' / ' + d.target + ' · 보상 ' + rw + '</span></div>' +
        (claimed ? '<span class="quest-claimed">완료</span>' :
          '<button class="mini-btn quest-claim" type="button" data-q="' + d.id + '"' + (done ? '' : ' disabled') + '>' + (done ? '받기' : '진행 중') + '</button>') +
      '</div>';
    }).join('');
    el.innerHTML =
      '<div class="quest-head"><b>🗒️ 오늘의 퀘스트</b><span>' + todayKST().slice(5).replace('-', '/') + ' · 매일 초기화</span></div>' +
      rows +
      '<div class="quest-week">' +
        '<div class="qmain"><b>주간 퀘스트 · 주간 리포트</b><span class="qprog">문항 ' + wp.qs + '/100 · 보스 ' + wp.boss + '/3 · 연속학습 ' + wp.streak + '/7일 · 보상 +3 🪙</span></div>' +
        (wp.claimed ? '<span class="quest-claimed">완료</span>' : '<button class="mini-btn quest-claim" id="weeklyClaimBtn" type="button"' + (wp.canClaim ? '' : ' disabled') + '>' + (wp.canClaim ? '받기' : '진행 중') + '</button>') +
      '</div>';
    var btns = el.querySelectorAll('.quest-claim[data-q]');
    for (var i = 0; i < btns.length; i++) {
      (function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-q'); var def = null;
          DAILY_QUESTS.forEach(function (d) { if (d.id === id) def = d; });
          if (!def) return;
          var pr = Math.min(def.target, def.prog ? def.prog() : 0);
          var qq = getQuestObj();
          if (pr < def.target || qq.claimed[id]) return;
          qq.claimed[id] = true; saveQuestObj(qq);
          grantReward(def.reward);
          SFX.play(def.reward.coin ? 'coin' : 'badge');
          showToast('퀘스트 완료! ' + (def.reward.coin ? ('코인 +' + def.reward.coin) : ('EXP +' + def.reward.exp)), 'good');
          renderQuestPanel();
        });
      })(btns[i]);
    }
    var wb = $('weeklyClaimBtn');
    if (wb) wb.addEventListener('click', function () {
      var w = weeklyProgress();
      if (!w.canClaim || w.claimed) return;
      lsSet('np_weekly_claim', w.week);
      setCoins(getCoins() + 3);
      updateHeader(false);
      SFX.play('coin');
      showToast('주간 리포트 보상! 🪙 코인 +3', 'good');
      renderQuestPanel();
    });
  }

  /* ---------------- 이펙트: 콤보·레벨업·보스·가챠 ---------------- */
  function edgeGlow(level) {
    if (REDUCE_MOTION) return;
    var el = document.createElement('div');
    el.className = 'fx-edge level-' + level;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
  }
  function comboMilestone(combo) {
    if (combo !== 10 && combo !== 20 && combo !== 30) return;
    edgeGlow(combo >= 30 ? 3 : (combo >= 20 ? 2 : 1));
    SFX.play('milestone');
    if (combo === 30) {
      flashScreen();
      fireworksShow(5);
      showToast('🌈 30콤보! 무지개 화력 발동!', 'good');
      setEgg('combo30');
    } else {
      comboPop(combo + ' COMBO!! ' + (combo === 20 ? '불꽃 집중!' : '콤보 글로우!'));
    }
  }
  function fireworksShow(times) {
    if (REDUCE_MOTION) return;
    var n = times || 4;
    for (var i = 0; i < n; i++) {
      (function (k) {
        setTimeout(function () {
          var x = window.innerWidth * (0.12 + 0.76 * Math.random());
          var y = window.innerHeight * (0.12 + 0.45 * Math.random());
          burstConfetti(x, y, 36);
        }, k * 230);
      })(i);
    }
  }
  function mythicShow() {
    var el = document.createElement('div');
    el.className = 'mythic-fx';
    el.innerHTML = '<div class="mythic-text">MYTHIC</div><div class="mythic-sub">신화 등급 등장!!</div>';
    document.body.appendChild(el);
    flashScreen();
    fireworksShow(8);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2400);
  }
  function showProfSigh() {
    var layer = document.createElement('div');
    layer.className = 'sigh-layer';
    layer.innerHTML =
      '<div class="sigh-stage"><div class="sigh-prof">' + pixSvg('prof') + '</div>' +
      '<div class="sigh-bubble">“포기란 없다… 다음엔 맞혀 보거라.”</div>' +
      '<div class="sigh-sub">숨은 업적 · 누적 오답 100 · 위로 코인 +1</div></div>';
    document.body.appendChild(layer);
    SFX.play('sigh');
    setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 2200);
  }

  /* ---------------- 이스터에그 ---------------- */
  function triggerProfDance() {
    var face = document.querySelector('#profPanel .pp-face');
    if (face) { face.classList.add('dance'); setTimeout(function () { face.classList.remove('dance'); }, 1900); }
    SFX.play('dance');
    centerConfetti(44);
    showToast('♪ 교수님이 8비트 댄스를 춘다!', 'good');
    setEgg('prof_dance');
    if (lsGet('np_egg_prof_day') !== todayKST()) {
      lsSet('np_egg_prof_day', todayKST());
      setCoins(getCoins() + 1);
      updateHeader(false);
      setTimeout(function () { showToast('🪙 오늘의 첫 댄스 보상 +1', 'good'); SFX.play('coin'); }, 700);
    }
  }
  function bindProfTap() {
    var face = document.querySelector('#profPanel .pp-face');
    if (!face) return;
    face.style.cursor = 'pointer';
    face.addEventListener('click', function () {
      profTapCount++;
      if (profTapTimer) clearTimeout(profTapTimer);
      profTapTimer = setTimeout(function () { profTapCount = 0; }, 2600);
      if (profTapCount >= 10) {
        profTapCount = 0;
        if (profTapTimer) { clearTimeout(profTapTimer); profTapTimer = null; }
        triggerProfDance();
      }
    });
  }
  function triggerNurseHearts() {
    var el = document.createElement('div');
    el.className = 'heart-burst';
    var h = '';
    for (var i = 0; i < 12; i++) h += '<span class="heart-p" style="--i:' + i + '">♥</span>';
    el.innerHTML = h;
    document.body.appendChild(el);
    SFX.play('heartBig');
    showToast('간호사: “여기까지가 내 매력이야! ♥”', 'good');
    setEgg('nurse_hearts');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
  }
  function bindNurseTap() {
    var row = $('nurseRow'); if (!row) return;
    row.addEventListener('click', function () {
      nurseTapCount++;
      if (nurseTapTimer) clearTimeout(nurseTapTimer);
      if (nurseTapCount >= 7) {
        nurseTapCount = 0; nurseTapTimer = null;
        triggerNurseHearts();
        return;
      }
      nurseTapTimer = setTimeout(function () { nurseTapCount = 0; openNurseSheet(); }, 330);
    });
  }
  function triggerRainbowMode() {
    document.body.classList.add('rainbow-mode');
    lsSet('np_rainbow_until', String(Date.now() + 60000));
    setTimeout(function () { document.body.classList.remove('rainbow-mode'); }, 60000);
    SFX.play('rainbow');
    centerConfetti(80);
    showToast('🌈 레인보우 모드 1분!', 'good');
    setEgg('rainbow');
  }
  function maybeRestoreRainbow() {
    var until = parseInt(lsGet('np_rainbow_until') || '0', 10) || 0;
    if (until > Date.now()) {
      document.body.classList.add('rainbow-mode');
      setTimeout(function () { document.body.classList.remove('rainbow-mode'); }, until - Date.now());
    }
  }
  function bindKonami() {
    var cards = document.querySelectorAll('#nurseTierList .tier-card');
    var seq = [5, 4, 3, 2, 1];
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', function () {
          var tier = parseInt(card.getAttribute('data-tier'), 10);
          var now = Date.now();
          if (now - konamiAt > 6000) konamiSeq = [];
          konamiAt = now;
          if (tier === seq[konamiSeq.length]) konamiSeq.push(tier);
          else konamiSeq = (tier === 5) ? [5] : [];
          if (konamiSeq.length === 5) {
            konamiSeq = [];
            triggerRainbowMode();
          }
        });
      })(cards[i]);
    }
  }
  function showNightBanner() {
    var h = kstHourNow();
    if (!(h >= 0 && h < 5)) return;
    if (lsGet('np_night_banner_day') === todayKST()) return;
    lsSet('np_night_banner_day', todayKST());
    setEgg('night_banner');
    document.body.classList.add('night-shift');
    var wrap = document.querySelector('.wrap');
    if (wrap && !$('nightBanner')) {
      var el = document.createElement('div');
      el.className = 'night-banner';
      el.id = 'nightBanner';
      el.innerHTML = '🌙 <b>야간 당직 모드</b> — 새벽 공부엔 커피 한 잔 ☕ · 오늘도 수고해요';
      wrap.insertBefore(el, wrap.firstChild);
    }
  }
  function checkMidnightWorker(perfect) {
    if (!perfect || hasEgg('night_worker')) return;
    var h = kstHourNow(), m = kstMinNow();
    if (h === 0 && m <= 5) {
      setEgg('night_worker');
      showToast('🌙 숨은 업적 달성: 야간 근무자', 'good');
      SFX.play('badge');
      centerConfetti(60);
      checkBadges();
    }
  }
  function totalWrongCount() {
    var n = listWrongNotes(), sum = 0;
    for (var i = 0; i < n.length; i++) sum += (n[i].n || 1);
    return sum;
  }
  function checkWrongEgg() {
    if (hasEgg('wrong100')) return;
    if (totalWrongCount() >= 100) {
      setEgg('wrong100');
      setCoins(getCoins() + 1);
      updateHeader(false);
      setTimeout(showProfSigh, 450);
    }
  }

  /* ---------------- 신규 게임 1: 심전도 응급 판독 ---------------- */
  function ecgPts(kind) {
    var pts = [], base = 38;
    function p(x, y) { pts.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]); }
    function beat(x, amp, st) {
      st = st || 0;
      p(x, base); p(x + 4, base); p(x + 8, base - 4); p(x + 12, base);
      p(x + 14, base); p(x + 15, base + 3); p(x + 17, base - amp); p(x + 19, base + 4);
      p(x + 20, base + st * 2); p(x + 24, base + st * 2);
      p(x + 27, base - 5 - st); p(x + 30, base); p(x + 34, base);
    }
    function line(x1, y1, x2, y2) { p(x1, y1); p(x2, y2); }
    var i, x;
    if (kind === 'nsr') { p(0, base); beat(18, 18); beat(90, 18); beat(162, 18); p(220, base); }
    else if (kind === 'brady') { p(0, base); beat(34, 18); beat(128, 18); p(220, base); }
    else if (kind === 'svt') { p(0, base); for (i = 0; i < 6; i++) { x = 10 + i * 34; p(x, base); p(x + 4, base + 2); p(x + 7, base - 16); p(x + 10, base + 5); p(x + 14, base); p(x + 20, base - 3); p(x + 24, base); } p(220, base); }
    else if (kind === 'afib') {
      /* 불규칙 QRS + 기저의 미세 심방세동파 — x 단조 증가 순서로 한 번에 생성 */
      var afQ = [24, 60, 100, 128, 176, 202];
      var afI = 0, afX = 0;
      p(0, base);
      while (afX < 216) {
        if (afI < afQ.length && afQ[afI] <= afX + 4) {
          var aq = afQ[afI];
          if (aq > afX) p(aq, base);
          p(aq + 3, base + 3); p(aq + 6, base - 17); p(aq + 9, base + 4); p(aq + 12, base);
          afX = aq + 12; afI++;
        } else {
          afX += 4;
          p(afX, base + (Math.floor(afX / 8) % 2 === 0 ? -2 : 2));
        }
      }
      p(220, base);
    }
    else if (kind === 'vt') { p(0, base); for (x = 4; x <= 216; x += 3) p(x, base + Math.sin((x - 4) / 16) * 20); }
    else if (kind === 'vf') {
      var vf = [38, 24, 46, 18, 50, 28, 40, 12, 44, 30, 52, 20, 36, 16, 48, 26, 40, 10, 46, 32, 38, 22, 50, 28, 42, 14, 48, 30, 38, 20, 44, 26, 40, 18, 50, 28, 42, 22, 46, 30];
      p(0, base); vf.forEach(function (y, idx) { p(6 + idx * 5.4, y); }); p(220, base);
    }
    else if (kind === 'asystole') { p(0, base); p(40, base); p(44, base + 1); p(48, base); p(100, base); p(103, base - 1); p(106, base); p(220, base); }
    else if (kind === 'stemi' || kind === 'stemi_inf') { p(0, base); beat(18, 18, 6); beat(90, 18, 6); beat(162, 18, 6); p(220, base); }
    else if (kind === 'flutter') {
      /* 톱니모양 F파와 일정 간격 QRS를 x 단조 증가 순서로 병합 */
      var flQ = [30, 80, 130, 180];
      var flWave = [];
      for (x = 0; x < 220; x += 10) {
        if (x > 0) flWave.push([x - 3, base + 2]);
        if (x <= 210) { flWave.push([x + 2, base - 6]); flWave.push([x + 6, base]); }
      }
      p(0, base);
      var flI = 0, flQx = 0;
      while (flI < flWave.length || flQx < flQ.length) {
        var nw = flI < flWave.length ? flWave[flI][0] : 1e9;
        var nq = flQx < flQ.length ? flQ[flQx] : 1e9;
        if (nq <= nw) {
          p(nq, base); p(nq + 3, base + 3); p(nq + 6, base - 16); p(nq + 9, base + 4); p(nq + 12, base);
          while (flI < flWave.length && flWave[flI][0] <= nq + 12) flI++;
          flQx++;
        } else {
          p(flWave[flI][0], flWave[flI][1]); flI++;
        }
      }
      p(220, base);
    }
    else if (kind === 'hyperk') {
      /* 3개 박동 연속: P-QRS + 뾰족하게 솟은 T파 — x 단조 증가 */
      p(0, base);
      [18, 90, 162].forEach(function (bx) {
        p(bx, base); p(bx + 4, base); p(bx + 8, base - 4); p(bx + 12, base);
        p(bx + 14, base); p(bx + 15, base + 3); p(bx + 17, base - 20); p(bx + 19, base + 4); p(bx + 20, base);
        p(bx + 26, base); p(bx + 32, base - 26); p(bx + 38, base);
        p(bx + 52, base);
      });
      p(220, base);
    }
    else if (kind === 'longqt') {
      p(0, base); beat(14, 18); p(52, base); p(60, base - 5); p(66, base); p(70, base);
      beat(96, 18); p(134, base); p(142, base - 5); p(148, base); p(152, base);
      beat(178, 18); p(220, base);
    }
    else if (kind === 'mobitz1') {
      p(0, base);
      p(16, base); p(20, base - 4); p(24, base); p(28, base); p(30, base + 3); p(32, base - 17); p(34, base + 4); p(38, base); // P + QRS (PR short)
      p(56, base); p(60, base - 4); p(64, base); p(70, base); p(72, base + 3); p(74, base - 17); p(76, base + 4); p(82, base); // longer PR
      p(104, base); p(108, base - 4); p(112, base); p(116, base); // P without QRS (dropped)
      p(140, base); p(144, base - 4); p(148, base); p(152, base); p(154, base + 3); p(156, base - 17); p(158, base + 4); p(162, base);
      p(184, base); p(188, base - 4); p(192, base); p(198, base); p(200, base + 3); p(202, base - 17); p(204, base + 4); p(210, base);
      p(220, base);
    }
    else if (kind === 'torsades') {
      p(0, base);
      for (x = 2; x <= 218; x += 2.5) {
        var env = Math.sin((x / 220) * Math.PI);
        p(x, base + Math.sin(x / 5.2) * (4 + env * 22));
      }
      p(220, base);
    }
    else if (kind === 'chb') {
      /* 규칙적 P파와 무관하게 느리게 뛰는 QRS(방실 해리) — x 단조 증가 순서로 병합 */
      var chQ = [42, 138];
      var chP = [];
      for (x = 8; x < 220; x += 24) { chP.push([x, base]); chP.push([x + 4, base - 4]); chP.push([x + 8, base]); }
      p(0, base);
      var chI = 0, chQx = 0;
      while (chI < chP.length || chQx < chQ.length) {
        var cp = chI < chP.length ? chP[chI][0] : 1e9;
        var cq = chQx < chQ.length ? chQ[chQx] : 1e9;
        if (cq <= cp) {
          p(cq, base); p(cq + 3, base + 4); p(cq + 6, base - 18); p(cq + 10, base + 6); p(cq + 13, base);
          while (chI < chP.length && chP[chI][0] <= cq + 13) chI++;
          chQx++;
        } else {
          p(chP[chI][0], chP[chI][1]); chI++;
        }
      }
      p(220, base);
    }
    else if (kind === 'hypok') {
      p(0, base); beat(18, 18); p(56, base); p(62, base - 3); p(68, base); // U wave
      beat(90, 18); p(128, base); p(134, base - 3); p(140, base);
      beat(162, 18); p(200, base); p(206, base - 3); p(212, base);
      p(220, base);
    }
    else { p(0, base); beat(18, 18); beat(90, 18); beat(162, 18); p(220, base); }
    return pts;
  }
  var ECG_SVG_CACHE = {};
  function ecgWaveSvg(kind) {
    if (ECG_SVG_CACHE[kind]) return ECG_SVG_CACHE[kind];
    var pts = ecgPts(kind);
    var poly = pts.map(function (q) { return q[0] + ',' + q[1]; }).join(' ');
    var grid = '';
    for (var gx = 10; gx < 220; gx += 20) grid += '<line x1="' + gx + '" y1="0" x2="' + gx + '" y2="70" stroke="#123a2e" stroke-width="0.6"/>';
    for (var gy = 10; gy < 70; gy += 20) grid += '<line x1="0" y1="' + gy + '" x2="220" y2="' + gy + '" stroke="#123a2e" stroke-width="0.6"/>';
    var svg = '<svg class="ecg-svg" viewBox="0 0 220 70" role="img" aria-label="도트 심전도 파형">' +
      '<rect x="0" y="0" width="220" height="70" fill="#06170f"/>' + grid +
      '<polyline fill="none" stroke="#5cf28f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="' + poly + '"/>' +
      '</svg>';
    ECG_SVG_CACHE[kind] = svg;
    return svg;
  }
  function makeEcgQuestion() {
    var pool = window.NP_ECG || [];
    var recent = game.recent;
    var item = pickRecent(pool, recent);
    var o = shuffleArr(item.o.slice());
    return {
      uid: 'ecg_' + item.id, src: 'ecg', subj: '심전도 응급 판독', chap: 'ECG',
      q: item.q, o: o, a: o.indexOf(item.o[item.a]), e: item.e, pt: item.pt,
      ecg: item.wave, ecgName: item.name
    };
  }
  function ecgTimeout() {
    if (!game || game.done || game.answered || game.type !== 'ecg') return;
    var q = game.q;
    game.answered = true;
    game.combo = 0;
    game.wrong++;
    writeWrongNote({ uid: q.uid, src: q.src, q: q.q, o: q.o, a: q.a, e: q.e, pt: q.pt, subj: q.subj, chap: 'ECG' }, false);
    updateGameHud(false);
    profHammer();
    var btns = document.querySelectorAll('#gameBody .game-opt');
    for (var k = 0; k < btns.length; k++) {
      if (parseInt(btns[k].getAttribute('data-i'), 10) === q.a) btns[k].classList.add('correct');
      btns[k].disabled = true;
    }
    var fb = $('gameFeedback');
    if (fb) fb.innerHTML = '<div class="game-feedback bad">시간 초과! 정답은 ' + CIRCLED[q.a] + ' ' + esc(q.o[q.a]) + '<span class="sol">' + esc(q.e) + '</span></div>';
    game.nextTid = setTimeout(function () { if (game && !game.done) nextGameQuestion(); }, 1200);
  }

  /* ---------------- 신규 게임 2: 약물 짝 맞추기 메모리 ---------------- */
  function renderMemoryShell() {
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">약물 짝 맞추기 메모리</span>' +
      '</div>' +
      '<div class="game-hud">' +
        '<span class="hud-chip score">점수 <b id="gScore">0</b></span>' +
        '<span class="hud-chip combo" id="gComboChip">콤보 <b id="gCombo">0</b></span>' +
        '<span class="hud-chip" id="gMemPairs">짝 <b id="gMemPairsN">0</b></span>' +
        '<span class="hud-chip" id="gTimeChip">남은 시간 <b id="gTime">60</b>초</span>' +
      '</div>' +
      '<div class="game-timer" id="gTimer"><i id="gTimerBar"></i></div>' +
      '<div id="gameBody"></div>';
    $('gameBackBtn').addEventListener('click', exitGameToList);
    updateGameHud(false);
    nextMemoryBoard();
  }
  function nextMemoryBoard() {
    if (!game || game.done) return;
    var pairs = window.NP_MEMORY_PAIRS || [];
    var recent = game.mem.recent || [];
    var avail = pairs.filter(function (p, i) { return recent.indexOf('' + i) < 0; });
    if (avail.length < 4) { avail = pairs.slice(); game.mem.recent = []; }
    var chosen = shuffleArr(avail).slice(0, 4);
    chosen.forEach(function (c) { game.mem.recent.push('' + pairs.indexOf(c)); });
    if (game.mem.recent.length > 8) game.mem.recent = game.mem.recent.slice(-8);
    var cards = [];
    chosen.forEach(function (p, pi) {
      cards.push({ p: pi, side: 'a', text: p.a, note: p.note, pair: p });
      cards.push({ p: pi, side: 'b', text: p.b, note: p.note, pair: p });
    });
    game.mem.board = shuffleArr(cards);
    game.mem.selected = null;
    game.mem.lock = false;
    game.mem.matched = 0;
    var body = $('gameBody');
    if (!body) return;
    body.innerHTML = '<div class="memory-hint">카드 두 장을 뒤집어 <b>약물 ↔ 해독제·길항제</b> 짝을 맞혀라! (짝을 모두 맞히면 새 보드)</div>' +
      '<div class="memory-grid">' + game.mem.board.map(function (c, i) {
        return '<button class="mem-card" type="button" data-i="' + i + '"><span class="mem-back">?</span><span class="mem-face">' + esc(c.text) + '</span></button>';
      }).join('') + '</div>';
    var btns = body.querySelectorAll('.mem-card');
    for (var i = 0; i < btns.length; i++) {
      (function (b) { b.addEventListener('click', function () { memoryClick(parseInt(b.getAttribute('data-i'), 10)); }); })(btns[i]);
    }
  }
  function memoryClick(i) {
    if (!game || game.done || !game.mem || game.mem.lock) return;
    var m = game.mem;
    var card = m.board[i];
    var el = document.querySelector('.mem-card[data-i="' + i + '"]');
    if (!el || el.classList.contains('matched') || el.classList.contains('open')) return;
    el.classList.add('open');
    if (m.selected === null) { m.selected = i; SFX.play('select'); return; }
    var j = m.selected;
    m.selected = null;
    var c1 = m.board[j], c2 = card;
    m.moves = (m.moves || 0) + 1;
    if (c1.p === c2.p && c1.side !== c2.side) {
      var el1 = document.querySelector('.mem-card[data-i="' + j + '"]');
      if (el1) el1.classList.add('matched');
      el.classList.add('matched');
      m.matched++;
      game.combo++;
      if (game.combo > game.maxCombo) game.maxCombo = game.combo;
      game.correct++;
      var pts = 20 + Math.min(game.combo, 10) * 3;
      game.score += pts;
      var gain = recordAnswer('mem_' + c1.pair.a + '_' + c1.pair.b, true, game.def.exp, 2);
      SFX.play('correct');
      comboPop((game.combo >= 2 ? game.combo + ' COMBO! ' : '') + '+' + pts + '점 · ' + c1.pair.a + ' ↔ ' + c1.pair.b);
      comboMilestone(game.combo);
      if ($('gMemPairsN')) $('gMemPairsN').textContent = String((game.memPairs || 0) + 1);
      game.memPairs = (game.memPairs || 0) + 1;
      updateGameHud(true);
      if (m.matched >= 4) {
        game.score += 40;
        game.mem.boards = (game.mem.boards || 0) + 1;
        showToast('보드 클리어! +40점', 'good');
        SFX.play('start');
        m.lock = true;
        setTimeout(function () { if (game && !game.done) nextMemoryBoard(); }, 650);
      }
    } else {
      game.combo = 0;
      game.wrong++;
      var el2 = document.querySelector('.mem-card[data-i="' + j + '"]');
      if (el2) el2.classList.add('wrong');
      el.classList.add('wrong');
      m.lock = true;
      SFX.play('wrong');
      updateGameHud(false);
      setTimeout(function () {
        if (el2) { el2.classList.remove('open', 'wrong'); }
        el.classList.remove('open', 'wrong');
        if (game && game.mem) game.mem.lock = false;
      }, 700);
    }
  }

  /* ---------------- 신규 게임 3: 응급실 KTAS 분류 ---------------- */
  function makeTriageQuestion() {
    var pool = window.NP_TRIAGE || [];
    var item = pickRecent(pool, game.recent);
    return {
      uid: 'triage_' + item.id, src: 'triage', subj: '응급실 KTAS 분류', chap: 'KTAS',
      q: item.q, o: item.o.slice(), a: item.a, e: item.e, pt: item.pt, triage: true
    };
  }

  /* ---------------- 신규 게임 4: 해부학 라벨링 ---------------- */
  /* 인체 비율 기준 viewBox 200×320:
     머리 y 8-48 · 목 y 48-64 · 쇄골선 y 74 · 흉곽 y 64-136(횡격막 경계 y 136) ·
     복부 y 136-186(배꼽 y 160) · 골반 y 186-210(치골 상부 y 206) · 다리 y 210-316.
     표준 해부학적 자세: 화면 왼쪽 = 대상자 오른쪽(R), 화면 오른쪽 = 대상자 왼쪽(L). */
  function anatomyBodySvg() {
    return '<svg class="body-svg" viewBox="0 0 200 320" role="img" aria-label="표준 해부학적 자세 인체 그림 — 화면 왼쪽 R(대상자 오른쪽), 화면 오른쪽 L(대상자 왼쪽)">' +
      /* 다리 (y 210-316) */
      '<rect x="64" y="210" width="33" height="106" fill="#5a51c9" stroke="#07061a" stroke-width="4"/>' +
      '<rect x="103" y="210" width="33" height="106" fill="#5a51c9" stroke="#07061a" stroke-width="4"/>' +
      /* 팔 (x 30-50 / 150-170, y 74-204) */
      '<rect x="30" y="74" width="20" height="130" fill="#3ae8ff" stroke="#07061a" stroke-width="4"/>' +
      '<rect x="150" y="74" width="20" height="130" fill="#3ae8ff" stroke="#07061a" stroke-width="4"/>' +
      /* 몸통 (어깨 y 64 ~ 골반 아래 y 210, x 52-148) */
      '<rect x="52" y="64" width="96" height="146" fill="#3ae8ff" stroke="#07061a" stroke-width="4"/>' +
      /* 목 (y 48-64) · 머리 (y 8-48) */
      '<rect x="90" y="48" width="20" height="16" fill="#ffd2a6" stroke="#07061a" stroke-width="3"/>' +
      '<rect x="80" y="8" width="40" height="40" fill="#ffd2a6" stroke="#07061a" stroke-width="4"/>' +
      /* 흉곽 음영 (y 78-136) · 갈비뼈 힌트 */
      '<rect x="58" y="78" width="84" height="58" fill="#221c5c" opacity="0.22"/>' +
      '<line x1="64" y1="92" x2="136" y2="92" stroke="#07061a" stroke-width="1.5" opacity="0.25"/>' +
      '<line x1="64" y1="106" x2="136" y2="106" stroke="#07061a" stroke-width="1.5" opacity="0.25"/>' +
      '<line x1="64" y1="120" x2="136" y2="120" stroke="#07061a" stroke-width="1.5" opacity="0.25"/>' +
      /* 쇄골선 (y 74 부근) */
      '<path d="M62 77 Q80 72 100 75 Q120 72 138 77" fill="none" stroke="#07061a" stroke-width="2.5" opacity="0.6" stroke-linecap="round"/>' +
      /* 횡격막 경계 (y 136) */
      '<line x1="56" y1="136" x2="144" y2="136" stroke="#07061a" stroke-width="2.5" opacity="0.6"/>' +
      /* 복부 4분면 십자 점선 (배꼽 x 100, y 160) */
      '<line x1="100" y1="137" x2="100" y2="186" stroke="#07061a" stroke-width="2" stroke-dasharray="4 3" opacity="0.55"/>' +
      '<line x1="58" y1="160" x2="142" y2="160" stroke="#07061a" stroke-width="2" stroke-dasharray="4 3" opacity="0.55"/>' +
      '<circle cx="100" cy="160" r="2.6" fill="#07061a" opacity="0.75"/>' +
      /* 골반 음영 (y 186-208) · 치골 상부 경계 (y 206) */
      '<rect x="58" y="186" width="84" height="20" fill="#221c5c" opacity="0.25"/>' +
      '<line x1="86" y1="206" x2="114" y2="206" stroke="#07061a" stroke-width="2.5" opacity="0.55" stroke-linecap="round"/>' +
      /* 표준 해부학적 자세 R / L 표기 (양팔 위) */
      '<text x="40" y="98" text-anchor="middle" font-size="13" font-weight="700" fill="#07061a" style="font-family:var(--f-ko)">R</text>' +
      '<text x="160" y="98" text-anchor="middle" font-size="13" font-weight="700" fill="#07061a" style="font-family:var(--f-ko)">L</text>' +
      '</svg>';
  }
  function renderAnatomyShell() {
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">해부학 라벨링</span>' +
      '</div>' +
      '<div class="game-hud">' +
        '<span class="hud-chip score">점수 <b id="gScore">0</b></span>' +
        '<span class="hud-chip combo" id="gComboChip">콤보 <b id="gCombo">0</b></span>' +
        '<span class="hud-chip" id="gTimeChip">남은 시간 <b id="gTime">60</b>초</span>' +
      '</div>' +
      '<div class="game-timer" id="gTimer"><i id="gTimerBar"></i></div>' +
      '<div class="anatomy-wrap">' +
        '<div class="anatomy-prompt" id="anaPrompt">준비 중...</div>' +
        '<div class="anatomy-stage" id="anaStage">' + anatomyBodySvg() +
          '<div class="ana-dots">' + (window.NP_ANATOMY || []).map(function (a) {
            return '<button class="hotspot" type="button" data-id="' + a.id + '" style="left:' + a.x + '%;top:' + a.y + '%" aria-label="위치 선택"></button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="ana-legend"><b>R</b> 화면 왼쪽 = 대상자 오른쪽 · <b>L</b> 화면 오른쪽 = 대상자 왼쪽</div>' +
        '<div class="ana-fb" id="anaFb"></div>' +
      '</div>';
    $('gameBackBtn').addEventListener('click', exitGameToList);
    updateGameHud(false);
    var dots = document.querySelectorAll('#anaStage .hotspot');
    for (var i = 0; i < dots.length; i++) {
      (function (b) {
        b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); anatomyClick(b.getAttribute('data-id'), b); } });
      })(dots[i]);
    }
    var stage = $('anaStage');
    if (stage && !stage.getAttribute('data-wired')) {
      stage.setAttribute('data-wired', '1');
      stage.addEventListener('click', function (e) {
        /* 클릭 좌표를 SVG viewBox(0 0 200 320) 좌표계로 변환해 거리 계산 */
        var svg = stage.querySelector('svg.body-svg');
        var ctm = svg && svg.getScreenCTM && svg.getScreenCTM();
        if (!ctm) return;
        var pt = svg.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        var p = pt.matrixTransform(ctm.inverse());
        var list = window.NP_ANATOMY || [];
        var best = null, bestD = 1e9;
        for (var k = 0; k < list.length; k++) {
          var hx = list[k].x * 2, hy = list[k].y * 3.2; /* % → viewBox 좌표 (x/2 %, y/3.2 %) */
          var d = Math.sqrt((hx - p.x) * (hx - p.x) + (hy - p.y) * (hy - p.y));
          if (d < bestD) { bestD = d; best = list[k]; }
        }
        var radius = 18; /* viewBox 단위(200폭 기준 18px, 지름 36px) — 손가락 탭 허용 반경 */
        if (best && bestD <= radius) {
          var b = document.querySelector('#anaStage .hotspot[data-id="' + best.id + '"]');
          anatomyClick(best.id, b);
        }
      });
    }
    nextAnatomyPrompt();
  }
  function nextAnatomyPrompt() {
    if (!game || game.done) return;
    var list = window.NP_ANATOMY || [];
    var recent = game.ana.recent || [];
    var avail = list.filter(function (a) { return recent.indexOf(a.id) < 0; });
    if (!avail.length) { avail = list.slice(); game.ana.recent = []; }
    var t = avail[Math.floor(Math.random() * avail.length)];
    game.ana.target = t;
    game.ana.locked = false;
    game.ana.recent.push(t.id);
    if (game.ana.recent.length > 8) game.ana.recent.shift();
    var dots = document.querySelectorAll('#anaStage .hotspot');
    for (var i = 0; i < dots.length; i++) dots[i].className = 'hotspot';
    if ($('anaPrompt')) $('anaPrompt').innerHTML = '「' + esc(t.ko) + ' <small>' + esc(t.en) + '</small>」의 위치를 탭하라!';
    if ($('anaFb')) $('anaFb').innerHTML = '';
  }
  function anatomyClick(id, btn) {
    if (!game || game.done || !game.ana || game.ana.locked) return;
    var t = game.ana.target; if (!t) return;
    game.ana.locked = true;
    if (id === t.id) {
      btn.classList.add('hit');
      game.combo++;
      if (game.combo > game.maxCombo) game.maxCombo = game.combo;
      game.correct++;
      game.ana.correct++;
      var pts = 15 + Math.min(game.combo, 10) * 3;
      game.score += pts;
      var gain = recordAnswer('anat_' + t.id, true, game.def.exp, 2);
      SFX.play('correct');
      comboPop((game.combo >= 2 ? game.combo + ' COMBO! ' : '') + t.ko + ' 정답! +' + pts + '점');
      comboMilestone(game.combo);
      updateGameHud(true);
      if ($('anaFb')) $('anaFb').innerHTML = '<div class="game-feedback ok">정답! ' + esc(t.ko) + ' — ' + esc(t.hint) + '</div>';
      setTimeout(function () { if (game && !game.done) nextAnatomyPrompt(); }, 620);
    } else {
      btn.classList.add('miss');
      game.combo = 0;
      game.wrong++;
      SFX.play('wrong');
      profHammer();
      var correctBtn = document.querySelector('#anaStage .hotspot[data-id="' + t.id + '"]');
      if (correctBtn) correctBtn.classList.add('hit');
      updateGameHud(false);
      if ($('anaFb')) $('anaFb').innerHTML = '<div class="game-feedback bad">오답! 「' + esc(t.ko) + '」는 ' + esc(t.hint) + ' 쪽이다.</div>';
      setTimeout(function () { if (game && !game.done) nextAnatomyPrompt(); }, 1100);
    }
  }

  /* ---------------- 신규 게임 5: 간호 계산 릴레이 ---------------- */
  function renderRelayShell() {
    $('gameRunner').innerHTML =
      '<div class="nav-row">' +
        '<button class="pill-btn" id="gameBackBtn" type="button"><svg class="glyph" aria-hidden="true"><use href="#glyph-chevron-left"></use></svg>게임 목록</button>' +
        '<span class="ctx-tag">간호 계산 릴레이 · 정답마다 +4초</span>' +
      '</div>' +
      '<div class="game-hud">' +
        '<span class="hud-chip score">점수 <b id="gScore">0</b></span>' +
        '<span class="hud-chip combo" id="gComboChip">연속 <b id="gCombo">0</b></span>' +
        '<span class="hud-chip" id="gLivesChip"><span class="lives" id="gLives"></span></span>' +
        '<span class="hud-chip" id="gTimeChip">남은 시간 <b id="gTime">30</b>초</span>' +
      '</div>' +
      '<div class="game-timer" id="gTimer"><i id="gTimerBar"></i></div>' +
      '<div id="gameBody"></div>';
    $('gameBackBtn').addEventListener('click', exitGameToList);
    updateGameHud(false);
    nextRelayQuestion();
  }
  function nextRelayQuestion() {
    if (!game || game.done) return;
    var list = window.NP_RELAY || [];
    var recent = game.relay.recent || [];
    var avail = list.filter(function (r) { return recent.indexOf(r.id) < 0; });
    if (!avail.length) { avail = list.slice(); game.relay.recent = []; }
    var item = avail[Math.floor(Math.random() * avail.length)];
    game.relay.recent.push(item.id);
    if (game.relay.recent.length > 8) game.relay.recent.shift();
    game.q = item;
    game.answered = false;
    var body = $('gameBody'); if (!body) return;
    body.innerHTML =
      '<div class="game-card-q" id="gameQCard">' +
        '<div class="relay-chain">연속 정답 <b>' + game.relay.chain + '</b> · 다음 정답 시 <b>+' + (15 + Math.min(game.relay.chain + 1, 10) * 3) + '</b>점 · 시간 +4초</div>' +
        '<p class="game-q">' + esc(item.q) + '</p>' +
        '<div class="ans-input-row"><input class="ans-input" id="gameAnsInput" type="text" inputmode="decimal" autocomplete="off" placeholder="숫자" aria-label="답 입력"><span class="ans-unit">' + esc(item.unit || '') + '</span></div>' +
        '<div class="next-row" style="margin-top:10px"><button class="primary-btn" id="gameAnsBtn" type="button">제출</button></div>' +
        '<div id="gameFeedback"></div>' +
      '</div>';
    var inp = $('gameAnsInput');
    $('gameAnsBtn').addEventListener('click', submitRelay);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submitRelay(); });
    try { inp.focus(); } catch (e) {}
  }
  function submitRelay() {
    if (!game || game.done || game.answered || game.type !== 'relay') return;
    var item = game.q, inp = $('gameAnsInput');
    if (!inp) return;
    var raw = String(inp.value || '').replace(/,/g, '').trim();
    if (raw === '' || isNaN(Number(raw))) { shakeEl(inp); return; }
    var val = Number(raw);
    var ok = Math.abs(val - item.a) <= (item.tol != null ? item.tol : 0.01);
    game.answered = true;
    inp.disabled = true;
    if ($('gameAnsBtn')) $('gameAnsBtn').disabled = true;
    var fb = $('gameFeedback');
    if (ok) {
      game.relay.chain++;
      if (game.relay.chain > game.relay.maxChain) game.relay.maxChain = game.relay.chain;
      game.combo = game.relay.chain;
      if (game.combo > game.maxCombo) game.maxCombo = game.combo;
      game.correct++;
      var pts = 15 + Math.min(game.relay.chain, 10) * 3;
      game.score += pts;
      game.timeLeft = Math.min(game.total + 30, game.timeLeft + 4);
      var gain = recordAnswer('relay_' + item.id, true, game.def.exp, 2);
      SFX.play('correct');
      comboPop((game.relay.chain >= 2 ? game.relay.chain + ' 연속! ' : '') + '+' + pts + '점 · 시간 +4초');
      comboMilestone(game.relay.chain);
      updateGameHud(true);
      if (fb) fb.innerHTML = '<div class="game-feedback ok">정답! ' + esc(fmtNum(item.a)) + ' ' + esc(item.unit || '') + ' · +' + pts + '점 · +4초</div>';
      var rect = $('gameQCard') ? $('gameQCard').getBoundingClientRect() : null;
      if (rect) burstConfetti(rect.left + rect.width / 2, rect.top + 80, 22);
      game.nextTid = setTimeout(function () { if (game && !game.done) nextRelayQuestion(); }, 520);
    } else {
      game.relay.chain = 0;
      game.combo = 0;
      game.wrong++;
      game.lives--;
      recordAnswer('relay_' + item.id, false, game.def.exp, 2);
      writeWrongNote({ uid: 'relay_' + item.id, src: 'drug', q: item.q, ans: item.a, tol: item.tol, unit: item.unit, e: item.e, pt: item.pt, subj: '간호 계산 릴레이', chap: '' }, false);
      SFX.play('wrong');
      profHammer();
      updateGameHud(false);
      if (fb) fb.innerHTML = '<div class="game-feedback bad">오답! 정답은 ' + esc(fmtNum(item.a)) + ' ' + esc(item.unit || '') + '<span class="sol">' + esc(item.e) + '</span></div>';
      if (game.lives <= 0) { game.nextTid = setTimeout(function () { if (game && !game.done) endGame('lives'); }, 1200); }
      else game.nextTid = setTimeout(function () { if (game && !game.done) nextRelayQuestion(); }, 1500);
    }
  }

  /* ---------------- 온보딩 · 도움말 · 버전 기록 ---------------- */
  var ONBOARD_SLIDES = [
    { t: '1 / 3 · 과목별 퀴즈', d: '국시 8과목 381문항과 통합사례 113문항을 5지선다로 풀어 보자. 틀리면 교수님 뿅망치와 함께 오답 도감에 자동 저장되고, 해설·핵심 포인트를 바로 확인할 수 있다. 모의고사(50문항·60분)와 학습 통계도 있다.', e: '📚' },
    { t: '2 / 3 · 게임 10종 & 보스전', d: '교수님 피하기·임상검사 스피드·NANDA 매칭·약물계산·오답 서바이벌에 더해 심전도 응급 판독·약물 짝 맞추기 메모리·응급실 KTAS 분류·해부학 라벨링·간호 계산 릴레이까지 10종! 매일 바뀌는 오늘의 보스전과 일일·주간 퀘스트도 있다.', e: '🎮' },
    { t: '3 / 3 · 간호사 가챠 & 15단계 진화', d: '공부 보상 코인으로 61종 도트 아이템(청진기·캡·가운·펫·배경·이펙트·무기·등불)을 모아 보자. 1회/5연차/10연차, 5등급(일반·희귀·에픽·전설·신화), 천장(10/30/80), 도감 완성도까지! 레벨을 올리면 Lv.1~15단계로 간호사가 진화한다.', e: '🎁' }
  ];
  var onboardIdx = 0;
  function paintOnboarding() {
    var sl = ONBOARD_SLIDES[onboardIdx];
    var body = $('onboardBody'); if (!body || !sl) return;
    body.innerHTML = '<div class="onb-emoji" aria-hidden="true">' + sl.e + '</div>' +
      '<div class="onb-title">' + esc(sl.t) + '</div>' +
      '<p class="onb-desc">' + esc(sl.d) + '</p>' +
      '<div class="onb-dots">' + ONBOARD_SLIDES.map(function (_, i) { return '<i class="' + (i === onboardIdx ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="next-row"><button class="primary-btn" id="onbNextBtn" type="button">' + (onboardIdx >= ONBOARD_SLIDES.length - 1 ? '시작하기!' : '다음 →') + '</button></div>';
    $('onbNextBtn').addEventListener('click', function () {
      if (onboardIdx >= ONBOARD_SLIDES.length - 1) {
        lsSet('np_onboarding_done', '1');
        closeSheet($('onboardSheet'));
        SFX.play('start');
        return;
      }
      onboardIdx++;
      paintOnboarding();
    });
  }
  function maybeShowOnboarding() {
    if (lsGet('np_onboarding_done') === '1') return;
    if (document.querySelector('.sheet-backdrop:not(.hidden)')) { setTimeout(maybeShowOnboarding, 1500); return; }
    onboardIdx = 0;
    paintOnboarding();
    openSheet($('onboardSheet'));
  }
  function openHelpSheet() { openSheet($('helpSheet')); }

  /* ---------------- 초기화 (확장) ---------------- */
  function claimDailyLogin() {
    var day = todayKST();
    if (lsGet('np_login_coin_day') === day) return;
    lsSet('np_login_coin_day', day);
    var add = 1 + (hasFullSet('bg') ? 1 : 0);
    setCoins(getCoins() + add);
    updateHeader(false);
    setTimeout(function () { showToast('🪙 일일 출석 코인 +' + add + (add > 1 ? ' (배경 풀세트 보너스!)' : ''), 'good'); SFX.play('coin'); }, 800);
  }
  function bindNewSheets() {
    var pairs = [['searchSheet', 'searchClose'], ['settingsSheet', 'settingsClose'], ['statsSheet', 'statsClose'], ['dailyQSheet', 'dailyQClose'], ['helpSheet', 'helpClose'], ['onboardSheet', 'onboardClose']];
    pairs.forEach(function (p) {
      var sheet = $(p[0]), btn = $(p[1]);
      if (btn) btn.addEventListener('click', function () { closeSheet(sheet); });
      if (sheet) sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(sheet); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      pairs.forEach(function (p) { var el = $(p[0]); if (el && !el.classList.contains('hidden')) closeSheet(el); });
    });
  }
  function initExpansion() {
    if ($('ddayBtn')) $('ddayBtn').addEventListener('click', function () { openSettingsSheet('dday'); });
    if ($('settingsBtn')) $('settingsBtn').addEventListener('click', function () { openSettingsSheet(); });
    if ($('searchBtn')) $('searchBtn').addEventListener('click', function () {
      openSheet($('searchSheet'));
      runUnifiedSearch('');
      var inp = $('searchInput'); if (inp) { inp.value = ''; try { inp.focus(); } catch (e) {} }
    });
    if ($('searchInput')) $('searchInput').addEventListener('input', function (e) { runUnifiedSearch(e.target.value); });
    if ($('searchResults')) $('searchResults').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.search-item') : null;
      if (!b) return;
      gotoSearchResult(b.getAttribute('data-tab'), b.getAttribute('data-q'));
    });
    if ($('searchCatChips')) $('searchCatChips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.chip') : null; if (!b) return;
      searchCat = b.getAttribute('data-sc') || 'all';
      runUnifiedSearch(searchQuery);
    });
    if ($('searchRecentChips')) $('searchRecentChips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.chip') : null; if (!b) return;
      var q = b.getAttribute('data-recent') || '';
      if ($('searchInput')) $('searchInput').value = q;
      runUnifiedSearch(q);
    });
    if ($('setFontChips')) $('setFontChips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.chip') : null; if (!b) return;
      lsSet('np_fontsize', b.getAttribute('data-fs')); applyFontSize(); paintSettingsButtons(); SFX.play('select');
    });
    if ($('setThemeChips')) $('setThemeChips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.chip') : null; if (!b) return;
      lsSet('np_theme', b.getAttribute('data-theme')); applyTheme(); paintSettingsButtons(); SFX.play('select');
    });
    if ($('setBgmBtn')) $('setBgmBtn').addEventListener('click', function () { BGM.toggle(); paintBgmBtn(); paintSettingsButtons(); });
    if ($('setSfxBtn')) $('setSfxBtn').addEventListener('click', function () {
      SFX.toggle();
      if ($('sfxBtn')) { $('sfxBtn').textContent = SFX.isOn() ? '♪ ON' : '♪ OFF'; $('sfxBtn').classList.toggle('off', !SFX.isOn()); }
      paintSettingsButtons();
    });
    if ($('setGoalOpts')) $('setGoalOpts').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.goal-opt') : null; if (!b) return;
      lsSet('np_goal', b.getAttribute('data-v'));
      updateHeader(false); paintSettingsButtons(); SFX.play('select');
      showToast('오늘 목표 ' + getGoal() + '문항으로 설정', 'good');
    });
    if ($('helpBtn')) $('helpBtn').addEventListener('click', openHelpSheet);
    if ($('onboardNextBtn')) $('onboardNextBtn').addEventListener('click', function () {});
    if ($('exportBtn')) $('exportBtn').addEventListener('click', exportBackup);
    if ($('importBtn')) $('importBtn').addEventListener('click', importBackup);
    if ($('resetBtn')) $('resetBtn').addEventListener('click', handleResetClick);
    if ($('phAntidoteChip')) $('phAntidoteChip').addEventListener('click', function () { phAntidoteOnly = !phAntidoteOnly; renderPhAntidoteChip(); renderPhArea(); SFX.play('select'); });
    if ($('mockExamBtn')) $('mockExamBtn').addEventListener('click', startMockExam);
    if ($('statsBtn')) $('statsBtn').addEventListener('click', openStatsSheet);
    if ($('bgmBtn')) $('bgmBtn').addEventListener('click', function () { BGM.toggle(); paintBgmBtn(); });
    if ($('nickSaveBtn')) $('nickSaveBtn').addEventListener('click', function () {
      var v = String($('nickInput').value || '').trim().slice(0, 20);
      lsSet('np_nickname', v);
      paintNickLamp();
      if (normNick(v) === '나이팅게일' || normNick(v) === 'nightingale') {
        setEgg('nightingale_name');
        SFX.play('harp');
        showToast('등불이 반짝인다…', 'good');
      } else {
        SFX.play('select');
        showToast('이름 저장됨', 'good');
      }
    });
    if ($('examSaveBtn')) $('examSaveBtn').addEventListener('click', function () {
      var v = $('examDateInput') ? $('examDateInput').value : '';
      if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
        lsSet('np_exam_date', v);
        paintDday();
        SFX.play('select');
        var d = daysToExam();
        showToast('국시일 저장! ' + (d === null ? '' : (d >= 0 ? ('D-' + d) : ('D+' + Math.abs(d)))), 'good');
      } else {
        showToast('날짜를 선택해라', 'bad');
      }
    });
    if ($('examClearBtn')) $('examClearBtn').addEventListener('click', function () {
      lsDel('np_exam_date'); paintDday();
      if ($('examDateInput')) $('examDateInput').value = '';
      showToast('시험일을 지웠다', 'good');
    });
    bindNewSheets();
    applyFontSize();
    applyTheme();
    if (lsGet('np_tier15_migrated') !== '1') {
      lsSet('np_tier15_migrated', '1');
      var curT15 = nurseTierFor(levelOf(getExp()));
      var oldT15 = parseInt(lsGet('np_nurse_tier') || '0', 10) || 0;
      lsSet('np_nurse_tier', String(Math.min(15, Math.max(oldT15, curT15.idx))));
    }
    paintDday();
    paintNickLamp();
    paintBgmBtn();
    maybeRestoreRainbow();
    showNightBanner();
    bindNurseTap();
    claimDailyLogin();
    renderQuestPanel();
    setTimeout(maybeShowOnboarding, 1200);
    setTimeout(maybeDailyQuestion, 2600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
