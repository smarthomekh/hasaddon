/* Simple Scheduler — UI v3. Vanilla JS, no dependencies.
   All URLs are relative on purpose (Home Assistant ingress). */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var boot = JSON.parse($('#boot').textContent);
  var SUN = boot.sun || {};
  var TR = boot.tr || {};
  var L = boot.i18n || {};
  function t(k) { return L[k] !== undefined ? L[k] : k; }
  function tf(k, v) { return t(k).replace(/\{(\w+)\}/g, function (m, n) { return v[n] !== undefined ? v[n] : m; }); }

  function icon(n, c) { return '<svg class="i ' + (c || '') + '"><use href="#i-' + n + '"/></svg>'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

  /* ---------- toasts ---------- */
  function toast(msg, err) {
    var el = document.createElement('div');
    el.className = 'toast' + (err ? ' err' : '');
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(function () { el.remove(); }, err ? 4500 : 2400);
  }
  function flash(msg) { try { sessionStorage.setItem('ss_flash', msg); } catch (e) {} }
  try {
    var f = sessionStorage.getItem('ss_flash');
    if (f) { sessionStorage.removeItem('ss_flash'); toast(f); }
  } catch (e) {}

  /* ---------- theme ---------- */
  function themeIcon() {
    var b = $('[data-act="theme"]');
    if (b) b.innerHTML = icon(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon');
  }
  themeIcon();

  /* ---------- drawer ---------- */
  var drawer = $('#drawer'), dc = $('#drawer-content'), dirtyPending = false;

  function drawerOpen() { return drawer.classList.contains('open'); }
  function openDrawer(url, after) {
    dc.innerHTML = '<div class="loading">' + esc(t('loading')) + '</div>';
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    return fetch(url, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) { dc.innerHTML = html; if (after) after(dc); })
      .catch(function () {
        dc.innerHTML = '<div class="d-head"><h2>' + esc(t('wrong')) + '</h2><button class="icon-btn" data-act="close-drawer">' + icon('x') + '</button></div><div class="loading">' + esc(t('panel_fail')) + '</div>';
      });
  }
  function closeDrawer() {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (dirtyPending) location.reload();
  }

  /* ---------- confirm dialog ---------- */
  var pendingDelete = null;
  function askDelete(id, name) {
    pendingDelete = id;
    $('#confirm-text').textContent = tf('del_text', { name: name || t('this_schedule') });
    var d = $('#confirm');
    if (d.showModal) d.showModal();
    else if (window.confirm(t('del_title'))) location.href = 'delete?id=' + encodeURIComponent(id);
  }

  /* ---------- tokens: "18:30", "sunset-30", "16:30>B30" ---------- */
  var LEVELS = [
    { c: 'B', d: 'light', max: 100 },
    { c: 'BA', d: 'light', max: 255 },
    { c: 'T', d: 'climate', max: 40, step: '0.5' },
    { c: 'TO', d: 'climate', max: 40, step: '0.5' },
    { c: 'P', d: 'cover', max: 100 },
    { c: 'F', d: 'fan', max: 100 }
  ];
  var TOKRE = /^(?:(\d{1,2}):(\d{2})|(sunrise|sunset)([+-]\d+)?)(?:>(BA|TO|B|T|P|F)(\d+(?:\.\d+)?))?$/i;

  function splitToks(s) { return String(s || '').replace(/[,;]/g, ' ').split(/\s+/).filter(Boolean); }
  function parseTok(t) {
    var m = TOKRE.exec(t);
    if (!m) return null;
    var o = { c: m[5] ? m[5].toUpperCase() : '', v: m[6] || '' };
    if (m[3]) { o.mode = m[3].toLowerCase(); o.off = m[4] ? parseInt(m[4], 10) : 0; }
    else { o.mode = 'time'; o.h = +m[1]; o.m = +m[2]; }
    return o;
  }
  function sunMinutes(which) {
    var s = SUN[which];
    if (!s || !/^\d{1,2}:\d{2}$/.test(s)) return null;
    var p = s.split(':');
    return (+p[0]) * 60 + (+p[1]);
  }
  function tokMinutes(t) {
    var o = parseTok(t);
    if (!o) return null;
    if (o.mode === 'time') return o.h * 60 + o.m;
    var base = sunMinutes(o.mode === 'sunrise' ? 'rise' : 'set');
    return base === null ? null : base + o.off;
  }
  function levelLabel(o) {
    if (!o.c) return '';
    var v = o.v;
    switch (o.c) {
      case 'B': return icon('bulb') + v + '%';
      case 'BA': return icon('bulb') + v;
      case 'T': return icon('therm') + v + '°';
      case 'TO': return icon('therm') + v + '° ' + t('set_suffix');
      case 'P': return icon('updown') + v + '%';
      case 'F': return icon('wind') + v + '%';
    }
    return '';
  }
  function tokLabel(o) {
    if (o.mode === 'time') return pad(o.h) + ':' + pad(o.m);
    var n = o.mode === 'sunrise' ? t('m_sunrise') : t('m_sunset');
    return n + (o.off ? ' ' + (o.off > 0 ? '+' : '−') + Math.abs(o.off) + ' ' + t('minutes') : '');
  }
  function sortKey(t) {
    var m = tokMinutes(t);
    if (m !== null) return m;
    var o = parseTok(t);
    if (o) return (o.mode === 'sunrise' ? 360 : 1080) + o.off;
    return 5000;
  }

  /* ---------- "next run" ---------- */
  function nextFor(s, now) {
    var best = null;
    for (var d = 0; d < 8 && !best; d++) {
      var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
      var dow = day.getDay() || 7;
      ['on', 'off'].forEach(function (k) {
        var str = s.weekly ? s.weekly[k + '_' + dow] : (String(s[k + '_dow'] || '').indexOf(String(dow)) >= 0 ? s[k + '_tod'] : '');
        splitToks(str).forEach(function (t) {
          var m = tokMinutes(t);
          if (m === null) return;
          var at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, m);
          if (at > now && (!best || at < best.at)) best = { kind: k, at: at };
        });
      });
    }
    return best;
  }
  function whenText(at, now) {
    var d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var d1 = new Date(at.getFullYear(), at.getMonth(), at.getDate());
    var diff = Math.round((d1 - d0) / 864e5);
    var day = diff === 0 ? t('today') : diff === 1 ? t('tomorrow') : ((boot.dow || [])[at.getDay()] || '');
    var mins = Math.round((at - now) / 60000), rel = '';
    if (mins < 60) rel = tf('in_min', { n: Math.max(mins, 1) });
    else if (mins < 1440) rel = mins % 60 ? tf('in_hm', { h: Math.floor(mins / 60), m: mins % 60 }) : tf('in_h', { h: Math.floor(mins / 60) });
    return { text: day + ' ' + pad(at.getHours()) + ':' + pad(at.getMinutes()), rel: rel };
  }
  function refreshNext() {
    var now = new Date(), hero = null;
    boot.schedules.forEach(function (s) {
      var el = $('[data-next="' + s.id + '"]');
      var on = !(s.enabled === 0 || s.enabled === '0' || s.enabled === false || s.enabled === '');
      var n = on ? nextFor(s, now) : null;
      if (el) {
        if (!on) el.innerHTML = esc(t('paused'));
        else if (!n) el.innerHTML = esc(t('no_upcoming'));
        else {
          var w = whenText(n.at, now);
          el.innerHTML = '<span class="k ' + n.kind + '">' + esc(TR[n.kind === 'on' ? 'ON' : 'OFF'] || n.kind.toUpperCase()) + '</span> <b>' + w.text + '</b>' + (w.rel ? ' · ' + w.rel : '');
        }
      }
      if (n && (!hero || n.at < hero.n.at)) hero = { s: s, n: n };
    });
    var h = $('#hero');
    if (hero) {
      var w2 = whenText(hero.n.at, now);
      $('#hero-name').textContent = hero.s.name;
      $('#hero-when').textContent = (TR[hero.n.kind === 'on' ? 'ON' : 'OFF'] || hero.n.kind.toUpperCase()) + ' · ' + w2.text + (w2.rel ? ' · ' + w2.rel : '');
      h.hidden = false;
    } else h.hidden = true;
  }
  refreshNext();
  setInterval(refreshNext, 30000);

  /* ---------- search + filter ---------- */
  var filter = 'all';
  function applyFilter() {
    var q = ($('#q') ? $('#q').value : '').trim().toLowerCase(), shown = 0;
    $$('.card').forEach(function (c) {
      var ok = (filter === 'all' || (filter === 'on') === (c.dataset.on === '1')) && (!q || c.dataset.search.indexOf(q) >= 0);
      c.hidden = !ok;
      if (ok) shown++;
    });
    var e = $('#empty-search');
    if (e) e.hidden = shown > 0 || !$$('.card').length;
  }
  if ($('#q')) $('#q').addEventListener('input', applyFilter);
  if ($('#filter')) $('#filter').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-f]');
    if (!b) return;
    filter = b.dataset.f;
    $$('#filter button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    applyFilter();
  });

  /* ---------- drag to reorder (touch + mouse) ---------- */
  var grid = $('#grid');
  if (grid) grid.addEventListener('pointerdown', function (e) {
    var g = e.target.closest('.grip');
    if (!g) return;
    var card = g.closest('.card');
    e.preventDefault();
    card.classList.add('dragging');
    try { g.setPointerCapture(e.pointerId); } catch (x) {}
    function move(ev) {
      if (ev.clientY < 90) window.scrollBy(0, -14);
      else if (ev.clientY > window.innerHeight - 90) window.scrollBy(0, 14);
      var el = document.elementFromPoint(ev.clientX, ev.clientY);
      var over = el && el.closest ? el.closest('.card') : null;
      if (!over || over === card || over.parentNode !== grid) return;
      var kids = Array.prototype.slice.call(grid.children);
      grid.insertBefore(card, kids.indexOf(over) > kids.indexOf(card) ? over.nextSibling : over);
    }
    function up() {
      g.removeEventListener('pointermove', move);
      g.removeEventListener('pointerup', up);
      g.removeEventListener('pointercancel', up);
      card.classList.remove('dragging');
      var qs = $$('.card', grid).map(function (c, i) { return 'list[' + i + ']=' + encodeURIComponent(c.dataset.id); }).join('&');
      fetch('sort?' + qs).then(function () { toast(t('t_order_saved')); }).catch(function () { toast(t('t_order_fail'), true); });
    }
    g.addEventListener('pointermove', move);
    g.addEventListener('pointerup', up);
    g.addEventListener('pointercancel', up);
  });

  /* ---------- global clicks ---------- */
  function closeMenus() { $$('.menu').forEach(function (m) { m.hidden = true; }); }

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.menu-wrap')) closeMenus();
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.dataset.act, id = t.dataset.id;
    switch (act) {
      case 'toggle': return; // handled on change
      case 'new': openDrawer('new'); break;
      case 'pick-type': openDrawer('edit?id=0&type=' + encodeURIComponent(t.dataset.type), initEdit); break;
      case 'edit': closeMenus(); openDrawer('edit?id=' + encodeURIComponent(id), initEdit); break;
      case 'settings': openDrawer('config', initConfig); break;
      case 'close-drawer': closeDrawer(); break;
      case 'menu':
        var m = t.parentNode.querySelector('.menu'), was = m.hidden;
        closeMenus(); m.hidden = !was;
        break;
      case 'details': t.closest('.card').classList.toggle('collapsed'); break;
      case 'clone': flash(t('t_duplicated')); location.href = 'clone?id=' + encodeURIComponent(id); break;
      case 'delete': closeMenus(); askDelete(id, t.dataset.name); break;
      case 'confirm-no': $('#confirm').close(); break;
      case 'confirm-yes':
        if (pendingDelete) { flash(t('t_deleted')); location.href = 'delete?id=' + encodeURIComponent(pendingDelete); }
        break;
      case 'theme':
        var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', cur);
        store('ss_theme', cur); themeIcon();
        break;
      case 'log': $('#logdlg').showModal(); loadLog(); break;
      case 'log-refresh': loadLog(); break;
      case 'log-close': $('#logdlg').close(); break;
      case 'days': setDays(t); break;
      case 'copy-first': copyFirstDay(); break;
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('[data-act="toggle"]')) return;
    var card = t.closest('.card'), on = t.checked, id = t.dataset.id;
    card.dataset.on = on ? '1' : '0';
    card.classList.toggle('paused', !on);
    boot.schedules.forEach(function (s) { if (s.id === id) s.enabled = on ? 1 : 0; });
    refreshNext(); applyFilter();
    fetch('toggle?id=' + encodeURIComponent(id) + '&enabled=' + (on ? 1 : 0))
      .then(function (r) { if (!r.ok) throw new Error(); toast(on ? t('t_enabled') : t('t_paused')); })
      .catch(function () {
        t.checked = !on; card.dataset.on = on ? '0' : '1'; card.classList.toggle('paused', on);
        boot.schedules.forEach(function (s) { if (s.id === id) s.enabled = on ? 0 : 1; });
        refreshNext(); applyFilter(); toast(t('t_update_fail'), true);
      });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawerOpen() && !$('dialog[open]')) closeDrawer();
  });

  /* ---------- log ---------- */
  function loadLog() {
    var pre = $('#logcontent');
    fetch('log').then(function (r) { return r.text(); }).then(function (txt) {
      var lines = txt.split('\n').filter(Boolean).slice(-600);
      pre.innerHTML = lines.length ? lines.map(function (l) {
        var c = /ERROR/.test(l) ? 'l-err' : /SCHED:/.test(l) ? 'l-sch' : /STATUS:/.test(l) ? 'l-sta' : /MQTT/.test(l) ? 'l-mq' : '';
        return '<span class="' + c + '">' + esc(l) + '</span>';
      }).join('\n') : t('log_empty');
      pre.scrollTop = pre.scrollHeight;
    }).catch(function () { pre.textContent = t('log_fail'); });
  }

  /* ---------- live refresh when something changes elsewhere (e.g. MQTT) ---------- */
  setInterval(function () {
    fetch('dirty').then(function (r) { return r.text(); }).then(function (r) {
      if (r === '1') { if (drawerOpen()) dirtyPending = true; else location.reload(); }
    }).catch(function () {});
  }, 3000);

  /* ---------- day helpers ---------- */
  function setDays(btn) {
    var wrap = btn.closest('[data-days]'), set = btn.dataset.set;
    $$('input[type=checkbox]', wrap).forEach(function (c) {
      var v = +c.value;
      c.checked = set === 'all' || (set === 'wk' && v <= 5) || (set === 'we' && v >= 6);
    });
  }
  function copyFirstDay() {
    var on = $('[name="on_1"]').value, off = $('[name="off_1"]').value;
    for (var i = 2; i <= 7; i++) {
      var a = $('[data-name="on_' + i + '"]'), b = $('[data-name="off_' + i + '"]');
      if (a && a._set) a._set(on);
      if (b && b._set) b._set(off);
    }
    toast(t('t_copied'));
  }

  /* ---------- edit form ---------- */
  function initEdit(root) {
    var form = $('#edit-form', root);
    if (!form) return;
    var kind = form.dataset.kind;

    /* device picker */
    var ents = JSON.parse($('#ent-data', root).textContent || '[]');
    var sel = JSON.parse($('#ent-sel', root).textContent || '[]');
    var byId = {};
    ents.forEach(function (x) { byId[x.id] = x; });
    var chips = $('#ent-chips', root), q = $('#ent-q', root), menu = $('#ent-menu', root), active = -1;

    function nameOf(id) { return byId[id] ? (byId[id].name || id) : id; }
    function renderChips() {
      chips.innerHTML = sel.map(function (id, i) {
        return '<span class="ent-chip" data-domain="' + esc(id.split('.')[0]) + '"><span title="' + esc(id) + '">' + esc(nameOf(id)) + '</span>' +
          '<input type="hidden" name="entity_id[]" value="' + esc(id) + '">' +
          '<button type="button" data-rm="' + i + '" aria-label="' + esc(t('remove')) + '">' + icon('x', 'sm') + '</button></span>';
      }).join('');
    }
    function renderMenu() {
      var term = q.value.trim().toLowerCase(), out = '', n = 0, last = '', first = null;
      ents.forEach(function (x) {
        if (sel.indexOf(x.id) >= 0 || n >= 60) return;
        if (term && (x.id.toLowerCase().indexOf(term) < 0 && (x.name || '').toLowerCase().indexOf(term) < 0)) return;
        if (x.domain !== last) { last = x.domain; out += '<div class="grp">' + esc(x.domain.replace(/_/g, ' ')) + '</div>'; }
        out += '<button type="button" data-add="' + esc(x.id) + '">' + esc(x.name || x.id) + '<small>' + esc(x.id) + '</small></button>';
        if (!first) first = x.id;
        n++;
      });
      if (/^[a-z_]+\.[a-z0-9_]+$/.test(term) && !byId[term] && sel.indexOf(term) < 0)
        out += '<div class="grp">' + esc(t('manual')) + '</div><button type="button" data-add="' + esc(term) + '">' + esc(tf('add_x', { x: term })) + '</button>';
      if (!out) out = '<div class="none">' + (ents.length ? t('no_match_dev') : t('dev_load_fail')) + '</div>';
      menu.innerHTML = out; menu.hidden = false; active = -1;
    }
    function addEnt(id) {
      if (id && sel.indexOf(id) < 0) sel.push(id);
      q.value = ''; menu.hidden = true; renderChips();
    }
    renderChips();
    q.addEventListener('focus', renderMenu);
    q.addEventListener('input', renderMenu);
    q.addEventListener('keydown', function (e) {
      var items = $$('button[data-add]', menu);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        active = Math.max(0, Math.min(items.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1)));
        items.forEach(function (b, i) { b.classList.toggle('act', i === active); });
        if (items[active]) items[active].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        var pick = items[active >= 0 ? active : 0];
        if (pick) addEnt(pick.dataset.add);
      } else if (e.key === 'Escape' && !menu.hidden) { e.stopPropagation(); menu.hidden = true; }
    });
    menu.addEventListener('mousedown', function (e) { e.preventDefault(); });
    menu.addEventListener('click', function (e) { var b = e.target.closest('[data-add]'); if (b) addEnt(b.dataset.add); });
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rm]');
      if (b) { sel.splice(+b.dataset.rm, 1); renderChips(); }
    });
    q.addEventListener('blur', function () { setTimeout(function () { menu.hidden = true; }, 120); });

    function domains() { return sel.map(function (id) { return id.split('.')[0]; }); }

    /* time-chip editors */
    $$('.tok', root).forEach(function (box) { initTok(box, domains); });

    /* repeating */
    if (kind === 'recurring') {
      ['on', 'off'].forEach(function (a) {
        ['start', 'end', 'interval'].forEach(function (k) {
          $('#' + a + '_' + k, root).addEventListener('input', function () { genPreview(a, root); });
        });
        genPreview(a, root);
      });
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nameEl = $('#f-name', root);
      if (!sel.length) { toast(t('v_device'), true); q.focus(); return; }

      if (kind === 'recurring') {
        for (var i = 0; i < 2; i++) {
          var a = ['on', 'off'][i], r = genPreview(a, root);
          if (r.error) { toast((TR[a.toUpperCase()] || a) + ': ' + r.error, true); return; }
        }
      }
      var any = $$('.tok input[type=hidden]', root).some(function (h) { return h.value.trim(); }) ||
        (kind === 'recurring' && ($('#on_tod', root).value || $('#off_tod', root).value));
      if (!any) { toast(t('v_one_time'), true); return; }

      if (!nameEl.value.trim()) nameEl.value = nameOf(sel[0]);
      var btn = $('#save-button', root);
      btn.disabled = true;
      fetch('update', { method: 'POST', body: new FormData(form), credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); flash(t('t_saved')); location.reload(); })
        .catch(function () { btn.disabled = false; toast(t('t_save_fail'), true); });
    });
  }

  function genTimes(a, b, step) {
    var re = /^(\d{1,2}):(\d{2})$/, x = re.exec(a), y = re.exec(b);
    if (!x || !y || !(step >= 1)) return null;
    var s = (+x[1]) * 60 + (+x[2]), e = (+y[1]) * 60 + (+y[2]), out = [];
    if (s > e) return null;
    for (var t = s; t <= e && out.length < 1440; t += step) out.push(pad(Math.floor(t / 60)) + ':' + pad(t % 60));
    return out;
  }
  function genPreview(a, root) {
    var st = $('#' + a + '_start', root).value, en = $('#' + a + '_end', root).value, iv = $('#' + a + '_interval', root).value;
    var out = $('#' + a + '_preview', root), tod = $('#' + a + '_tod', root);
    if (!st && !en && !iv) { out.innerHTML = '<span class="hint">' + esc(t('leave_skip')) + '</span>'; tod.value = ''; return {}; }
    if (!st || !en || !iv) { out.innerHTML = ''; tod.value = ''; return { error: t('v_fill') }; }
    var list = genTimes(st, en, parseInt(iv, 10));
    if (!list) { out.innerHTML = '<span class="chip bad">' + esc(t('v_until')) + '</span>'; tod.value = ''; return { error: t('v_check') }; }
    tod.value = list.join(' ');
    out.innerHTML = list.slice(0, 40).map(function (t) { return '<span class="chip"><b>' + t + '</b></span>'; }).join('') +
      (list.length > 40 ? '<span class="chip ghost">' + esc(tf('more_n', { n: list.length - 40 })) + '</span>' : '') +
      '<span class="hint" style="flex:1 1 100%">' + esc(tf('times_per_day', { n: list.length })) + '</span>';
    return {};
  }

  /* ---------- time-chip editor ---------- */
  function initTok(box, getDomains) {
    var kind = box.dataset.kind, hidden = $('input[type=hidden]', box), list = $('.tok-list', box), pop = $('.tok-pop', box);
    var toks = splitToks(hidden.value), editing = -1;

    function commit() {
      toks.sort(function (a, b) { return sortKey(a) - sortKey(b); });
      hidden.value = toks.join(' ');
      render();
    }
    function render() {
      list.innerHTML = toks.map(function (tk, i) {
        var o = parseTok(tk);
        if (!o) return '<span class="chip bad" data-i="' + i + '"><b>' + esc(tk) + '</b><button type="button" data-rm="' + i + '" aria-label="' + esc(t('remove')) + '">' + icon('x', 'sm') + '</button></span>';
        var lv = levelLabel(o);
        return '<span class="chip' + (o.mode !== 'time' ? ' sun' : '') + '" data-i="' + i + '" title="' + esc(t('edit')) + '">' +
          (o.mode !== 'time' ? icon(o.mode, 'sm') : '') + '<b>' + tokLabel(o) + '</b>' + (lv ? '<span class="x">' + lv + '</span>' : '') +
          '<button type="button" data-rm="' + i + '" aria-label="' + esc(t('remove')) + '">' + icon('x', 'sm') + '</button></span>';
      }).join('') + '<button type="button" class="tok-add" data-add>' + icon('plus', 'sm') + ' ' + esc(t('add_time')) + '</button>';
    }
    box._set = function (v) { toks = splitToks(v); pop.hidden = true; commit(); };

    list.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm]');
      if (rm) { e.stopPropagation(); toks.splice(+rm.dataset.rm, 1); pop.hidden = true; commit(); return; }
      if (e.target.closest('[data-add]')) { openPop(-1); return; }
      var chip = e.target.closest('.chip[data-i]');
      if (chip) openPop(+chip.dataset.i);
    });

    function openPop(idx) {
      editing = idx;
      var o = idx >= 0 ? parseTok(toks[idx]) : null;
      var ds = getDomains(), lv = LEVELS.filter(function (l) { return !ds.length || ds.indexOf(l.d) >= 0; });
      var showLevel = kind === 'on' && lv.length;
      var mode = o ? o.mode : 'time';
      pop.innerHTML =
        '<div class="seg" data-role="mode">' +
          ['time', 'sunrise', 'sunset'].map(function (m) { return '<button type="button" data-m="' + m + '" aria-pressed="' + (m === mode) + '">' + esc(t(m === 'time' ? 'm_time' : m === 'sunrise' ? 'm_sunrise' : 'm_sunset')) + '</button>'; }).join('') +
        '</div>' +
        '<div data-role="timebox"><input class="input" type="time" data-f="time" value="' + (o && o.mode === 'time' ? pad(o.h) + ':' + pad(o.m) : '') + '"></div>' +
        '<div data-role="offbox" class="grid2" hidden>' +
          '<select class="input" data-f="dir"><option value="0">' + esc(t('exactly_at')) + '</option><option value="1">' + esc(t('after')) + '</option><option value="-1">' + esc(t('before')) + '</option></select>' +
          '<input class="input" type="number" min="0" max="600" data-f="off" placeholder="' + esc(t('minutes')) + '" inputmode="numeric">' +
        '</div>' +
        (showLevel ?
          '<div class="grid2" data-role="levelbox">' +
            '<select class="input" data-f="lvl"><option value="">' + esc(t('just_on')) + '</option>' + lv.map(function (l) { return '<option value="' + l.c + '">' + esc(t('lv_' + l.c)) + '</option>'; }).join('') + '</select>' +
            '<input class="input" type="number" data-f="lvv" inputmode="decimal" placeholder="' + esc(t('value')) + '" hidden>' +
          '</div>' : '') +
        '<div class="row"><button type="button" class="btn primary sm" data-p="ok">' + esc(idx >= 0 ? t('update') : t('add')) + '</button><button type="button" class="btn sm" data-p="cancel">' + esc(t('cancel')) + '</button></div>';
      pop.hidden = false;
      if (o && o.mode !== 'time') {
        $('[data-f=dir]', pop).value = o.off > 0 ? '1' : o.off < 0 ? '-1' : '0';
        $('[data-f=off]', pop).value = Math.abs(o.off) || '';
      }
      if (o && o.c && showLevel) { $('[data-f=lvl]', pop).value = o.c; $('[data-f=lvv]', pop).value = o.v; }
      syncPop();
      var first = $('[data-f=time]', pop); if (mode === 'time' && first) first.focus();
    }
    function curMode() { return $('[data-m][aria-pressed="true"]', pop).dataset.m; }
    function syncPop() {
      var m = curMode();
      $('[data-role=timebox]', pop).hidden = m !== 'time';
      $('[data-role=offbox]', pop).hidden = m === 'time';
      var d = $('[data-f=dir]', pop), off = $('[data-f=off]', pop);
      off.hidden = d.value === '0';
      var l = $('[data-f=lvl]', pop);
      if (l) {
        var v = $('[data-f=lvv]', pop), def = LEVELS.filter(function (x) { return x.c === l.value; })[0];
        v.hidden = !l.value;
        if (def) { v.max = def.max; v.min = 0; v.step = def.step || '1'; }
      }
    }
    function save() {
      var m = curMode(), tok;
      if (m === 'time') {
        var tv = $('[data-f=time]', pop).value;
        if (!/^\d{2}:\d{2}$/.test(tv)) { toast(t('v_pick_time'), true); return; }
        tok = tv;
      } else {
        var dir = +$('[data-f=dir]', pop).value, mins = parseInt($('[data-f=off]', pop).value || '0', 10) || 0;
        tok = m + (dir && mins ? (dir > 0 ? '+' : '-') + mins : '');
      }
      var l = $('[data-f=lvl]', pop);
      if (l && l.value) {
        var val = $('[data-f=lvv]', pop).value;
        if (val === '' || isNaN(+val)) { toast(t('v_level'), true); return; }
        tok += '>' + l.value + val;
      }
      if (editing >= 0) toks[editing] = tok; else if (toks.indexOf(tok) < 0) toks.push(tok);
      pop.hidden = true; commit();
    }
    pop.addEventListener('click', function (e) {
      var m = e.target.closest('[data-m]');
      if (m) { $$('[data-m]', pop).forEach(function (b) { b.setAttribute('aria-pressed', b === m ? 'true' : 'false'); }); syncPop(); return; }
      var p = e.target.closest('[data-p]');
      if (p) { if (p.dataset.p === 'ok') save(); else pop.hidden = true; }
    });
    pop.addEventListener('change', syncPop);
    pop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); save(); }
      else if (e.key === 'Escape') { e.stopPropagation(); pop.hidden = true; }
    });
    commit();
  }

  /* ---------- settings ---------- */
  function initConfig(root) {
    var form = $('#config-form', root);
    if (!form) return;
    $$('.tabs [data-tab]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.tabs [data-tab]', root).forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        $$('[data-panel]', root).forEach(function (p) { p.hidden = p.dataset.panel !== b.dataset.tab; });
      });
    });
    form.addEventListener('submit', function () {
      // Unchecked switches are not sent by browsers; the server expects an explicit 0.
      $$('input[type=checkbox]', form).forEach(function (c) {
        if (!c.checked) {
          var h = document.createElement('input');
          h.type = 'hidden'; h.name = c.name; h.value = '0';
          form.appendChild(h);
        }
      });
      flash(t('t_settings_saved'));
    });
  }
})();
