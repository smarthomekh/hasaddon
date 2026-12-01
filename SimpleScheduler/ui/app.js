/* SimpleScheduler 4 – web interface
 *
 * The page receives its first state embedded in the template, then talks to the
 * Flask API (relative URLs, so it works behind Home Assistant ingress). Every call
 * that changes something answers with the full state, which is drawn again.
 */
'use strict';

/* ============================================================
   Constants
   ============================================================ */
/* WD_EN is only used to read the weekday from Intl (never shown); WD and WD_LONG are the names shown,
   they follow the language (see applyLang) */
const WD_EN = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
let WD = WD_EN.slice(), WD_LONG = WD_EN.slice();
const ACTION_WORDS = {
  cover:['Open','Close'], valve:['Open','Close'], vacuum:['Start','Return home'], script:['Run','Stop'],
  automation:['Enable','Disable'], button:['Press',null], input_button:['Press',null], scene:['Activate',null]
};
const FEATURES_BY_DOMAIN = {
  light:['brightness','color'], cover:['position'], valve:['position'], fan:['fan'],
  climate:['hvac','temperature'], humidifier:['humidity'], script:['params']
};
/* Climate modes an "on" event can set (same list as HVAC_MODES in the server) */
const HVAC_MODES = ['heat','cool','heat_cool','auto','dry','fan_only'];
const HVAC_LABELS = { heat:'Heat', cool:'Cool', heat_cool:'Heat/Cool', auto:'Auto', dry:'Dry', fan_only:'Fan only' };
const hvacLabel = m => tr(HVAC_LABELS[m] || m);
/* Domains whose state an event can force until the next event (same list as FORCE_DOMAINS in the server) */
const FORCE_DOMAINS = ['light','switch','input_boolean','fan','cover','valve','climate','humidifier','media_player','automation'];
const ICON = {
  lock:'<svg class="force-ic" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  grip:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  pencil:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  chev:'<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  trash:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  x:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  sunrise:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 18a5 5 0 0 0-10 0M12 2v7M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M8 6l4-4 4 4"/></svg>',
  sunset:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 18a5 5 0 0 0-10 0M12 9V2M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M16 5l-4 4-4-4"/></svg>',
  clock:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  globe:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  zoomIn:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>',
  zoomOut:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/></svg>'
};

/* ============================================================
   State
   ============================================================ */
const app = {
  schedulers:{}, layout:{ order:[], groups:{} }, options:{}, sun:{}, status:{}, version:0, timeZone:'UTC',
  openDetails:{}, entities:[], entitiesLoaded:false, notifiers:null
};
let NOW = { day:1, minute:0 };       // weekday (1 = Monday) and minute of the day in Home Assistant's time zone
let seq = 0;
let ed = null;                       // editor state when the editor is open
let drag = null;                     // drag & drop state
let pendingReload = false;

function uid(){ seq++; return 'e' + seq + Math.random().toString(16).slice(2,6); }

function refreshNow(){
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone:app.timeZone, weekday:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23' }).formatToParts(new Date());
    const part = type => parts.find(p => p.type === type).value;
    NOW = { day:WD_EN.indexOf(part('weekday')) + 1, minute:Number(part('hour')) * 60 + Number(part('minute')) };
  } catch (err) {
    const d = new Date();
    NOW = { day:((d.getDay() + 6) % 7) + 1, minute:d.getHours() * 60 + d.getMinutes() };
  }
}

/* ============================================================
   Time, entries and text helpers
   ============================================================ */
function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function toMin(hhmm){ const [h,m] = hhmm.split(':').map(Number); return h*60 + m; }
function toHHMM(min){ min = ((min % 1440) + 1440) % 1440; return String(Math.floor(min/60)).padStart(2,'0') + ':' + String(min%60).padStart(2,'0'); }
function sunTime(kind){ return app.sun[kind] || (kind === 'sunrise' ? '06:00' : '18:00'); }

function parseTimeToken(str){
  str = String(str).trim().toLowerCase().replace(/\s/g, '');
  let m = str.match(/^(sunrise|sunset)([+-]\d{1,3})?$/);
  if (m) return { kind:m[1], offset:m[2] ? parseInt(m[2], 10) : 0 };
  m = str.match(/^([01]?\d|2[0-3])[:.]([0-5]\d)$/);
  if (m) return { kind:'clock', value:String(m[1]).padStart(2,'0') + ':' + m[2] };
  return null;
}
function timeToken(t){
  if (t.kind === 'clock') return t.value;
  return t.kind + (t.offset ? (t.offset > 0 ? '+' : '') + t.offset : '');
}
function minuteOf(t){
  if (t.kind === 'clock') return toMin(t.value);
  return Math.max(0, Math.min(1439, toMin(sunTime(t.kind)) + (t.offset || 0)));
}
function timeHTML(t){
  if (t.kind === 'clock') return esc(t.value);
  const off = t.offset ? ' ' + (t.offset > 0 ? '+' : '−') + tr('{n} min', { n:Math.abs(t.offset) }) : '';
  return ICON[t.kind] + tr(t.kind === 'sunrise' ? 'Sunrise' : 'Sunset') + off;
}
/* Random time: the event runs at any minute from `random` minutes before to `random` minutes after
   its time (a different minute every day, drawn by the server). The window is cut at midnight */
const RANDOM_MAX = 120;
/* Minutes before and after its time an event can run: `random` (daily and weekly, the same on both sides)
   or `random_range` [before, after] (the "off" events of a recurring "Turn on, then off at random") */
function randomBounds(e){
  if (e.random_range) return { before:e.random_range[0], after:e.random_range[1] };
  const r = e.random || 0;
  return { before:r, after:r };
}
function hasRandom(e){ const b = randomBounds(e); return b.before > 0 || b.after > 0; }
function randomText(e){
  const b = randomBounds(e);
  return b.before === b.after ? '±' + b.before : '−' + b.before + '/+' + b.after;
}
function randomWindow(e){
  const m = minuteOf(e.time), b = randomBounds(e);
  return { from:Math.max(0, m - b.before), to:Math.min(1439, m + b.after) };
}
function randomHTML(e){
  if (!hasRandom(e)) return '';
  const w = randomWindow(e);
  return '<span class="rnd" title="' + esc(tr('Random time: any minute from {a} to {b}', { a:toHHMM(w.from), b:toHHMM(w.to) })) + '">' + randomText(e) + '</span>';
}
/* Same check as the server: the window of a random event can't reach the time (or the window) of the
   event before or after it on the same day. Returns the error message, or '' when the windows are fine.
   With `onlyId` only the pairs that include that event are checked (the event being edited) */
function randomOverlap(entries, domains, onlyId){
  const label = e => '“' + actionWord(e.action, domains) + ' ' + timeToken(e.time) + (hasRandom(e) ? ' ' + randomText(e) : '') + '” (' +
    (hasRandom(e) ? toHHMM(randomWindow(e).from) + '–' + toHHMM(randomWindow(e).to) : toHHMM(minuteOf(e.time))) + ')';
  for (let day = 1; day <= 7; day++){
    const evs = eventsForDay(entries, day);
    for (let i = 1; i < evs.length; i++){
      const a = evs[i-1].entry, b = evs[i].entry;
      if (onlyId && a.id !== onlyId && b.id !== onlyId) continue;
      if ((hasRandom(a) || hasRandom(b)) && evs[i-1].min + randomBounds(a).after >= evs[i].min - randomBounds(b).before)
        return tr('The random window of {a} overlaps {b} on {day}. Make it narrower or move one of the events.', { a:label(a), b:label(b), day:WD[day-1] });
    }
  }
  return '';
}
function daysSummary(days){
  const s = [...days].sort().join('');
  if (s === '1234567') return tr('Every day');
  if (s === '12345') return tr('Mon–Fri');
  if (s === '67') return tr('Weekends');
  if (s === '') return tr('No days');
  return [...s].map(d => WD[d-1]).join(', ');
}
function domainsOf(entityIds){ return [...new Set(entityIds.map(id => id.split('.')[0]))]; }
function actionWord(action, domains){
  if (domains.length === 1 && ACTION_WORDS[domains[0]]) {
    const w = ACTION_WORDS[domains[0]][action === 'on' ? 0 : 1];
    if (w) return tr(w);
  }
  return tr(action === 'on' ? 'On' : 'Off');
}
function entityName(id){ const e = app.entities.find(x => x.id === id); return e ? e.name : id; }

function extraHTML(x){
  const out = [];
  if (x.brightness !== undefined) out.push(x.brightness + '%');
  if (x.brightness_abs !== undefined) out.push(tr('Bri {n}', { n:x.brightness_abs }));
  if (x.color) out.push('<span class="swatch" style="background:' + esc(x.color) + '"></span>');
  if (x.kelvin !== undefined) out.push(x.kelvin + 'K');
  if (x.position !== undefined) out.push(tr('Pos {n}%', { n:x.position }));
  if (x.fan !== undefined) out.push(tr('Fan {n}%', { n:x.fan }));
  if (x.hvac_mode) out.push(esc(hvacLabel(x.hvac_mode)));
  if (x.temperature !== undefined) out.push(x.temperature + '°' + (x.temperature_only ? ' ' + tr('only') : ''));
  if (x.temperature_low !== undefined) out.push(x.temperature_low + '–' + x.temperature_high + '°' + (x.temperature_only ? ' ' + tr('only') : ''));
  if (x.humidity !== undefined) out.push(tr('{n}% RH', { n:x.humidity }));
  if (x.params) out.push('{…}');
  return out.join(' ');
}

function eventsForDay(entries, day){
  return entries.filter(e => e.weekdays.includes(String(day)))
                .map(e => ({ min:minuteOf(e.time), action:e.action, entry:e }))
                .sort((a,b) => a.min - b.min);
}
/* Events that only run when the condition is false are not drawn, to keep the bar readable */
function drawnEvents(entries, day){ return eventsForDay(entries, day).filter(ev => ev.entry.if_condition !== false); }

function bandsForDay(entries, day){
  // The week is a loop: at midnight the state is the one left by the last event of the previous days
  // (a scheduler with events on a single day starts from its own last event of the week before).
  // A day without events gets one band with that state. No events in the whole week: no bands.
  let current = null;
  for (let back = 1; back <= 7 && current === null; back++){
    const before = drawnEvents(entries, ((day - 1 - back) % 7 + 7) % 7 + 1);
    if (before.length) current = before[before.length-1].action;
  }
  if (current === null) return [];
  const events = drawnEvents(entries, day);
  let prev = 0;
  const segs = [];
  for (const ev of events){
    if (ev.min > prev) segs.push({ from:prev, to:ev.min, state:current });
    current = ev.action; prev = ev.min;
  }
  segs.push({ from:prev, to:1440, state:current });
  return segs;
}
/* Pulses must turn off on the same day: '' when the rule is fine, the error message otherwise (same check as the server) */
function recurringMidnightError(rule){
  if (rule.action !== 'pulse' && rule.action !== 'pulse_random') return '';
  const from = toMin(rule.from), to = toMin(rule.to), every = Math.max(1, Number(rule.every) || 60);
  if (to < from) return '';
  const lastOn = from + Math.floor((to - from) / every) * every;
  const longest = rule.action === 'pulse' ? Number(rule.duration) : Number(rule.duration_max);
  if (lastOn + longest <= 1439) return '';
  return tr('The last “on” at {time} could turn off after midnight: keep the time on within {n} minutes or end earlier.', { time:toHHMM(lastOn), n:1439 - lastOn });
}
function generateRecurring(rule){
  const entries = [];
  const from = toMin(rule.from), to = toMin(rule.to), every = Math.max(1, Number(rule.every) || 60);
  if (to < from) return entries;
  // the extra settings go on every "on" event, the condition choice on every event
  const ifCondition = rule.if_condition !== false;
  const mk = (action, minute) => ({ id:uid(), action, time:{ kind:'clock', value:toHHMM(minute) }, weekdays:rule.weekdays,
                                    extra:action === 'on' ? JSON.parse(JSON.stringify(rule.extra || {})) : {}, if_condition:ifCondition });
  for (let t = from; t <= to && entries.length < 600; t += every){
    if (rule.action === 'off') { entries.push(mk('off', t)); continue; }
    entries.push(mk('on', t));
    if (rule.action === 'pulse' && t + Number(rule.duration) < 1440) entries.push(mk('off', t + Number(rule.duration)));
    if (rule.action === 'pulse_random'){
      // the "off" sits halfway between the shortest and the longest time on, with an asymmetric window (same as the server)
      const low = t + Number(rule.duration_min), high = Math.min(1439, t + Number(rule.duration_max));
      if (low < 1440){
        const off = mk('off', Math.floor((low + high) / 2));
        const middle = Math.floor((low + high) / 2);
        if (high > low) off.random_range = [middle - low, high - middle];
        entries.push(off);
      }
    }
  }
  return entries;
}

/* Conversion between the file format and the editor format (times as objects) */
function fromServer(s){
  return {
    id:s.id, name:s.name, type:s.type, enabled:s.enabled, entities:[...s.entities], condition:s.condition || '', retry:s.retry !== false,
    rule:s.rule ? { ...s.rule } : null,
    entries:(s.entries || []).map(e => ({ id:uid(), action:e.action, time:parseTimeToken(e.time) || { kind:'clock', value:'00:00' },
                                          weekdays:e.weekdays, extra:e.extra || {}, if_condition:e.if_condition !== false, force:e.force === true,
                                          random:e.random || 0, random_range:e.random_range || null }))
  };
}
function toServer(d){
  return {
    id:d.id, name:d.name.trim(), type:d.type, enabled:d.enabled, entities:d.entities, condition:d.condition, retry:d.retry,
    rule:d.type === 'recurring' ? d.rule : undefined,
    entries:d.type === 'recurring' ? [] : d.entries.map(e => ({ action:e.action, time:timeToken(e.time), weekdays:e.weekdays, extra:e.extra, if_condition:e.if_condition, force:e.force === true,
                                                                random:e.random || undefined }))
  };
}

/* Text format for preview and manual editing:  on sunset-15 12345 B70 C#FFB35C R30 if:false force */
function settingsToText(action, x, ifCondition, force, random){
  // the optional settings at the end of a line: extra settings, R (random time), if:false, force, then J{…} (always last)
  const parts = [];
  x = x || {};
  if (action === 'on'){
    if (x.brightness !== undefined) parts.push('B' + x.brightness);
    if (x.brightness_abs !== undefined) parts.push('BA' + x.brightness_abs);
    if (x.color) parts.push('C' + x.color);
    if (x.kelvin !== undefined) parts.push('K' + x.kelvin);
    if (x.position !== undefined) parts.push('P' + x.position);
    if (x.fan !== undefined) parts.push('F' + x.fan);
    if (x.hvac_mode) parts.push('M' + x.hvac_mode);
    if (x.temperature !== undefined) parts.push((x.temperature_only ? 'TO' : 'T') + x.temperature);
    if (x.temperature_low !== undefined) parts.push((x.temperature_only ? 'TO' : 'T') + x.temperature_low + '-' + x.temperature_high);
    if (x.humidity !== undefined) parts.push('H' + x.humidity);
  }
  if (random) parts.push('R' + random);
  if (ifCondition === false) parts.push('if:false');
  if (force) parts.push('force');
  if (action === 'on' && x.params) parts.push('J' + JSON.stringify(x.params));
  return parts;
}
function entryToLine(e){
  return [e.action, timeToken(e.time), e.weekdays, ...settingsToText(e.action, e.extra, e.if_condition, e.force, e.random)].join(' ');
}
function splitParams(text){
  // J{…} can contain spaces, so it is cut off before splitting the rest into tokens
  const j = text.search(/(^|\s)J\{/);
  if (j < 0) return { rest:text, params:null };
  const start = text[j] === 'J' ? j : j + 1;
  return { rest:text.slice(0, start).trim(), params:text.slice(start + 1) };
}
function lineToEntry(line){
  const { rest, params } = splitParams(line.trim());
  const tok = rest.split(/\s+/);
  const action = (tok[0] || '').toLowerCase();
  if (action !== 'on' && action !== 'off') throw tr('must start with “on” or “off”');
  const time = parseTimeToken(tok[1] || '');
  if (!time) throw tr('time must be hh:mm, sunrise±minutes or sunset±minutes');
  const days = tok[2] || '';
  if (!/^[1-7]{1,7}$/.test(days)) throw tr('weekdays must be digits from 1 (Mon) to 7 (Sun)');
  const { extra, ifCondition, force, random } = parseSettings(tok.slice(3), params);
  if (action === 'off' && Object.keys(extra).length) throw tr('extra settings work only with “on” events');
  return { id:uid(), action, time, weekdays:[...new Set(days)].sort().join(''), extra, if_condition:ifCondition, force, random };
}
function parseSettings(tokens, params){
  const extra = {};
  let ifCondition = true, force = false, random = 0;
  for (const t of tokens){
    let m;
    if ((m = t.match(/^R(\d{1,3})$/i))){
      if (+m[1] < 1 || +m[1] > RANDOM_MAX) throw tr('random time must be from R1 to R{max}', { max:RANDOM_MAX });
      random = +m[1]; continue;
    }
    if (t.toLowerCase() === 'if:false') { ifCondition = false; continue; }
    if (t.toLowerCase() === 'force') { force = true; continue; }
    if ((m = t.match(/^BA(\d{1,3})(?:\|(K?)([0-9a-f]{4,6}))?$/i)) || (m = t.match(/^B(\d{1,3})(?:\|(K?)([0-9a-f]{4,6}))?$/i))){
      // also accepts the version 3 forms B75|FFA500 and B20|K4700
      if (/^BA/i.test(t)) extra.brightness_abs = Math.min(255, +m[1]); else extra.brightness = Math.min(100, +m[1]);
      if (m[3] && m[2]) extra.kelvin = +m[3];
      else if (m[3]) { if (!/^[0-9a-f]{6}$/i.test(m[3])) throw tr('invalid color “{value}”', { value:m[3] }); extra.color = '#' + m[3].toUpperCase(); }
    }
    else if ((m = t.match(/^C#?([0-9a-f]{6})$/i))) extra.color = '#' + m[1].toUpperCase();
    else if ((m = t.match(/^K(\d{4,5})$/i))) extra.kelvin = +m[1];
    else if ((m = t.match(/^P(\d{1,3})$/i))) extra.position = Math.min(100, +m[1]);
    else if ((m = t.match(/^F(\d{1,3})$/i))) extra.fan = Math.min(100, +m[1]);
    else if ((m = t.match(/^T(O?)(\d{1,2}(?:\.\d)?)-(\d{1,2}(?:\.\d)?)$/i))){
      if (+m[2] >= +m[3]) throw tr('in a temperature range the low value must be lower than the high one');
      extra.temperature_low = +m[2]; extra.temperature_high = +m[3]; if (m[1]) extra.temperature_only = true;
    }
    else if ((m = t.match(/^TO(\d{1,2}(\.\d)?)$/i))) { extra.temperature = +m[1]; extra.temperature_only = true; }
    else if ((m = t.match(/^T(\d{1,2}(\.\d)?)$/i))) extra.temperature = +m[1];
    else if ((m = t.match(/^H(\d{1,3})$/i))) extra.humidity = Math.min(100, +m[1]);
    else if ((m = t.match(/^M([a-z_]+)$/i))){
      if (!HVAC_MODES.includes(m[1].toLowerCase())) throw tr('unknown climate mode “{value}” (use {list})', { value:m[1], list:HVAC_MODES.join(', ') });
      extra.hvac_mode = m[1].toLowerCase();
    }
    else throw tr('unknown setting “{value}”', { value:t });
  }
  if (params !== null){
    let parsed;
    try { parsed = JSON.parse(params); } catch (err) { throw tr('script parameters are not valid JSON'); }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw tr('script parameters must be a JSON object');
    extra.params = parsed;
  }
  return { extra, ifCondition, force, random };
}

/* ============================================================
   Server communication
   ============================================================ */
async function api(method, path, body){
  const res = await fetch(path, { method, headers:body !== undefined ? { 'Content-Type':'application/json' } : {}, body:body !== undefined ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch (err) { data = null; }
  if (!res.ok) throw new Error((data && data.error) ? tr(data.error) : tr('The request failed ({status})', { status:res.status }));
  return data;
}

function applyState(state){
  app.schedulers = Object.fromEntries(state.schedulers.map(s => [s.id, fromServer(s)]));
  app.layout = state.layout;
  app.options = state.options;
  app.sun = state.sun || {};
  app.sunWeek = state.sun_week || [];
  app.status = state.status || {};
  app.version = state.version;
  app.timeZone = state.time_zone || 'UTC';
  applyTheme(app.options.theme);
  renderInfobar();
  renderList();
  if (!calEl.hidden) renderCalendar();
}

/* ============================================================
   Language: English and Khmer (the strings are in i18n.js)
   ============================================================ */
function applyLang(lang, quiet){
  setLang(lang, !quiet);
  WD = DAYS[LANG].short.slice();
  WD_LONG = DAYS[LANG].long.slice();
  document.documentElement.lang = LANG;
  document.querySelectorAll('#lang-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
  applyStaticI18n();
  if (quiet) return;
  renderInfobar();
  renderList();
  if (!calEl.hidden) renderCalendar();
  if (ed){ ed.condResult = ''; updateEditorTitle(); renderEditor(); }
  if (optDraft && !document.getElementById('sheet-options').hidden) renderOptions();
  if (!document.getElementById('sheet-logs').hidden) renderLogs();
}


/* "light" and "dark" force a theme; "auto" leaves it to the device (prefers-color-scheme in the CSS) */
function applyTheme(theme){
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
}

async function reloadState(){
  try { applyState(await api('GET', 'api/state')); } catch (err) { toast(err.message); }
}

/* Runs a request that changes data: the answer carries the new state */
async function mutate(promise, okMessage){
  try {
    const data = await promise;
    if (data && data.state) applyState(data.state);
    if (okMessage) toast(okMessage);
    return data;
  } catch (err) {
    toast(err.message);
    reloadState();
    return null;
  }
}

async function loadEntities(force){
  if (app.entitiesLoaded && !force) return;
  try { app.entities = await api('GET', 'api/entities'); app.entitiesLoaded = true; }
  catch (err) { app.entitiesLoaded = false; }
}

function saveLayout(message){ return mutate(api('POST', 'api/layout', app.layout), message); }

/* Server-Sent Events: the server sends a version number at every change (MQTT switch, midnight, another browser)
   and the page reloads its data. EventSource reconnects by itself when the add-on restarts */
const events = new EventSource('api/events');
events.onmessage = (event) => {
  let v;
  try { v = JSON.parse(event.data); } catch (err) { return; }
  const connected = !!v.home_assistant;
  if (connected !== !!app.status.home_assistant){ app.status.home_assistant = connected; renderInfobar(); }
  if (v.version !== app.version){
    if (ed || drag) pendingReload = true;
    else reloadState();
  }
};
setInterval(() => { if (!drag && !ed && !listEl.contains(document.activeElement)) { renderInfobar(); renderList(); } }, 60000);

function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ============================================================
   Main view
   ============================================================ */
const listEl = document.getElementById('list');

function miniTimelineHTML(entries, day, showTicks){
  const bands = bandsForDay(entries, day);
  // a day without events shows its bar only when it stays on from the day before
  if (!eventsForDay(entries, day).length && !bands.some(s => s.state === 'on'))
    return '<div class="mini-empty">' + tr(day === NOW.day ? 'Nothing today' : 'Nothing on {day}', { day:WD[day-1] }) + '</div>';
  let html = '<div class="mini-track">';
  for (const s of bands) html += '<div class="seg ' + s.state + '" style="left:' + (s.from/14.4) + '%;width:' + ((s.to-s.from)/14.4) + '%"></div>';
  html += randomBandsHTML(entries, day, 'mini-rnd') + '</div>';
  if (day === NOW.day) html += '<div class="mini-now" style="left:' + (NOW.minute/14.4) + '%" title="' + tr('Now') + '"></div>';
  if (showTicks) html += '<div class="mini-ticks"><span style="left:0;transform:none">0</span><span style="left:25%">6</span><span style="left:50%">12</span><span style="left:75%">18</span><span style="right:0;transform:none">24</span></div>';
  return html;
}

function dayLinesHTML(entries, domains){
  // identical consecutive days are shown once, so a Mon–Fri plan takes one line
  const rows = [];
  for (let d = 1; d <= 7; d++){
    const evs = eventsForDay(entries, d);
    if (!evs.length) continue;
    const text = evs.map(ev => '<span class="ev-txt ' + ev.action + '"><b>' + actionWord(ev.action, domains) + '</b> ' + timeHTML(ev.entry.time) +
      (hasRandom(ev.entry) ? ' <span class="muted">' + randomText(ev.entry) + '</span>' : '') +
      (ev.entry.action === 'on' && extraHTML(ev.entry.extra) ? ' <span class="muted">' + extraHTML(ev.entry.extra) + '</span>' : '') +
      (ev.entry.if_condition === false ? ' <span class="if-false">' + tr('if false') + '</span>' : '') +
      (ev.entry.force ? ' <span title="' + tr('Forced until the next event') + '">' + ICON.lock + '</span>' : '') + '</span>').join('');
    const last = rows[rows.length-1];
    if (last && last.text === text && last.days[last.days.length-1] === d-1) last.days.push(d);
    else rows.push({ days:[d], text });
  }
  if (!rows.length) return '<span class="badges-empty">' + tr('No events yet') + '</span>';
  let html = '<div class="daylines">';
  for (const r of rows){
    const label = r.days.length === 7 ? tr('Every day') : r.days.length > 2 ? WD[r.days[0]-1] + '–' + WD[r.days[r.days.length-1]-1] : r.days.map(d => WD[d-1]).join(', ');
    html += '<span class="d">' + label + '</span><span class="ev">' + r.text + '</span>';
  }
  return html + '</div>';
}

/* The next event of a scheduler counted from now: { ev, off } (off = days from today), or null.
   Events that run only when the condition is false are left out, as in the bars */
function nextEvent(s){
  for (let off = 0; off < 8; off++){
    const day = (NOW.day - 1 + off) % 7 + 1;
    const evs = drawnEvents(s.entries, day).filter(ev => off > 0 || ev.min > NOW.minute);
    if (evs.length) return { ev:evs[0], off };
  }
  return null;
}
function nextText(s){
  if (!s.enabled) return tr('Paused');
  const n = nextEvent(s);
  if (!n) return tr('No upcoming events');
  const when = n.off === 0 ? tr('today') : n.off === 1 ? tr('tomorrow') : WD_LONG[(NOW.day - 1 + n.off) % 7];
  return tr('Next: {action} at {time}, {when}', { action:actionWord(n.ev.action, domainsOf(s.entities)), time:toHHMM(n.ev.min), when });
}

function schedulerRowHTML(s){
  const domains = domainsOf(s.entities);
  // with "always show details" on, the arrow hides details instead of showing them
  const open = app.options.details_uncovered ? !app.openDetails[s.id] : !!app.openDetails[s.id];
  const typeName = tr({ daily:'Daily', weekly:'Weekly', recurring:'Recurring' }[s.type]);
  const entLabel = s.entities.length === 1 ? entityName(s.entities[0]) : trn(s.entities.length, '{n} entity', '{n} entities');
  let html = '<article class="sched' + (s.enabled ? '' : ' disabled') + '" data-id="' + s.id + '" data-kind="sched">' +
    '<div class="sched-main">' +
      '<button class="handle" aria-label="' + esc(tr('Drag to reorder {name}', { name:s.name })) + '">' + ICON.grip + '</button>' +
      '<div class="title" data-act="edit" role="button" tabindex="0" aria-label="' + esc(tr('Edit {name}', { name:s.name })) + '"><span class="name">' + esc(s.name) + '</span>' +
        '<span class="meta"><span class="tag">' + typeName + '</span><span class="ents">' + esc(entLabel) + '</span>' + (s.condition ? '<span class="tag" title="' + esc(tr('Has a condition')) + '">' + tr('if') + '</span>' : '') + '</span>' +
        '<span class="next">' + esc(nextText(s)) + '</span></div>' +
      '<div class="mini" data-act="edit" title="' + esc(tr('Today’s plan')) + '">' + miniTimelineHTML(s.entries, NOW.day, true) + '</div>' +
      '<div class="actions">' +
        '<button class="icon-btn' + (open ? ' active' : '') + '" data-act="details" aria-label="' + esc(tr(open ? 'Hide details' : 'Show details')) + '" title="' + esc(tr(open ? 'Hide details' : 'Show details')) + '" aria-expanded="' + open + '">' + ICON.chev + '</button>' +
        '<button class="icon-btn" data-act="edit" aria-label="' + esc(tr('Edit {name}', { name:s.name })) + '" title="' + esc(tr('Edit')) + '">' + ICON.pencil + '</button>' +
        '<label class="switch" title="' + esc(tr(s.enabled ? 'Enabled' : 'Disabled')) + '"><input type="checkbox" data-act="toggle"' + (s.enabled ? ' checked' : '') + ' aria-label="' + esc(tr('Enable {name}', { name:s.name })) + '"><span class="knob"></span></label>' +
      '</div>' +
    '</div>';
  if (open){
    html += '<div class="details"><div><h4>' + tr('Entities') + '</h4><div class="chips">' +
      s.entities.map(id => '<span class="chip">' + esc(entityName(id)) + ' <small>' + esc(id) + '</small></span>').join('') +
      '</div></div><div><h4>' + tr('Schedule') + '</h4>' + dayLinesHTML(s.entries, domains) + '</div>';
    if (s.condition) html += '<div><h4>' + tr('Condition') + '</h4><div class="code">' + esc(s.condition) + '</div></div>';
    if (!s.retry) html += '<div class="muted">' + tr('No retry if an entity doesn’t respond.') + '</div>';
    html += '</div>';
  }
  return html + '</article>';
}

function renderList(){
  refreshNow();
  const total = Object.keys(app.schedulers).length;
  document.getElementById('list-count').textContent = total ? trn(total, '{n} scheduler', '{n} schedulers') : '';
  if (!app.layout.order.length){
    listEl.innerHTML = '<div class="empty-state"><div class="empty-art" aria-hidden="true"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></div>' +
      '<h3>' + tr('No schedulers yet') + '</h3><p>' + tr('Create your first one to switch lights, fans, heating or anything else at the times you choose.') + '</p>' +
      '<button class="btn primary big" data-act="new">' + tr('Create a scheduler') + '</button></div>';
    return;
  }
  let html = '';
  for (const id of app.layout.order){
    if (app.layout.groups[id]){
      const g = app.layout.groups[id];
      const kids = g.children.map(c => app.schedulers[c]).filter(Boolean);
      const anyOn = kids.some(k => k.enabled);
      html += '<section class="group' + (g.collapsed ? ' collapsed' : '') + (anyOn ? '' : ' disabled') + '" data-id="' + id + '" data-kind="group">' +
        '<div class="group-head">' +
          '<button class="handle" aria-label="' + esc(tr('Drag group {name}', { name:g.name })) + '">' + ICON.grip + '</button>' +
          '<button class="icon-btn" data-act="collapse" aria-label="' + esc(tr(g.collapsed ? 'Expand group' : 'Collapse group')) + '" aria-expanded="' + !g.collapsed + '">' + ICON.chev + '</button>' +
          '<input class="group-name" value="' + esc(g.name) + '" aria-label="' + esc(tr('Group name')) + '" data-act="rename" maxlength="60">' +
          '<span class="group-count">' + trn(kids.length, '{n} scheduler', '{n} schedulers') + '</span>' +
          '<button class="icon-btn danger" data-act="delgroup" aria-label="' + esc(tr('Delete group (schedulers are kept)')) + '" title="' + esc(tr('Delete group (schedulers are kept)')) + '">' + ICON.trash + '</button>' +
          '<label class="switch" title="' + esc(tr('Enable or disable every scheduler in this group')) + '"><input type="checkbox" data-act="togglegroup"' + (anyOn ? ' checked' : '') + (kids.length ? '' : ' disabled') + ' aria-label="' + esc(tr('Enable group {name}', { name:g.name })) + '"><span class="knob"></span></label>' +
        '</div>' +
        '<div class="group-body" data-container="' + id + '">' +
          (kids.length ? kids.map(schedulerRowHTML).join('') : '<div class="empty-hint">' + tr('Drag schedulers here') + '</div>') +
        '</div></section>';
    } else if (app.schedulers[id]) {
      html += schedulerRowHTML(app.schedulers[id]);
    }
  }
  listEl.innerHTML = html;
}

function renderInfobar(){
  const online = !!app.status.home_assistant;
  const sunNote = app.sun.approximated ? ' title="' + esc(tr('Approximated with tomorrow’s time: the add-on started after it')) + '"' : '';
  document.getElementById('infobar').innerHTML =
    '<span class="status ' + (online ? 'ok' : 'bad') + '"><i class="dot' + (online ? '' : ' off') + '"></i>' + tr(online ? 'Connected to Home Assistant' : 'Home Assistant offline, events wait for it') + '</span>' +
    '<span class="sun-chip" style="color:var(--sunrise)"' + sunNote + '>' + ICON.sunrise + '<span>' + tr('Sunrise') + ' ' + esc(sunTime('sunrise')) + '</span></span>' +
    '<span class="sun-chip" style="color:var(--sunset)"' + sunNote + '>' + ICON.sunset + '<span>' + tr('Sunset') + ' ' + esc(sunTime('sunset')) + '</span></span>' +
    '<span class="muted tz">' + ICON.globe + esc(app.timeZone) + '</span>' +
    (app.options.mqtt_enabled ? '<span class="muted" title="' + esc(tr('MQTT switches')) + '">MQTT: ' + esc(app.status.mqtt || '') + '</span>' : '') +
    '<span class="legend"><span><i style="background:var(--on)"></i>' + tr('On') + '</span><span><i style="background:var(--off-soft);border:1px solid var(--line-strong)"></i>' + tr('Off') + '</span></span>';
}

/* ---------- list interactions ---------- */
const pendingGroupDelete = {};

listEl.addEventListener('click', ev => {
  const btn = ev.target.closest('[data-act]');
  if (!btn || btn.tagName === 'INPUT') return;
  const act = btn.dataset.act;
  const item = btn.closest('[data-kind]');
  const id = item && item.dataset.id;
  if (act === 'details'){ app.openDetails[id] = !app.openDetails[id]; renderList(); }
  if (act === 'edit') openEditor(id);
  if (act === 'new') openChooser();
  if (act === 'collapse'){ app.layout.groups[id].collapsed = !app.layout.groups[id].collapsed; renderList(); saveLayout(); }
  if (act === 'delgroup'){
    if (!pendingGroupDelete[id]){
      pendingGroupDelete[id] = true;
      btn.style.color = 'var(--danger)'; btn.style.background = 'var(--danger-soft)';
      btn.setAttribute('aria-label', tr('Click again to delete the group'));
      toast(tr('Click the bin again to delete the group. Its schedulers stay.'));
      setTimeout(() => { delete pendingGroupDelete[id]; if (btn.isConnected){ btn.style.color = ''; btn.style.background = ''; } }, 3000);
      return;
    }
    const g = app.layout.groups[id], pos = app.layout.order.indexOf(id);
    app.layout.order.splice(pos, 1, ...g.children);
    delete app.layout.groups[id];
    renderList();
    saveLayout(tr('Group deleted, schedulers moved out'));
  }
});

listEl.addEventListener('change', ev => {
  const input = ev.target;
  const item = input.closest('[data-kind]');
  if (!item) return;
  const id = item.dataset.id;
  if (input.dataset.act === 'toggle'){
    const s = app.schedulers[id];
    s.enabled = input.checked;
    renderList();
    mutate(api('POST', 'api/schedulers/' + id + '/enabled', { enabled:input.checked }), tr(input.checked ? '{name} enabled' : '{name} disabled', { name:s.name }));
  }
  if (input.dataset.act === 'togglegroup'){
    const g = app.layout.groups[id];
    g.children.forEach(c => { if (app.schedulers[c]) app.schedulers[c].enabled = input.checked; });
    renderList();
    mutate(api('POST', 'api/groups/' + id + '/enabled', { enabled:input.checked }), tr(input.checked ? 'Group “{name}” enabled' : 'Group “{name}” disabled', { name:g.name }));
  }
  if (input.dataset.act === 'rename'){
    const name = input.value.trim();
    if (name && name !== app.layout.groups[id].name){ app.layout.groups[id].name = name; saveLayout(); }
    else input.value = app.layout.groups[id].name;
  }
});
listEl.addEventListener('keydown', ev => {
  if (ev.target.classList.contains('title') && (ev.key === 'Enter' || ev.key === ' ')){
    ev.preventDefault();
    openEditor(ev.target.closest('[data-kind]').dataset.id);
    return;
  }
  if (ev.target.dataset.act === 'rename' && (ev.key === 'Enter' || ev.key === 'Escape')){
    if (ev.key === 'Escape') ev.target.value = app.layout.groups[ev.target.closest('[data-kind]').dataset.id].name;
    ev.target.blur();
  }
});

document.getElementById('btn-new-group').addEventListener('click', () => {
  const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  app.layout.groups[id] = { name:tr('New group'), collapsed:false, children:[] };
  app.layout.order.unshift(id);
  renderList();
  const input = listEl.querySelector('[data-id="' + id + '"] .group-name');
  input.focus(); input.select();
  saveLayout();
});

const chooserEl = document.getElementById('chooser');
function openChooser(){
  chooserEl.hidden = false;
  chooserEl.querySelector('.type-opt').focus();
}
document.getElementById('btn-new').addEventListener('click', openChooser);
chooserEl.addEventListener('click', ev => {
  const opt = ev.target.closest('[data-new]');
  if (opt){ chooserEl.hidden = true; openEditor(null, opt.dataset.new); return; }
  if (ev.target === chooserEl || ev.target.id === 'ch-cancel') chooserEl.hidden = true;
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !chooserEl.hidden) chooserEl.hidden = true; });

/* ---------- drag & drop with pointer events (mouse, touch, pen) ---------- */
listEl.addEventListener('pointerdown', ev => {
  const handle = ev.target.closest('.handle');
  if (!handle || ev.button > 0) return;
  ev.preventDefault();
  const el = handle.closest('[data-kind]');
  const rect = el.getBoundingClientRect();
  const ghost = el.cloneNode(true);
  ghost.classList.add('drag-ghost');
  Object.assign(ghost.style, { width:rect.width + 'px', left:rect.left + 'px', top:rect.top + 'px' });
  document.body.appendChild(ghost);
  const ph = document.createElement('div');
  ph.className = 'placeholder';
  ph.style.height = Math.min(rect.height, 120) + 'px';
  el.after(ph);
  el.style.display = 'none';
  document.body.classList.add('dragging');
  drag = { el, ghost, ph, dy:ev.clientY - rect.top, kind:el.dataset.kind, id:el.dataset.id };
  document.addEventListener('pointermove', onDragMove);
  document.addEventListener('pointerup', onDragEnd);
  document.addEventListener('pointercancel', onDragEnd);
});

function onDragMove(ev){
  if (!drag) return;
  drag.ghost.style.top = (ev.clientY - drag.dy) + 'px';
  if (ev.clientY < 90) window.scrollBy(0, -12);
  if (ev.clientY > window.innerHeight - 50) window.scrollBy(0, 12);
  listEl.querySelectorAll('.drop-target').forEach(g => g.classList.remove('drop-target'));

  const under = document.elementFromPoint(ev.clientX, ev.clientY);
  if (!under) return;

  // a scheduler dropped on a group header goes inside that group (expanding it if collapsed)
  const head = under.closest('.group-head');
  if (drag.kind === 'sched' && head){
    const g = head.closest('.group');
    if (g.classList.contains('collapsed')){ g.classList.remove('collapsed'); app.layout.groups[g.dataset.id].collapsed = false; }
    g.classList.add('drop-target');
    const body = g.querySelector('.group-body');
    const hint = body.querySelector('.empty-hint');
    if (hint) hint.style.display = 'none';
    if (body.firstElementChild !== drag.ph) body.insertBefore(drag.ph, body.firstElementChild);
    return;
  }

  let container = under.closest('[data-container]');
  if (!container){
    if (!under.closest('main')) return;
    container = listEl;
  }
  // groups cannot be nested: hovering a group body places the dragged group before or after it
  if (drag.kind === 'group' && container !== listEl){
    const g = container.closest('.group');
    const r = g.getBoundingClientRect();
    const before = ev.clientY < r.top + r.height/2 ? g : g.nextElementSibling;
    if (drag.ph.nextElementSibling !== before) listEl.insertBefore(drag.ph, before);
    return;
  }
  if (container !== listEl){
    container.closest('.group').classList.add('drop-target');
    const hint = container.querySelector('.empty-hint');
    if (hint) hint.style.display = 'none';
  }
  const children = [...container.children].filter(c => c !== drag.ph && c !== drag.el && c.matches('.sched,.group'));
  let before = null;
  for (const c of children){
    const r = c.getBoundingClientRect();
    if (ev.clientY < r.top + r.height/2){ before = c; break; }
  }
  if (drag.ph.parentNode === container && drag.ph.nextElementSibling === before) return;
  if (before) container.insertBefore(drag.ph, before); else container.appendChild(drag.ph);
}

function onDragEnd(){
  if (!drag) return;
  document.removeEventListener('pointermove', onDragMove);
  document.removeEventListener('pointerup', onDragEnd);
  document.removeEventListener('pointercancel', onDragEnd);
  const container = drag.ph.parentNode;
  const target = container.dataset.container;
  const siblings = [...container.children].filter(c => c === drag.ph || (c !== drag.el && c.matches('.sched,.group')));
  const index = siblings.indexOf(drag.ph);

  const rootPos = app.layout.order.indexOf(drag.id);
  if (rootPos >= 0) app.layout.order.splice(rootPos, 1);
  for (const g of Object.values(app.layout.groups)){
    const p = g.children.indexOf(drag.id);
    if (p >= 0) g.children.splice(p, 1);
  }
  if (target === 'root' || !app.layout.groups[target]) app.layout.order.splice(index, 0, drag.id);
  else app.layout.groups[target].children.splice(index, 0, drag.id);

  drag.ghost.remove();
  document.body.classList.remove('dragging');
  drag = null;
  renderList();
  saveLayout();
  if (pendingReload){ pendingReload = false; }
}

/* ============================================================
   Editor
   ============================================================ */
const editorEl = document.getElementById('editor');
const edBody = document.getElementById('ed-body');

function emptyForm(){
  return {
    action:'on', mode:'clock', time:'07:00', offset:0, days:'1234567', ifCondition:true, force:false, rnd:{ on:false, value:30 },
    f:{ brightness:{on:false, mode:'pct', value:60}, color:{on:false, mode:'rgb', value:'#FFB35C', kelvin:4000},
        position:{on:false, value:50}, fan:{on:false, value:50}, temperature:{on:false, value:21, only:false, range:false, low:19, high:24}, hvac:{on:false, value:'heat'},
        humidity:{on:false, value:50}, params:{on:false, value:'{\n  "field": "value"\n}'} }
  };
}

async function openEditor(id, newType){
  const draft = id ? JSON.parse(JSON.stringify(app.schedulers[id]))
                   : { id:null, name:'', type:newType || 'daily', enabled:true, entities:[], condition:'', retry:true, entries:[], rule:null };
  draft.rule = { from:'06:00', to:'20:00', every:60, action:'pulse', duration:10, duration_min:1, duration_max:59, weekdays:'1234567', extra:{}, if_condition:true, force:false, ...(draft.rule || {}) };
  refreshNow();
  ed = { draft, isNew:!id, day:NOW.day, zoom:1, editingId:null, textTab:'preview', form:draft.type === 'recurring' ? formFromRule(draft.rule) : emptyForm(),
         manualText:null, manualErr:'', entQuery:'', entOpen:false, delArmed:false, condResult:'',
         advOpen:!!draft.condition || draft.retry === false };    // "Advanced options" starts open when it holds something set
  updateEditorTitle();
  document.getElementById('ed-err').textContent = '';
  renderEditor();
  editorEl.classList.add('open');
  editorEl.scrollTop = 0;
  document.body.style.overflow = 'hidden';
  if (!id) setTimeout(() => { const n = edBody.querySelector('#f-name'); if (n) n.focus(); }, 50);
  if (!app.entitiesLoaded){ await loadEntities(); if (ed) renderPicker(); }
}

function updateEditorTitle(){
  const type = tr({ daily:'Daily', weekly:'Weekly', recurring:'Recurring' }[ed.draft.type]);
  document.getElementById('ed-title').textContent = tr(ed.isNew ? 'New scheduler' : 'Edit scheduler') + ' · ' + type;
}

function closeEditor(){
  editorEl.classList.remove('open');
  if (calEl.hidden) document.body.style.overflow = '';
  ed = null;
  if (pendingReload){ pendingReload = false; reloadState(); }
}

function renderEditor(){
  const d = ed.draft;
  const typeHelp = tr({
    daily:'Events repeat on the weekdays you choose. Each event can have its own days.',
    weekly:'Every day of the week has its own list of events.',
    recurring:'Repeat an action at a fixed interval between two times.'
  }[d.type]);
  const typeName = tr({ daily:'Daily', weekly:'Weekly', recurring:'Recurring' }[d.type]);
  edBody.innerHTML =
    '<div class="card">' +
      '<h3><span class="step">1</span><label for="f-name">' + tr('Name') + '</label></h3>' +
      '<div class="field"><input id="f-name" class="input name-input" value="' + esc(d.name) + '" placeholder="' + esc(tr('e.g. Evening lamp')) + '" autocomplete="off" maxlength="100"></div>' +
      '<p class="type-help" style="margin-top:12px"><span class="tag">' + typeName + '</span> ' + typeHelp + '</p>' +
    '</div>' +
    '<div class="card"><h3><span class="step">2</span>' + tr('Entities') + ' <span class="sub">' + tr('What this scheduler controls') + '</span></h3><div class="picker" id="picker"></div></div>' +
    '<h3 class="section-title"><span class="step">3</span>' + tr('When should it run?') + '</h3>' +
    '<div id="ed-view" style="display:grid;gap:16px"></div>' +
    '<details class="adv" id="adv"' + (ed.advOpen ? ' open' : '') + '><summary><span class="adv-t">' + tr('Advanced options') + '</span><small>' + tr('Condition, retries, edit as text') + '</small></summary>' +
      '<div class="adv-body">' +
        '<div class="card"><h3>' + tr('Condition') + ' <span class="sub">' + tr('Optional template that must render True') + '</span></h3>' +
          '<textarea class="input" id="f-cond" rows="3" placeholder="{{ states(\'switch.my_switch\') | replace(\'unavailable\', \'false\') | bool }}" spellcheck="false">' + esc(d.condition) + '</textarea>' +
          '<div class="cond-tools"><button class="btn small" id="cond-test">' + tr('Test condition') + '</button><span id="cond-result" class="cond-result">' + ed.condResult + '</span></div>' +
          '<p class="syntax">' + tr('Leave it empty to always run. Each event can run when the condition is true (the usual case) or when it is false.') + '</p></div>' +
        '<div class="card"><label class="checkline"><input type="checkbox" id="f-retry"' + (d.retry ? ' checked' : '') + '>' + esc(tr('Retry when an entity doesn’t respond (up to {n} times, set in Settings)', { n:app.options.max_retry })) + '</label></div>' +
        '<div id="ed-text"></div>' +
      '</div></details>' +
    (ed.isNew ? '' : '<div class="card-actions"><button class="btn danger" id="ed-delete">' + ICON.trash + ' ' + tr('Delete scheduler') + '</button></div>');
  renderPicker();
  renderEditorView();
}

function renderPicker(){
  const d = ed.draft;
  const q = ed.entQuery.toLowerCase();
  const matches = app.entities.filter(e => !d.entities.includes(e.id) && (e.id.includes(q) || e.name.toLowerCase().includes(q))).slice(0, 40);
  const box = document.getElementById('picker');
  const hadFocus = document.activeElement && document.activeElement.id === 'f-ent';
  let dropdown = '';
  if (ed.entOpen){
    dropdown = '<div class="dropdown" id="ent-dd">' +
      (!app.entitiesLoaded ? '<div class="none">' + tr('Home Assistant is not reachable: the entity list is not available.') + '</div>'
       : matches.length ? matches.map(e => '<button data-add-ent="' + esc(e.id) + '">' + esc(e.name) + '<small>' + esc(e.id) + '</small></button>').join('')
       : '<div class="none">' + tr('No matching entities') + '</div>') + '</div>';
  }
  box.innerHTML =
    (d.entities.length ? '<div class="chips">' + d.entities.map(id =>
        '<span class="chip">' + esc(entityName(id)) + ' <small>' + esc(id.split('.')[0]) + '</small><button class="x" data-rm-ent="' + esc(id) + '" aria-label="' + esc(tr('Remove {name}', { name:id })) + '">' + ICON.x + '</button></span>').join('') + '</div>' : '') +
    '<input class="input" id="f-ent" placeholder="' + esc(tr('Search entities by name or ID')) + '" autocomplete="off" value="' + esc(ed.entQuery) + '">' + dropdown;
  if (hadFocus){ const i = document.getElementById('f-ent'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}

/* ---------- view-specific part: timeline, badges, input card, text ---------- */
function renderEditorView(){
  refreshNow();
  const d = ed.draft;
  if (d.type === 'recurring'){
    try { syncRuleFromForm(); } catch (err) { /* invalid script parameters: shown when saving */ }
    d.entries = generateRecurring(d.rule);
  }
  const domains = domainsOf(d.entities);
  const view = document.getElementById('ed-view');
  let html = '';

  if (d.type === 'weekly'){
    html += '<div class="card"><h3>' + tr('Week') + ' <span class="sub">' + tr('Tap a day to edit it') + '</span>' +
        '<span class="right tl-tools">' + zoomButtonsHTML() + '</span></h3>' +
      weekTimelineHTML(d.entries, domains) +
      '<p class="tl-hint">' + tr('Tap a time label to edit that event. On the selected day, tap the bar to add an event at that time.') + '</p></div>';
  }

  if (d.type === 'recurring'){
    const r = d.rule;
    const maxDur = Math.max(1, Math.min(240, r.every - 1));
    html += '<div class="card"><h3>' + tr('Repeat rule') + '</h3><div class="rule-grid">' +
      '<div class="field"><label for="r-from">' + tr('From') + '</label><input type="time" class="input" id="r-from" value="' + r.from + '"></div>' +
      '<div class="field"><label for="r-to">' + tr('To') + '</label><input type="time" class="input" id="r-to" value="' + r.to + '"></div>' +
      '<div class="field"><label for="r-every">' + tr('Every (minutes)') + '</label><input type="number" min="2" max="720" step="1" class="input" id="r-every" value="' + r.every + '"></div>' +
      '</div>' +
      '<div class="field" style="margin-top:14px"><span class="flabel">' + tr('Action') + '</span><div class="seg-ctl" id="r-mode">' +
        [['on','Turn on'],['off','Turn off'],['pulse','Turn on, then off'],['pulse_random','Turn on, then off at random']].map(([v,l]) => '<button data-v="' + v + '" aria-pressed="' + (r.action === v) + '">' + tr(l) + '</button>').join('') + '</div></div>' +
      (r.action === 'pulse' ? '<div class="feat" style="margin-top:12px"><div class="fname">' + tr('Stay on for') + '</div><div class="ctl"><input type="range" min="1" max="' + maxDur + '" value="' + Math.min(r.duration, maxDur) + '" id="r-dur"><span class="val" id="r-dur-v">' + tr('{n} min', { n:Math.min(r.duration, maxDur) }) + '</span></div></div>' : '') +
      (r.action === 'pulse_random' ? durationRangeHTML(r, maxDur) : '') +
      '<div class="field" style="margin-top:14px"><span class="flabel">' + tr('Days') + '</span>' + daysPickerHTML(r.weekdays, 'r-days') + '</div>' +
      '<div style="margin-top:14px;display:grid;gap:14px" id="rec-extras">' +
        conditionChoiceHTML(ed.form) +
        forceHTML(domains, ed.form) +
        extrasHTML(domains, r.action === 'off' ? 'off' : 'on', ed.form, r.action === 'pulse' || r.action === 'pulse_random' ? tr('Applied when it turns on.') : '') +
      '</div>' +
      (toMin(r.to) < toMin(r.from) ? '<p class="err">' + tr('“To” must be later than “From”.') + '</p>' : '') +
      (recurringMidnightError(r) ? '<p class="err">' + esc(recurringMidnightError(r)) + '</p>' : '') +
      '</div>';
  }

  if (d.type !== 'weekly'){
    html += '<div class="card"><h3>' + tr('Day view') +
        '<span class="right tl-tools">' +
          '<select class="input" id="tl-day" style="width:auto;padding:5px 8px" aria-label="' + esc(tr('Day to preview')) + '">' + WD_LONG.map((n,i) => '<option value="' + (i+1) + '"' + (ed.day === i+1 ? ' selected' : '') + '>' + n + (i+1 === NOW.day ? ' (' + tr('today') + ')' : '') + '</option>').join('') + '</select>' +
          zoomButtonsHTML() +
        '</span></h3>' +
        timelineHTML(d.entries, ed.day, domains) +
        '<p class="tl-hint">' + tr(d.type === 'recurring' ? 'Events are generated from the repeat rule.' : 'Tap the bar to add an event at that time. Tap a label to edit it.') + '</p>' +
      '</div>';
  }

  const shown = d.type === 'weekly' ? d.entries.filter(e => e.weekdays === String(ed.day)) : d.entries;
  const sorted = [...shown].sort((a,b) => minuteOf(a.time) - minuteOf(b.time));
  html += '<div class="card"><h3>' + (d.type === 'weekly' ? tr('Events on {day}', { day:WD_LONG[ed.day-1] }) : tr('Events')) + ' <span class="sub">' + trn(sorted.length, '{n} event', '{n} events') + '</span></h3>' +
    (sorted.length ? '<div class="badges">' + sorted.map(e => badgeHTML(e, domains, d.type)).join('') + '</div>'
      : d.type === 'recurring' ? '' : '<p class="badges-empty">' + tr('No events yet. Add the first one below.') + '</p>');
  if (d.type === 'recurring') html += '<p class="tl-hint">' + tr('Events are generated by the recurring rule: change the rule to change them.') + '</p>';
  if (d.type === 'weekly'){
    html += '<div class="copy-tools">' + tr('Copy {day} to', { day:WD[ed.day-1] }) + ' <button class="btn small" data-copy="12345">' + tr('Mon–Fri') + '</button><button class="btn small" data-copy="67">' + tr('Weekends') + '</button><button class="btn small" data-copy="1234567">' + tr('All days') + '</button></div>';
  }
  if (d.type !== 'recurring') html += inputCardHTML(domains);
  html += '</div>';

  let text_ = '<div class="card"><h3>' + tr('As text') + '</h3>' +
    '<div class="tabs" role="tablist"><button role="tab" data-tab="preview" aria-selected="' + (ed.textTab === 'preview') + '">' + tr('Preview') + '</button><button role="tab" data-tab="manual" aria-selected="' + (ed.textTab === 'manual') + '">' + tr('Manual edit') + '</button></div>';
  if (ed.textTab === 'preview'){
    text_ += dayLinesHTML(d.entries, domains);
  } else {
    const text = ed.manualText !== null ? ed.manualText : serializeDraft();
    text_ += '<textarea class="input" id="manual" rows="8" spellcheck="false">' + esc(text) + '</textarea>' +
      (ed.manualErr ? '<p class="err">' + esc(ed.manualErr) + '</p>' : '') +
      '<div class="card-actions" style="margin-top:10px"><button class="btn" id="manual-reset">' + tr('Reset') + '</button><button class="btn primary" id="manual-apply">' + tr('Apply text') + '</button></div>' +
      '<p class="syntax">' + (d.type === 'recurring'
        ? tr('One line: <code>every 60 from 06:00 to 20:00 pulse 10 days 135</code>. The action is <code>on</code>, <code>off</code> or <code>pulse</code> followed by the minutes to stay on, or by a range (<code>pulse 10-40</code>) to stay on for a random time.') + '<br>' +
          tr('Optional settings at the end, as for events: <code>B30</code> <code>C#FF9900</code> <code>K4700</code> <code>P50</code> <code>F25</code> <code>Mcool</code> <code>T21.5</code> <code>T19-24</code> <code>H55</code> <code>J{…}</code> (not with <code>off</code>), <code>if:false</code> run when the condition is false, <code>force</code> force the state until the next event.')
        : tr('One event per line: action, time, weekdays (1 = Mon … 7 = Sun), then optional settings.') + '<br>' +
          tr('Time: <code>07:30</code> <code>sunrise</code> <code>sunset-30</code>. Settings: <code>B30</code> brightness %, <code>BA200</code> absolute brightness, <code>C#FF9900</code> color, <code>K4700</code> color temperature, <code>P50</code> position, <code>F25</code> fan, <code>Mcool</code> climate mode (heat, cool, heat_cool, auto, dry, fan_only), <code>T21.5</code> temperature, <code>T19-24</code> temperature range, <code>TO20</code> temperature only, <code>H55</code> humidity, <code>J{…}</code> script parameters (last), <code>R30</code> random time, from 30 minutes before to 30 after (1–{max}), <code>if:false</code> run when the condition is false, <code>force</code> force the state until the next event.', { max:RANDOM_MAX })) + '</p>';
  }
  text_ += '</div>';
  view.innerHTML = html;
  document.getElementById('ed-text').innerHTML = text_;
  wireRandomSlider();

  const sc = view.querySelector('.tl-scroll');
  if (sc && ed.zoom > 1){
    const sel = ed.editingId && d.entries.find(e => e.id === ed.editingId);
    const target = sel ? minuteOf(sel.time) : (ed.day === NOW.day ? NOW.minute : 420);
    sc.scrollLeft = (target / 1440) * sc.scrollWidth - sc.clientWidth / 2;
  }
}

/* "Turn on, then off at random": a bar with two independent handles, the shortest and the longest time on */
function durationRangeHTML(r, maxDur){
  r.duration_max = Math.max(1, Math.min(maxDur, Number(r.duration_max) || maxDur));
  r.duration_min = Math.max(1, Math.min(r.duration_max, Number(r.duration_min) || 1));
  return '<div class="feat" style="margin-top:12px"><div class="fname">' + tr('Stay on for a random time') + '</div>' +
    '<div class="ctl"><div class="dual-range" id="r-drange">' +
      '<div class="dual-rail"></div><div class="dual-band" id="r-dband" style="' + dualBandStyle(r.duration_min, r.duration_max, maxDur) + '"></div>' +
      '<input type="range" min="1" max="' + maxDur + '" value="' + r.duration_min + '" id="r-dmin" aria-label="' + esc(tr('Shortest time on, minutes')) + '"' + (maxDur === 1 ? ' disabled' : '') + '>' +
      '<input type="range" min="1" max="' + maxDur + '" value="' + r.duration_max + '" id="r-dmax" aria-label="' + esc(tr('Longest time on, minutes')) + '"' + (maxDur === 1 ? ' disabled' : '') + '>' +
    '</div><span class="val" id="r-drange-v">' + durationRangeText(r) + '</span></div>' +
    '<span class="rnd-hint" id="r-drange-hint">' + durationRangeHint(r) + '</span></div>';
}
/* the centre of a native thumb moves from half a thumb to width − half a thumb (--thumb in the CSS):
   the band follows the same scale */
function dualBandStyle(a, b, max){
  const f = v => max > 1 ? (v - 1) / (max - 1) : 0;
  return 'left:calc(var(--thumb) / 2 + (100% - var(--thumb)) * ' + f(a) + ');width:calc((100% - var(--thumb)) * ' + (f(b) - f(a)) + ')';
}
function durationRangeText(r){ return r.duration_min === r.duration_max ? tr('{n} min', { n:r.duration_min }) : tr('{a}–{b} min', { a:r.duration_min, b:r.duration_max }); }
function durationRangeHint(r){
  if (r.duration_min === r.duration_max) return tr('Always {n} min: move the handles apart for a random time.', { n:r.duration_min });
  return tr('Every time it turns on, it stays on for a random time from <b>{a}</b> to <b>{b}</b> minutes, different every day.', { a:r.duration_min, b:r.duration_max });
}
function updateDurationRange(changed){
  const r = ed.draft.rule, lo = document.getElementById('r-dmin'), hi = document.getElementById('r-dmax');
  let a = +lo.value, b = +hi.value;
  // the handles can meet but not cross: the one being moved pushes the other
  if (a > b){ if (changed === 'min') b = a; else a = b; lo.value = a; hi.value = b; }
  r.duration_min = a; r.duration_max = b;
  document.getElementById('r-dband').style.cssText = dualBandStyle(a, b, +hi.max);
  document.getElementById('r-drange-v').textContent = durationRangeText(r);
  document.getElementById('r-drange-hint').innerHTML = durationRangeHint(r);
}

function zoomButtonsHTML(){
  return '<button class="icon-btn" id="zoom-out" aria-label="' + esc(tr('Zoom out')) + '"' + (ed.zoom === 1 ? ' disabled style="opacity:.35"' : '') + '>' + ICON.zoomOut + '</button>' +
         '<button class="icon-btn" id="zoom-in" aria-label="' + esc(tr('Zoom in')) + '"' + (ed.zoom === 6 ? ' disabled style="opacity:.35"' : '') + '>' + ICON.zoomIn + '</button>';
}

function daysPickerHTML(days, id){
  return '<div class="row" style="gap:6px;align-items:center"><div class="days" id="' + id + '">' +
    WD.map((n,i) => '<button data-d="' + (i+1) + '" aria-pressed="' + days.includes(String(i+1)) + '">' + n + '</button>').join('') + '</div>' +
    '<div class="days-quick"><button class="btn small ghost" data-preset="1234567" data-for="' + id + '">' + tr('All') + '</button><button class="btn small ghost" data-preset="12345" data-for="' + id + '">' + tr('Mon–Fri') + '</button><button class="btn small ghost" data-preset="67" data-for="' + id + '">' + tr('Weekend') + '</button></div></div>';
}

function badgeHTML(e, domains, type){
  const ro = type === 'recurring';
  const ex = e.action === 'on' ? extraHTML(e.extra) : '';
  return '<span class="badge ' + e.action + (ed.editingId === e.id ? ' sel' : '') + (ro ? ' ro' : '') + '" ' + (ro ? '' : 'data-sel="' + e.id + '" tabindex="0" role="button"') + ' aria-label="' + esc(tr('{action} at {time}', { action:actionWord(e.action, domains), time:timeToken(e.time) })) + '">' +
    '<span class="act">' + actionWord(e.action, domains) + '</span>' +
    '<span class="tm">' + timeHTML(e.time) + '</span>' +
    randomHTML(e) +
    (ex ? '<span class="ex">' + ex + '</span>' : '') +
    (type === 'daily' && e.weekdays !== '1234567' ? '<span class="wd">' + daysSummary(e.weekdays) + '</span>' : '') +
    (e.if_condition === false ? '<span class="if-false">' + tr('if false') + '</span>' : '') +
    (e.force ? '<span class="force" title="' + esc(tr('Forced until the next event')) + '">' + ICON.lock + '</span>' : '') +
    (ro ? '' : '<button class="x" data-del="' + e.id + '" aria-label="' + esc(tr('Delete event')) + '">' + ICON.x + '</button>') +
    '</span>';
}

/* Labels near midnight are aligned to the edge instead of centred, so they stay inside the timeline */
function edgeClass(min, zoom){
  const margin = 60 / zoom;
  return min < margin ? ' edge-l' : min > 1440 - margin ? ' edge-r' : '';
}

/* Hatched areas over a timeline: where a random event can run (events that run when the condition is false are not drawn) */
function randomBandsHTML(entries, day, cls){
  return drawnEvents(entries, day).filter(ev => hasRandom(ev.entry)).map(ev => {
    const w = randomWindow(ev.entry);
    return '<div class="' + cls + ' ' + ev.action + '" style="left:' + (w.from/14.4) + '%;width:' + ((w.to - w.from)/14.4) + '%" aria-hidden="true"></div>';
  }).join('');
}

/* Width in pixels of a timeline (zoom included), so labels and pins are spaced on what fits on the screen.
   `side` is the space taken by the weekday column of the week view. The editor may still be hidden at the
   first render: then the window width is used */
function timelinePx(side){
  const phone = window.matchMedia('(max-width:560px)').matches;
  const width = edBody.clientWidth || Math.min(window.innerWidth, 880);
  const padding = phone ? 2*8 + 2*10 : 2*16 + 2*16;      // .ed-body and .card side padding
  return Math.max(160, width - padding - 2 - side) * ed.zoom;
}
/* Hour labels: "06:00" every 1 or 2 hours when they fit, otherwise "06" every 3, 4, 6 or 12 hours */
function hourLabels(px){
  const perHour = px / 24;
  for (const step of [1, 2]) if (perHour * step >= 44) return { step, short:false };
  for (const step of [2, 3, 4, 6, 12]) if (perHour * step >= 28) return { step, short:true };
  return { step:12, short:true };
}
function hourLabelHTML(h, labels){
  if (h % labels.step) return '';
  return '<div class="tl-hlabel' + (h === 0 ? ' edge-l' : h === 24 ? ' edge-r' : '') + '" style="left:' + (h/24*100) + '%">' + String(h).padStart(2,'0') + (labels.short ? '' : ':00') + '</div>';
}
/* Lane of a pin: the first lane where its label doesn't touch the previous one (estimated width in px) */
function pinWidth(text, fontPx){ return 10 + text.length * fontPx * 0.62; }
function pinLane(laneRight, min, text, px, fontPx, strict){
  const width = pinWidth(text, fontPx), center = min / 1440 * px;
  const left = Math.max(0, Math.min(px - width, center - width / 2));
  let lane = laneRight.findIndex(right => left >= right + 4);
  if (lane < 0 && strict) return -1;       // no room: the caller groups it with a pin before
  if (lane < 0) lane = laneRight.indexOf(Math.min(...laneRight));
  laneRight[lane] = left + width;
  return lane;
}

function timelineHTML(entries, day, domains){
  const events = eventsForDay(entries, day);
  const z = ed.zoom;
  let html = '<div class="tl-scroll"><div class="tl-inner" style="width:' + (z*100) + '%">';
  const px = timelinePx(0), labels = hourLabels(px);
  for (let h = 0; h <= 24; h++){
    // the 24:00 line would sit on the border and overflow by 1px
    if (h < 24) html += '<div class="tl-hour" style="left:' + (h/24*100) + '%"></div>';
    html += hourLabelHTML(h, labels);
    if (z >= 4 && h < 24) html += '<div class="tl-hour minor" style="left:' + ((h+0.5)/24*100) + '%"></div>';
  }
  for (const k of ['sunrise','sunset']){
    html += '<div class="tl-sun ' + (k === 'sunrise' ? 'rise' : 'set') + '" style="left:' + (toMin(sunTime(k))/14.4) + '%"><span style="bottom:24px">' + ICON[k] + sunTime(k) + '</span></div>';
  }
  html += '<div class="tl-track" id="tl-track">';
  const bands = bandsForDay(entries, day);
  if (!events.length) html += '<div class="noevents">' + tr('No events on this day') + '</div>';
  for (const s of bands) html += '<div class="seg ' + s.state + '" style="left:' + (s.from/14.4) + '%;width:' + ((s.to-s.from)/14.4) + '%"></div>';
  html += '</div>' + randomBandsHTML(entries, day, 'tl-rnd');
  const laneRight = [-99, -99, -99, -99];
  for (const ev of events){
    const label = ev.entry.time.kind === 'clock' ? ev.entry.time.value : toHHMM(ev.min);
    const lane = pinLane(laneRight, ev.min, (ev.entry.time.kind !== 'clock' ? '↑' : '') + label + (hasRandom(ev.entry) ? randomText(ev.entry) : ''), px, 11.5);
    html += '<div class="tl-pin ' + ev.action + edgeClass(ev.min, z) + (ed.editingId === ev.entry.id ? ' sel' : '') + (ev.entry.if_condition === false ? ' alt' : '') + '" style="left:' + (ev.min/14.4) + '%">' +
      '<div class="stem" style="top:' + (8 + lane*22 + 16) + 'px"></div>' +
      '<button style="top:' + (8 + lane*22) + 'px" ' + (ed.draft.type === 'recurring' ? 'tabindex="-1"' : 'data-sel="' + ev.entry.id + '"') + ' title="' + esc(tr('{action} at {time}', { action:actionWord(ev.action, domains), time:timeToken(ev.entry.time) }) + (hasRandom(ev.entry) ? ' ' + tr('{r} min', { r:randomText(ev.entry) }) : '') + (ev.entry.if_condition === false ? ' ' + tr('if the condition is false') : '')) + '">' +
        (ev.entry.time.kind !== 'clock' ? (ev.entry.time.kind === 'sunrise' ? '↑' : '↓') : '') + label + (hasRandom(ev.entry) ? '<span class="pm">' + randomText(ev.entry) + '</span>' : '') + '</button></div>';
  }
  if (day === NOW.day) html += '<div class="tl-now" style="left:' + (NOW.minute/14.4) + '%" title="' + tr('Now') + '"></div>';
  return html + '</div></div>';
}

function weekTimelineHTML(entries, domains){
  const z = ed.zoom;
  const phone = window.matchMedia('(max-width:560px)').matches;
  const px = timelinePx(phone ? 24 : 52), hours = hourLabels(px);
  let labels = '', rows = '', grid = '';
  for (let day = 1; day <= 7; day++){
    const sel = day === ed.day;
    labels += '<button class="wk-lab' + (sel ? ' sel' : '') + '" data-wkday="' + day + '" aria-pressed="' + sel + '">' + WD[day-1] + '</button>';
    const events = eventsForDay(entries, day);
    let row = '<div class="wk-row' + (sel ? ' sel' : '') + '" data-wkday="' + day + '"><div class="wk-track"' + (sel ? ' id="tl-track"' : '') + '>';
    for (const s of bandsForDay(entries, day)) row += '<div class="seg ' + s.state + '" style="left:' + (s.from/14.4) + '%;width:' + ((s.to-s.from)/14.4) + '%"></div>';
    row += '</div>' + randomBandsHTML(entries, day, 'wk-rnd');
    // two lanes of labels; a label that fits in neither is counted on the last pin of the fuller lane ("06:40 +2")
    const laneRight = [-99, -99], lastPin = [null, null], pins = [];
    for (const ev of events){
      const text = (ev.entry.time.kind !== 'clock' ? '↑' : '') + toHHMM(ev.min) + (hasRandom(ev.entry) ? randomText(ev.entry) : '');
      const lane = pinLane(laneRight, ev.min, text, px, 10.5, true);
      if (lane < 0){
        const k = laneRight[0] >= laneRight[1] ? 0 : 1, pin = lastPin[k] || lastPin[1 - k];
        if (!pin.more.length) laneRight[pin.lane] += 18;   // room for the "+N"
        pin.more.push(ev);
        continue;
      }
      lastPin[lane] = { ev, lane, more:[] };
      pins.push(lastPin[lane]);
    }
    for (const { ev, lane, more } of pins){
      const all = [ev, ...more];
      const title = all.map(x => tr('{action} at {time}', { action:actionWord(x.action, domains), time:timeToken(x.entry.time) }) + (hasRandom(x.entry) ? ' ' + tr('{r} min', { r:randomText(x.entry) }) : '')).join(', ');
      row += '<button class="wk-pin ' + ev.action + edgeClass(ev.min, z) + (all.some(x => ed.editingId === x.entry.id) ? ' sel' : '') + (ev.entry.if_condition === false ? ' alt' : '') + '" data-sel="' + ev.entry.id + '" style="left:' + (ev.min/14.4) + '%;top:' + (3 + lane*15) + 'px" title="' + esc(title) + '">' +
        (ev.entry.time.kind !== 'clock' ? (ev.entry.time.kind === 'sunrise' ? '↑' : '↓') : '') + toHHMM(ev.min) + (hasRandom(ev.entry) ? randomText(ev.entry) : '') +
        (more.length ? '<span class="wk-more">+' + more.length + '</span>' : '') + '</button>';
    }
    if (day === NOW.day) row += '<div class="wk-now" style="left:' + (NOW.minute/14.4) + '%" title="' + tr('Now') + '"></div>';
    rows += row + '</div>';
  }
  for (let h = 0; h <= 24; h++){
    // the 24:00 line would sit on the border and overflow by 1px
    if (h < 24) grid += '<div class="tl-hour" style="left:' + (h/24*100) + '%"></div>';
    grid += hourLabelHTML(h, hours);
  }
  for (const k of ['sunrise','sunset']) grid += '<div class="tl-sun ' + (k === 'sunrise' ? 'rise' : 'set') + '" style="left:' + (toMin(sunTime(k))/14.4) + '%" title="' + tr(k === 'sunrise' ? 'Sunrise' : 'Sunset') + ' ' + sunTime(k) + '"></div>';
  return '<div class="wk-wrap"><div class="wk-labels">' + labels + '</div><div class="tl-scroll wk-scroll"><div class="wk-inner" style="width:' + (z*100) + '%">' + rows + grid + '</div></div></div>';
}

function inputCardHTML(domains){
  const f = ed.form, d = ed.draft;
  const editing = !!ed.editingId;
  let html = '<div class="inputcard' + (editing ? ' editing' : '') + '" id="inputcard">' +
    '<div class="head">' + tr(editing ? 'Edit event' : 'New event') + (editing ? '<button class="btn small ghost" id="ev-cancel">' + tr('Cancel editing') + '</button>' : '') + '</div>' +
    '<div class="row">' +
      '<div class="field"><span class="flabel">' + tr('Action') + '</span><div class="seg-ctl action" id="f-action">' +
        '<button data-v="on" aria-pressed="' + (f.action === 'on') + '">' + actionWord('on', domains) + '</button>' +
        '<button data-v="off" aria-pressed="' + (f.action === 'off') + '">' + actionWord('off', domains) + '</button></div></div>' +
      '<div class="field"><span class="flabel">' + tr('When') + '</span><div class="seg-ctl" id="f-mode">' +
        '<button data-v="clock" aria-pressed="' + (f.mode === 'clock') + '">' + ICON.clock + tr('Time') + '</button>' +
        '<button data-v="sunrise" aria-pressed="' + (f.mode === 'sunrise') + '">' + ICON.sunrise + tr('Sunrise') + '</button>' +
        '<button data-v="sunset" aria-pressed="' + (f.mode === 'sunset') + '">' + ICON.sunset + tr('Sunset') + '</button></div></div>' +
    '</div>';
  if (f.mode === 'clock'){
    html += '<div class="field"><label for="f-time">' + tr('Time') + '</label><input type="time" class="input" id="f-time" value="' + f.time + '"></div>';
  } else {
    html += '<div class="field"><label for="f-off">' + tr('Offset from {event} ({time} today)', { event:tr(f.mode === 'sunrise' ? 'Sunrise' : 'Sunset'), time:sunTime(f.mode) }) + '</label>' +
      '<div class="offset-ctl"><div class="offset-slider' + (f.offset === 0 ? ' at-zero' : '') + '"><input type="range" id="f-off" min="-180" max="180" step="5" value="' + f.offset + '"><span class="zero-tick" aria-hidden="true"></span></div><span class="offset-val" id="f-off-v">' + offsetText(f.offset, f.mode) + '</span></div></div>';
  }
  html += randomFieldHTML(f);
  if (d.type === 'daily') html += '<div class="field"><span class="flabel">' + tr('Days') + '</span>' + daysPickerHTML(f.days, 'f-days') + '</div>';
  html += conditionChoiceHTML(f) + forceHTML(domains, f) + extrasHTML(domains, f.action, f, '');
  html += '<div class="card-actions"><button class="btn ghost test-btn" id="ev-test" title="' + esc(tr('Run this action now on the selected entities (the condition is ignored)')) + '">▶ ' + tr('Test now') + '</button>' +
    '<span class="err" id="ev-err"></span>' +
    '<button class="btn primary" id="ev-add">' + tr(editing ? 'Update event' : 'Add event') + '</button></div></div>';
  return html;
}

/* Random time: a switch and a symmetric bar. The tick in the middle is the time of the event, the band
   grows the same way on both sides and the two handles move together. Greyed out when the switch is off */
function randomFieldHTML(f){
  const v = f.rnd.value, g = randomGeometry(v);
  return '<div class="field rnd-field' + (f.rnd.on ? '' : ' off') + '" id="f-rnd-field">' +
      '<div class="rnd-head"><label class="switch"><input type="checkbox" id="f-rnd-on"' + (f.rnd.on ? ' checked' : '') + ' aria-label="' + esc(tr('Use a random time')) + '"><span class="knob"></span></label>' +
        '<span class="flabel">' + tr('Random time') + '</span><small class="muted">' + tr('a different minute every day, before or after the time') + '</small></div>' +
      '<div class="offset-ctl"><div class="rnd-slider" id="f-rnd">' +
        '<div class="rnd-rail"></div><div class="rnd-band" style="left:' + g.left + '%;width:' + g.width + '%"></div>' +
        '<div class="rnd-knob" style="left:' + g.left + '%"></div><div class="rnd-knob" style="left:' + (g.left + g.width) + '%"></div>' +
        '<span class="zero-tick" aria-hidden="true"></span>' +
        '<input type="range" id="f-rnd-in" min="5" max="' + RANDOM_MAX + '" step="5" value="' + v + '" aria-label="' + esc(tr('Random time, minutes before and after')) + '"' + (f.rnd.on ? '' : ' disabled') + '></div>' +
      '<span class="offset-val" id="f-rnd-v">' + tr('±{n} min', { n:v }) + '</span></div>' +
      '<div class="rnd-hint" id="f-rnd-hint"></div>' +
    '</div>';
}
function randomGeometry(v){
  const half = Math.min(1, v / RANDOM_MAX) * 50;
  return { left:50 - half, width:2 * half };
}
function setRandomValue(v){
  v = Math.max(5, Math.min(RANDOM_MAX, Math.round(v / 5) * 5));
  const slider = document.getElementById('f-rnd');
  if (!slider || !ed) return;
  ed.form.rnd.value = v;
  const g = randomGeometry(v), knobs = slider.querySelectorAll('.rnd-knob');
  slider.querySelector('.rnd-band').style.cssText = 'left:' + g.left + '%;width:' + g.width + '%';
  knobs[0].style.left = g.left + '%';
  knobs[1].style.left = (g.left + g.width) + '%';
  document.getElementById('f-rnd-in').value = v;
  document.getElementById('f-rnd-v').textContent = tr('±{n} min', { n:v });
  updateRandomHint();
}
/* The line under the bar: the window of the event, or why it can't be used */
function updateRandomHint(){
  const el = document.getElementById('f-rnd-hint');
  if (!el || !ed) return;
  const f = ed.form, d = ed.draft;
  const time = f.mode === 'clock' ? parseTimeToken(f.time) : { kind:f.mode, offset:f.offset };
  if (!time){ el.className = 'rnd-hint'; el.textContent = ''; return; }
  const random = f.rnd.on ? f.rnd.value : 0;
  const entry = { id:ed.editingId || '__new', action:f.action, time, weekdays:d.type === 'weekly' ? String(ed.day) : f.days, random };
  if (!random){ el.className = 'rnd-hint'; el.textContent = tr('Off: the event runs at {time}.', { time:toHHMM(minuteOf(time)) }); return; }
  const overlap = randomOverlap(d.entries.filter(e => e.id !== ed.editingId).concat(entry), domainsOf(d.entities), entry.id);
  if (overlap){ el.className = 'rnd-err'; el.textContent = overlap; return; }
  const w = randomWindow(entry);
  el.className = 'rnd-hint';
  el.innerHTML = tr('Every day at a random minute between <b>{a}</b> and <b>{b}</b>', { a:toHHMM(w.from), b:toHHMM(w.to) });
}
function wireRandomSlider(){
  const slider = document.getElementById('f-rnd');
  if (!slider) return;
  const fromPointer = x => {
    const r = slider.getBoundingClientRect();
    return Math.abs(x - (r.left + r.width / 2)) / (r.width / 2) * RANDOM_MAX;
  };
  slider.addEventListener('pointerdown', ev => {
    if (!ed.form.rnd.on) return;
    ev.preventDefault();
    slider.setPointerCapture(ev.pointerId);
    document.getElementById('f-rnd-in').focus();
    setRandomValue(fromPointer(ev.clientX));
  });
  slider.addEventListener('pointermove', ev => { if (slider.hasPointerCapture(ev.pointerId)) setRandomValue(fromPointer(ev.clientX)); });
  updateRandomHint();
}

/* Shared by the input card and the recurring rule */
function canForce(domains){ return domains.some(dm => FORCE_DOMAINS.includes(dm)); }
function forceHTML(domains, f){
  if (!canForce(domains)) return '';
  return '<label class="checkline"><input type="checkbox" id="f-force"' + (f.force ? ' checked' : '') + '>' + ICON.lock +
    tr('Force this state until the next event') + ' <small class="muted">' + tr('checked every minute') + '</small></label>';
}
function conditionChoiceHTML(f){
  if (!ed.draft.condition.trim()) return '';
  return '<div class="field"><span class="flabel">' + tr('Run when the condition is') + '</span><div class="seg-ctl" id="f-when">' +
    '<button data-v="true" aria-pressed="' + f.ifCondition + '">' + tr('True') + '</button><button data-v="false" aria-pressed="' + !f.ifCondition + '">' + tr('False') + '</button></div></div>';
}
function extrasHTML(domains, action, f, note){
  const feats = [...new Set(domains.flatMap(dm => FEATURES_BY_DOMAIN[dm] || []))];
  if (!feats.length) return '';
  let html = '<div class="extras"><span class="flabel">' + tr('Extra settings') + '</span>';
  if (action === 'off') html += '<span class="note">' + tr('Extra settings apply to {action} events only.', { action:actionWord('on', domains) }) + '</span>';
  else {
    if (note) html += '<span class="note">' + esc(note) + '</span>';
    for (const k of feats) html += featureHTML(k, f.f[k], f);
  }
  return html + '</div>';
}

function offsetText(off, mode){
  const at = toHHMM(toMin(sunTime(mode)) + off);
  if (!off) return tr('at {time}', { time:at });
  return (off > 0 ? '+' : '−') + tr('{n} min', { n:Math.abs(off) }) + ' (' + at + ')';
}

/* Kinds of target temperature the selected climates accept (supported_features from Home Assistant):
   a single value, a range (target_temp_low/high, e.g. heat_cool) or both. Unknown entities allow both */
function tempSupportFor(entityIds){
  const infos = entityIds.filter(id => id.startsWith('climate.')).map(id => app.entities.find(e => e.id === id))
    .filter(e => e && e.temp_single !== undefined);
  if (!infos.length) return { single:true, range:true };
  return { single:infos.some(e => e.temp_single), range:infos.some(e => e.temp_range) };
}
const RANGE_MODES = ['heat_cool', 'auto'];    // modes that usually take a range

/* Modes supported by every selected climate (from its hvac_modes attribute). When Home Assistant
   gives no list, or the climates have no mode in common, every standard mode is offered */
function hvacModesFor(entityIds){
  const lists = entityIds.filter(id => id.startsWith('climate.'))
    .map(id => (app.entities.find(e => e.id === id) || {}).hvac_modes).filter(Array.isArray);
  const common = HVAC_MODES.filter(m => lists.every(l => l.includes(m)));
  return lists.length && common.length ? common : HVAC_MODES.slice();
}

function featureHTML(k, s, f){
  const sw = '<label class="switch"><input type="checkbox" data-feat-on="' + k + '"' + (s.on ? ' checked' : '') + ' aria-label="' + esc(tr('Use this setting')) + '"><span class="knob"></span></label>';
  const wrap = (name, hint, ctl) => '<div class="feat' + (s.on ? '' : ' off') + '"><div class="fname">' + sw + name + (hint ? ' <small>' + hint + '</small>' : '') + '</div><div></div><div class="ctl">' + ctl + '</div></div>';
  if (k === 'brightness'){
    const max = s.mode === 'abs' ? 255 : 100;
    return wrap(tr('Brightness'), '', '<div class="seg-ctl" data-bri-mode><button data-v="pct" aria-pressed="' + (s.mode === 'pct') + '">' + tr('Percent') + '</button><button data-v="abs" aria-pressed="' + (s.mode === 'abs') + '">0–255</button></div>' +
      '<input type="range" min="1" max="' + max + '" value="' + Math.min(s.value, max) + '" data-feat="brightness"><span class="val" data-val="brightness">' + Math.min(s.value, max) + (s.mode === 'pct' ? '%' : '') + '</span>');
  }
  if (k === 'color'){
    return wrap(tr('Color'), '', '<div class="seg-ctl" data-color-mode><button data-v="rgb" aria-pressed="' + (s.mode === 'rgb') + '">' + tr('Color') + '</button><button data-v="kelvin" aria-pressed="' + (s.mode === 'kelvin') + '">' + tr('White temperature') + '</button></div>' +
      (s.mode === 'rgb'
        ? '<input type="color" value="' + s.value.toLowerCase() + '" data-feat="color"><span class="val" data-val="color" style="text-align:left">' + s.value.toUpperCase() + '</span>'
        : '<input type="range" class="kelvin-range" min="2000" max="6500" step="100" value="' + s.kelvin + '" data-feat="kelvin"><span class="val" data-val="kelvin">' + s.kelvin + 'K</span>'));
  }
  if (k === 'position') return wrap(tr('Position'), tr('covers and valves'), '<input type="range" min="0" max="100" value="' + s.value + '" data-feat="position"><span class="val" data-val="position">' + s.value + '%</span>');
  if (k === 'fan') return wrap(tr('Fan speed'), '', '<input type="range" min="1" max="100" value="' + s.value + '" data-feat="fan"><span class="val" data-val="fan">' + s.value + '%</span>');
  if (k === 'humidity') return wrap(tr('Humidity'), '', '<input type="range" min="10" max="90" value="' + s.value + '" data-feat="humidity"><span class="val" data-val="humidity">' + s.value + '%</span>');
  if (k === 'temperature'){
    const sup = tempSupportFor(ed.draft.entities);
    if (!sup.single && sup.range) s.range = true;
    if (sup.single && !sup.range) s.range = false;
    const stepper = (which, label) => '<div class="stepper"' + (label ? ' title="' + esc(tr(label)) + '"' : '') + '><button data-temp="-0.5" data-which="' + which + '" aria-label="' + esc(tr('Lower') + (label ? ' ' + tr(label) : '')) + '">−</button>' +
      '<output data-val="temp-' + which + '">' + Number(s[which]).toFixed(1) + '°</output><button data-temp="0.5" data-which="' + which + '" aria-label="' + esc(tr('Raise') + (label ? ' ' + tr(label) : '')) + '">+</button></div>';
    return wrap(tr('Temperature'), '',
      (sup.single && sup.range ? '<div class="seg-ctl" data-temp-kind><button data-v="single" aria-pressed="' + !s.range + '">' + tr('Single') + '</button><button data-v="range" aria-pressed="' + s.range + '">' + tr('Range') + '</button></div>' : '') +
      (s.range ? stepper('low', 'low') + '<span class="val" style="min-width:0">' + tr('to') + '</span>' + stepper('high', 'high') : stepper('value', '')) +
      (f.f.hvac.on ? '' : '<label class="checkline"><input type="checkbox" data-temp-only' + (s.only ? ' checked' : '') + '>' + tr('Only set the temperature, don’t turn on') + '</label>'));
  }
  if (k === 'hvac'){
    const modes = hvacModesFor(ed.draft.entities);
    if (!s.on && !modes.includes(s.value)) s.value = modes[0];
    if (!modes.includes(s.value)) modes.push(s.value);     // a saved mode the entity no longer lists is kept
    return wrap(tr('Mode'), tr('turns the climate on in this mode'), '<select class="input" data-feat="hvac">' +
      modes.map(m => '<option value="' + esc(m) + '"' + (m === s.value ? ' selected' : '') + '>' + esc(hvacLabel(m)) + '</option>').join('') + '</select>');
  }
  if (k === 'params') return wrap(tr('Script parameters'), 'JSON', '<textarea class="input" rows="4" data-feat="params" spellcheck="false" style="flex:1;min-width:200px">' + esc(s.value) + '</textarea>');
  return '';
}

function serializeDraft(){
  const d = ed.draft;
  if (d.type === 'recurring'){
    const r = d.rule;
    const act = r.action === 'pulse' ? 'pulse ' + r.duration : r.action === 'pulse_random' ? 'pulse ' + r.duration_min + '-' + r.duration_max : r.action;
    return ['every ' + r.every + ' from ' + r.from + ' to ' + r.to + ' ' + act + ' days ' + r.weekdays,
            ...settingsToText(r.action === 'off' ? 'off' : 'on', r.extra, r.if_condition, r.force)].join(' ');
  }
  return [...d.entries].sort((a,b) => a.weekdays.localeCompare(b.weekdays) || minuteOf(a.time) - minuteOf(b.time)).map(entryToLine).join('\n');
}

function formFromEntry(e){
  const f = emptyForm();
  f.action = e.action; f.days = e.weekdays; f.ifCondition = e.if_condition !== false; f.force = e.force === true;
  if (e.random) f.rnd = { on:true, value:e.random };
  if (e.time.kind === 'clock'){ f.mode = 'clock'; f.time = e.time.value; } else { f.mode = e.time.kind; f.offset = e.time.offset || 0; }
  const x = e.extra || {};
  if (x.brightness !== undefined) f.f.brightness = { on:true, mode:'pct', value:x.brightness };
  if (x.brightness_abs !== undefined) f.f.brightness = { on:true, mode:'abs', value:x.brightness_abs };
  if (x.color) f.f.color = { on:true, mode:'rgb', value:x.color, kelvin:4000 };
  if (x.kelvin !== undefined) f.f.color = { on:true, mode:'kelvin', value:'#FFB35C', kelvin:x.kelvin };
  if (x.position !== undefined) f.f.position = { on:true, value:x.position };
  if (x.fan !== undefined) f.f.fan = { on:true, value:x.fan };
  if (x.temperature !== undefined) f.f.temperature = { on:true, value:x.temperature, only:!!x.temperature_only, range:false, low:19, high:24 };
  if (x.temperature_low !== undefined) f.f.temperature = { on:true, value:21, only:!!x.temperature_only, range:true, low:x.temperature_low, high:x.temperature_high };
  if (x.hvac_mode) f.f.hvac = { on:true, value:x.hvac_mode };
  if (x.humidity !== undefined) f.f.humidity = { on:true, value:x.humidity };
  if (x.params) f.f.params = { on:true, value:JSON.stringify(x.params, null, 2) };
  return f;
}

/* Recurring schedulers use the same form for their extra settings and condition choice */
function formFromRule(rule){
  return formFromEntry({ action:'on', time:{ kind:'clock', value:'07:00' }, weekdays:rule.weekdays, extra:rule.extra || {}, if_condition:rule.if_condition, force:rule.force });
}
function syncRuleFromForm(){
  const r = ed.draft.rule;
  r.if_condition = ed.draft.condition.trim() ? ed.form.ifCondition : true;
  r.force = !!ed.form.force && canForce(domainsOf(ed.draft.entities));
  r.extra = r.action === 'off' ? {} : extraFromForm(ed.form);
}

function entryFromForm(){
  const f = ed.form, d = ed.draft;
  const time = f.mode === 'clock' ? parseTimeToken(f.time) : { kind:f.mode, offset:f.offset };
  if (!time) throw tr('Enter a valid time.');
  const weekdays = d.type === 'weekly' ? String(ed.day) : f.days;
  if (!weekdays) throw tr('Choose at least one day.');
  const extra = f.action === 'on' ? extraFromForm(f) : {};
  const entry = { id:ed.editingId || uid(), action:f.action, time, weekdays, extra, if_condition:d.condition.trim() ? f.ifCondition : true,
                  force:!!f.force && canForce(domainsOf(d.entities)), random:f.rnd.on ? f.rnd.value : 0 };
  if (entry.random){
    const overlap = randomOverlap(d.entries.filter(e => e.id !== ed.editingId).concat(entry), domainsOf(d.entities), entry.id);
    if (overlap) throw overlap;
  }
  return entry;
}

function extraFromForm(f){
  const extra = {};
  const feats = new Set(domainsOf(ed.draft.entities).flatMap(dm => FEATURES_BY_DOMAIN[dm] || []));
  const s = f.f;
  if (feats.has('brightness') && s.brightness.on){
    if (s.brightness.mode === 'abs') extra.brightness_abs = Math.min(255, s.brightness.value);
    else extra.brightness = Math.min(100, s.brightness.value);
  }
  if (feats.has('color') && s.color.on){
    if (s.color.mode === 'kelvin') extra.kelvin = s.color.kelvin; else extra.color = s.color.value.toUpperCase();
  }
  if (feats.has('position') && s.position.on) extra.position = s.position.value;
  if (feats.has('fan') && s.fan.on) extra.fan = s.fan.value;
  const hvacOn = feats.has('hvac') && s.hvac.on;
  if (hvacOn) extra.hvac_mode = s.hvac.value;
  if (feats.has('temperature') && s.temperature.on){
    if (s.temperature.range){ extra.temperature_low = s.temperature.low; extra.temperature_high = s.temperature.high; }
    else extra.temperature = s.temperature.value;
    if (s.temperature.only && !hvacOn) extra.temperature_only = true;
  }
  if (feats.has('humidity') && s.humidity.on) extra.humidity = s.humidity.value;
  if (feats.has('params') && s.params.on){
    let parsed;
    try { parsed = JSON.parse(s.params.value); } catch (err) { throw tr('Script parameters are not valid JSON.'); }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw tr('Script parameters must be a JSON object.');
    extra.params = parsed;
  }
  return extra;
}

/* ---------- editor events ---------- */
editorEl.addEventListener('input', ev => {
  if (!ed) return;
  const t = ev.target;
  if (t.id === 'f-name') ed.draft.name = t.value;
  if (t.id === 'f-cond') ed.draft.condition = t.value;
  if (t.id === 'f-ent'){ ed.entQuery = t.value; ed.entOpen = true; renderPicker(); }
  if (t.id === 'manual') ed.manualText = t.value;
  if (t.id === 'f-time') ed.form.time = t.value;
  if (t.id === 'f-off'){
    // magnetic zero: values within ±10 minutes snap to 0
    let v = +t.value;
    if (v !== 0 && Math.abs(v) <= 10){ v = 0; t.value = 0; }
    if (v === 0 && ed.form.offset !== 0 && navigator.vibrate) navigator.vibrate(8);
    ed.form.offset = v;
    t.parentElement.classList.toggle('at-zero', v === 0);
    document.getElementById('f-off-v').textContent = offsetText(v, ed.form.mode);
  }
  if (t.id === 'f-rnd-in') setRandomValue(+t.value);
  if (t.id === 'f-time' || t.id === 'f-off') updateRandomHint();
  if (t.id === 'r-dur'){ ed.draft.rule.duration = +t.value; document.getElementById('r-dur-v').textContent = tr('{n} min', { n:t.value }); }
  if (t.id === 'r-dmin' || t.id === 'r-dmax') updateDurationRange(t.id === 'r-dmin' ? 'min' : 'max');
  if (t.dataset.feat){
    const k = t.dataset.feat, s = ed.form.f;
    const out = edBody.querySelector('[data-val="' + k + '"]');
    if (k === 'kelvin'){ s.color.kelvin = +t.value; if (out) out.textContent = t.value + 'K'; }
    else if (k === 'color'){ s.color.value = t.value.toUpperCase(); if (out) out.textContent = t.value.toUpperCase(); }
    else if (k === 'params'){ s.params.value = t.value; }
    else if (k === 'hvac'){
      s.hvac.value = t.value;
      // heat_cool and auto usually take a range, the other modes a single temperature
      const sup = tempSupportFor(ed.draft.entities), wantRange = RANGE_MODES.includes(t.value);
      if (wantRange !== s.temperature.range && (wantRange ? sup.range : sup.single)){ s.temperature.range = wantRange; renderEditorView(); }
    }
    else { s[k].value = +t.value; if (out) out.textContent = t.value + (k === 'brightness' && s.brightness.mode === 'abs' ? '' : '%'); }
  }
});

editorEl.addEventListener('change', ev => {
  if (!ed) return;
  const t = ev.target;
  if (t.id === 'f-retry') ed.draft.retry = t.checked;
  if (t.id === 'f-cond') renderEditorView();
  if (t.id === 'r-from' || t.id === 'r-to'){
    if (t.value) ed.draft.rule[t.id === 'r-from' ? 'from' : 'to'] = t.value;
    // Chrome fires "change" at every digit: drawing the card again now would destroy the field
    // while it is being typed in, so it is drawn when the field is left (see flushRuleView)
    if (ed.ruleEditing === t.id) ed.ruleDirty = true; else renderEditorView();
  }
  if (t.id === 'r-every'){
    ed.draft.rule.every = Math.max(2, Math.min(720, +t.value || 60));
    if (ed.draft.rule.duration >= ed.draft.rule.every) ed.draft.rule.duration = ed.draft.rule.every - 1;
    if (ed.draft.rule.duration_max >= ed.draft.rule.every) ed.draft.rule.duration_max = ed.draft.rule.every - 1;
    if (ed.draft.rule.duration_min > ed.draft.rule.duration_max) ed.draft.rule.duration_min = ed.draft.rule.duration_max;
    renderEditorView();
  }
  if (t.id === 'r-dur' || t.id === 'r-dmin' || t.id === 'r-dmax') renderEditorView();
  if (t.id === 'tl-day'){ ed.day = +t.value; renderEditorView(); }
  if (t.dataset.featOn){ ed.form.f[t.dataset.featOn].on = t.checked; t.closest('.feat').classList.toggle('off', !t.checked); }
  // the mode hides "only set the temperature": draw the extra settings again
  if (t.dataset.featOn === 'hvac' && ed.draft.type !== 'recurring') renderEditorView();
  if (t.hasAttribute('data-temp-only')) ed.form.f.temperature.only = t.checked;
  if (t.id === 'f-force') ed.form.force = t.checked;
  if (t.id === 'f-rnd-on'){
    ed.form.rnd.on = t.checked;
    document.getElementById('f-rnd-field').classList.toggle('off', !t.checked);
    document.getElementById('f-rnd-in').disabled = !t.checked;
    updateRandomHint();
  }
  // recurring: the extra settings change every generated event, so the preview is drawn again
  if (ed.draft.type === 'recurring' && t.closest('#rec-extras')) renderEditorView();
});

editorEl.addEventListener('focusin', ev => {
  if (ed && ev.target.id === 'f-ent' && !ed.entOpen){ ed.entOpen = true; renderPicker(); }
  // a recurring time field is being edited (document.activeElement is not reliable here: Chrome
  // clears it for a moment when it moves from the hours to the minutes)
  if (ed && (ev.target.id === 'r-from' || ev.target.id === 'r-to')) ed.ruleEditing = ev.target.id;
});
/* The recurring card is drawn again when its time field is left. If it is left with a click, that
   waits until the click is over: drawing it on pointerdown would remove the button being pressed */
let pointerIsDown = false;
function flushRuleView(){
  if (!ed || !ed.ruleDirty || ed.ruleEditing) return;
  ed.ruleDirty = false;
  // keep the focus where it went (e.g. Tab from "From" to "To"): the field is drawn again too
  const id = document.activeElement && document.activeElement.id;
  renderEditorView();
  const again = id && document.getElementById(id);
  if (again && again !== document.activeElement) again.focus();
}
editorEl.addEventListener('focusout', ev => {
  // after the focus has moved, so the field that receives it is known
  if (ed && ev.target.id === ed.ruleEditing){ ed.ruleEditing = null; if (!pointerIsDown) setTimeout(flushRuleView); }
});
document.addEventListener('pointerup', () => { pointerIsDown = false; setTimeout(flushRuleView); }, true);
document.addEventListener('pointercancel', () => { pointerIsDown = false; setTimeout(flushRuleView); }, true);
document.addEventListener('pointerdown', ev => {
  pointerIsDown = true;
  if (ed && ed.entOpen && !ev.target.closest('#picker')){
    // without this renderPicker gives the focus back to the search field and focusin opens the list again
    const search = document.getElementById('f-ent');
    if (search && document.activeElement === search) search.blur();
    ed.entOpen = false; renderPicker();
  }
});
editorEl.addEventListener('keydown', ev => {
  if (ev.target.id === 'f-ent' && ev.key === 'Enter'){
    const first = edBody.querySelector('[data-add-ent]');
    if (first) first.click();
  }
  if (ev.key === 'Enter' && ev.target.matches('.badge[data-sel]')) ev.target.click();
});

editorEl.addEventListener('click', async ev => {
  if (!ed) return;
  const t = ev.target;
  const btn = t.closest('button');
  const d = ed.draft;

  // entity picker
  const add = t.closest('[data-add-ent]');
  if (add){ d.entities.push(add.dataset.addEnt); ed.entQuery = ''; ed.entOpen = true; renderPicker(); document.getElementById('f-ent').focus(); renderEditorView(); return; }
  const rm = t.closest('[data-rm-ent]');
  if (rm){ d.entities = d.entities.filter(id => id !== rm.dataset.rmEnt); renderPicker(); renderEditorView(); return; }

  // condition test
  if (btn && btn.id === 'cond-test'){
    const out = document.getElementById('cond-result');
    if (!d.condition.trim()){ out.textContent = tr('The condition is empty: events always run.'); return; }
    out.textContent = tr('Testing…');
    try {
      const r = await api('POST', 'api/template', { template:d.condition });
      if (r.error) ed.condResult = '<span class="err">' + tr('Error: {msg}', { msg:esc(r.error) }) + '</span>';
      else {
        const v = String(r.result).trim().toLowerCase();
        ed.condResult = v === 'true' ? '<b class="ok">' + tr('True') + '</b>: ' + tr('events marked “true” would run now.')
                      : v === 'false' ? '<b>' + tr('False') + '</b>: ' + tr('events marked “false” would run now.')
                      : '<span class="err">' + tr('It renders “{value}”, which is treated as false. Make it return True or False.', { value:esc(r.result) }) + '</span>';
      }
    } catch (err) { ed.condResult = '<span class="err">' + esc(err.message) + '</span>'; }
    if (ed) document.getElementById('cond-result').innerHTML = ed.condResult;
    return;
  }

  // weekly copy
  if (btn && btn.dataset.copy){
    const src = d.entries.filter(e => e.weekdays === String(ed.day));
    const targets = [...btn.dataset.copy].filter(x => x !== String(ed.day));
    d.entries = d.entries.filter(e => !targets.includes(e.weekdays));
    for (const day of targets) for (const e of src) d.entries.push({ ...JSON.parse(JSON.stringify(e)), id:uid(), weekdays:day });
    renderEditorView(); toast(tr('{day} copied to {target}', { day:WD[ed.day-1], target:daysSummary(targets.join('')) }));
    return;
  }

  // recurring rule
  if (btn && btn.parentElement.id === 'r-mode'){ d.rule.action = btn.dataset.v; renderEditorView(); return; }

  // day pickers (input card and recurring rule)
  if (btn && btn.dataset.d){
    const forId = btn.parentElement.id;
    const cur = forId === 'r-days' ? d.rule.weekdays : ed.form.days;
    const dd = btn.dataset.d;
    const next = (cur.includes(dd) ? cur.replace(dd, '') : cur + dd).split('').sort().join('');
    if (forId === 'r-days'){ d.rule.weekdays = next; renderEditorView(); }
    else { ed.form.days = next; btn.setAttribute('aria-pressed', next.includes(dd)); updateRandomHint(); }
    return;
  }
  if (btn && btn.dataset.preset){
    if (btn.dataset.for === 'r-days'){ d.rule.weekdays = btn.dataset.preset; renderEditorView(); }
    else { ed.form.days = btn.dataset.preset; edBody.querySelectorAll('#f-days button').forEach(b => b.setAttribute('aria-pressed', btn.dataset.preset.includes(b.dataset.d))); updateRandomHint(); }
    return;
  }

  // zoom
  if (btn && btn.id === 'zoom-in'){ ed.zoom = { 1:2, 2:4, 4:6, 6:6 }[ed.zoom]; renderEditorView(); return; }
  if (btn && btn.id === 'zoom-out'){ ed.zoom = { 6:4, 4:2, 2:1, 1:1 }[ed.zoom]; renderEditorView(); return; }

  // delete a badge
  const del = t.closest('[data-del]');
  if (del){
    d.entries = d.entries.filter(e => e.id !== del.dataset.del);
    if (ed.editingId === del.dataset.del){ ed.editingId = null; ed.form = emptyForm(); }
    ed.manualText = null; renderEditorView(); return;
  }
  // select a badge or a timeline label for editing
  const sel = t.closest('[data-sel]');
  if (sel){
    const e = d.entries.find(x => x.id === sel.dataset.sel);
    if (!e) return;
    if (d.type === 'weekly') ed.day = +e.weekdays;
    ed.editingId = e.id; ed.form = formFromEntry(e);
    renderEditorView();
    document.getElementById('inputcard').scrollIntoView({ behavior:'smooth', block:'nearest' });
    return;
  }
  // tap on the timeline bar: prefill a new event at that time
  const track = t.closest('#tl-track');
  if (track && d.type !== 'recurring'){
    const r = track.getBoundingClientRect();
    const min = Math.round(((ev.clientX - r.left) / r.width) * 1440 / 5) * 5;
    const keepDays = ed.form.days;
    ed.editingId = null;
    ed.form = emptyForm();
    ed.form.days = keepDays;
    ed.form.mode = 'clock'; ed.form.time = toHHMM(Math.min(1435, min));
    const band = bandsForDay(d.entries, ed.day).find(s => min >= s.from && min < s.to);
    ed.form.action = band && band.state === 'on' ? 'off' : 'on';    // suggest the opposite of the current state
    renderEditorView();
    const card = document.getElementById('inputcard');
    card.scrollIntoView({ behavior:'smooth', block:'nearest' });
    card.classList.add('flash');
    return;
  }
  // weekly: tap a day row or label to select that day
  const wk = t.closest('[data-wkday]');
  if (wk && +wk.dataset.wkday !== ed.day){ ed.day = +wk.dataset.wkday; ed.editingId = null; ed.form = emptyForm(); renderEditorView(); return; }

  // input card controls
  if (btn && btn.parentElement.id === 'f-action'){ ed.form.action = btn.dataset.v; renderEditorView(); return; }
  if (btn && btn.parentElement.id === 'f-mode'){ ed.form.mode = btn.dataset.v; renderEditorView(); return; }
  if (btn && btn.parentElement.id === 'f-when'){ ed.form.ifCondition = btn.dataset.v === 'true'; renderEditorView(); return; }
  if (btn && btn.parentElement.hasAttribute('data-bri-mode')){
    const s = ed.form.f.brightness;
    if (s.mode !== btn.dataset.v){ s.value = btn.dataset.v === 'abs' ? Math.round(s.value * 2.55) : Math.max(1, Math.round(s.value / 2.55)); s.mode = btn.dataset.v; }
    renderEditorView(); return;
  }
  if (btn && btn.parentElement.hasAttribute('data-color-mode')){ ed.form.f.color.mode = btn.dataset.v; renderEditorView(); return; }
  if (btn && btn.parentElement.hasAttribute('data-temp-kind')){ ed.form.f.temperature.range = btn.dataset.v === 'range'; renderEditorView(); return; }
  if (btn && btn.dataset.temp){
    const s = ed.form.f.temperature, which = btn.dataset.which || 'value';
    s[which] = Math.max(5, Math.min(40, s[which] + Number(btn.dataset.temp)));
    // the range stays valid: the other end moves when the two would meet
    if (which === 'low' && s.low >= s.high){ s.high = Math.min(40, s.low + 0.5); s.low = s.high - 0.5; }
    if (which === 'high' && s.high <= s.low){ s.low = Math.max(5, s.high - 0.5); s.high = s.low + 0.5; }
    for (const w of ['value', 'low', 'high']){ const o = edBody.querySelector('[data-val="temp-' + w + '"]'); if (o) o.textContent = Number(s[w]).toFixed(1) + '°'; }
    if (d.type === 'recurring') renderEditorView();
    return;
  }
  if (btn && btn.id === 'ev-cancel'){ ed.editingId = null; ed.form = emptyForm(); renderEditorView(); return; }
  if (btn && btn.id === 'ev-test'){
    const errEl = document.getElementById('ev-err');
    errEl.textContent = '';
    try {
      if (!d.entities.length) throw tr('Add at least one entity first.');
      const e = entryFromForm();
      btn.disabled = true;
      api('POST', 'api/test', { entities:d.entities, action:e.action, extra:e.extra })
        .then(r => toast(trn(r.count, 'Tested on {n} entity', 'Tested on {n} entities')))
        .catch(err => toast(err.message))
        .finally(() => { btn.disabled = false; });
    } catch (err) { errEl.textContent = err; }
    return;
  }
  if (btn && btn.id === 'ev-add'){
    try {
      if (!d.entities.length) throw tr('Add at least one entity first.');
      const e = entryFromForm();
      if (ed.editingId) d.entries = d.entries.map(x => x.id === ed.editingId ? e : x);
      else d.entries.push(e);
      const keepDays = ed.form.days;
      ed.editingId = null; ed.form = emptyForm(); ed.form.days = keepDays; ed.manualText = null;
      renderEditorView();
    } catch (err) { document.getElementById('ev-err').textContent = err; }
    return;
  }

  // text tabs and manual editing
  if (btn && btn.dataset.tab){ ed.textTab = btn.dataset.tab; ed.manualText = null; ed.manualErr = ''; renderEditorView(); return; }
  if (btn && btn.id === 'manual-reset'){ ed.manualText = null; ed.manualErr = ''; renderEditorView(); return; }
  if (btn && btn.id === 'manual-apply'){
    const text = ed.manualText !== null ? ed.manualText : serializeDraft();
    try {
      if (d.type === 'recurring'){
        const { rest, params } = splitParams(text.trim());
        const m = rest.match(/^every\s+(\d+)\s+from\s+(\d{1,2}:\d{2})\s+to\s+(\d{1,2}:\d{2})\s+(on|off|pulse\s+\d+(?:-\d+)?)\s+days\s+([1-7]{1,7})((?:\s+\S+)*)$/i);
        if (!m) throw tr('Use the format: every 60 from 06:00 to 20:00 pulse 10 days 135');
        const from = parseTimeToken(m[2]), to = parseTimeToken(m[3]);
        if (!from || !to) throw tr('“From” and “To” must be valid hh:mm times.');
        const pulse = m[4].toLowerCase().match(/^pulse\s+(\d+)(?:-(\d+))?$/);
        const action = pulse ? (pulse[2] ? 'pulse_random' : 'pulse') : m[4].toLowerCase();
        if (pulse && pulse[2] && +pulse[1] > +pulse[2]) throw tr('In “pulse 10-40” the first number must not be greater than the second.');
        const { extra, ifCondition, force, random } = parseSettings(m[6].trim() ? m[6].trim().split(/\s+/) : [], params);
        if (action === 'off' && Object.keys(extra).length) throw tr('Extra settings work only when the action turns on.');
        if (random) throw tr('Random time (R) is not available in recurring schedulers.');
        d.rule = { from:from.value, to:to.value, every:Math.max(2, +m[1]), action, duration:action === 'pulse' ? +pulse[1] : d.rule.duration,
                   duration_min:action === 'pulse_random' ? +pulse[1] : d.rule.duration_min, duration_max:action === 'pulse_random' ? +pulse[2] : d.rule.duration_max,
                   weekdays:[...new Set(m[5])].sort().join(''), extra, if_condition:ifCondition, force };
      } else {
        const lines = text.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
        const parsed = lines.map((l, i) => { try { return lineToEntry(l); } catch (msg) { throw tr('Line {n}: {msg}', { n:i+1, msg }); } });
        const entries = d.type === 'weekly' ? parsed.flatMap(e => [...e.weekdays].map(day => ({ ...e, id:uid(), weekdays:day }))) : parsed;
        const overlap = randomOverlap(entries, domainsOf(d.entities));
        if (overlap) throw overlap;
        d.entries = entries;
      }
      ed.manualText = null; ed.manualErr = ''; ed.editingId = null; ed.textTab = 'preview';
      ed.form = d.type === 'recurring' ? formFromRule(d.rule) : emptyForm();
      renderEditorView(); toast(tr('Text applied'));
    } catch (err) { ed.manualErr = String(err); renderEditorView(); }
    return;
  }

  // delete scheduler
  if (btn && btn.id === 'ed-delete'){
    if (!ed.delArmed){
      ed.delArmed = true; btn.classList.add('armed'); btn.innerHTML = ICON.trash + ' ' + tr('Click again to delete');
      setTimeout(() => { if (ed && btn.isConnected){ ed.delArmed = false; btn.classList.remove('armed'); btn.innerHTML = ICON.trash + ' ' + tr('Delete scheduler'); } }, 3000);
      return;
    }
    const name = d.name, id = d.id;
    closeEditor();
    mutate(api('DELETE', 'api/schedulers/' + id), tr('Deleted “{name}”', { name }));
  }
});

editorEl.addEventListener('toggle', ev => { if (ed && ev.target.id === 'adv') ed.advOpen = ev.target.open; }, true);
document.getElementById('ed-back').addEventListener('click', closeEditor);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && ed && !ed.entOpen && chooserEl.hidden) closeEditor(); });

document.getElementById('ed-save').addEventListener('click', async () => {
  const d = ed.draft, err = document.getElementById('ed-err');
  err.textContent = '';
  if (!d.name.trim()){ err.textContent = tr('Add a name'); edBody.querySelector('#f-name').focus(); return; }
  if (!d.entities.length){ err.textContent = tr('Add at least one entity'); return; }
  if (d.type === 'recurring'){
    try { syncRuleFromForm(); } catch (msg) { err.textContent = String(msg); return; }
    if (recurringMidnightError(d.rule)){ err.textContent = recurringMidnightError(d.rule); return; }
    d.entries = generateRecurring(d.rule);
  }
  if (!d.entries.length){ err.textContent = tr('Add at least one event'); return; }
  const button = document.getElementById('ed-save');
  button.disabled = true;
  try {
    const data = await api('POST', 'api/schedulers', toServer(d));
    const name = d.name.trim();
    closeEditor();
    applyState(data.state);
    toast(tr('Saved “{name}”', { name }));
  } catch (e) {
    err.textContent = e.message;
  } finally {
    button.disabled = false;
  }
});

/* ============================================================
   Calendar: a typical week (Mon–Sun) of every scheduler
   ============================================================ */
/* Events have no date: the calendar shows the weekly pattern. Sun times are those of each day of the
   current week (sun_week from the server), random events sit on their base time with a fade over the window.
   On periods (on → off) are blocks, single actions (buttons, scenes, scripts) are pills, a recurring rule is
   one striped band. In the week view at most 3 lanes are drawn: when a group of overlapping events needs
   more, its periods of 4 hours or more become thin rails at the left of the column (longest first), and
   what still doesn't fit is counted in a "+N" pill that opens the day.
   Vertical zoom: the calendar opens with the whole day on the screen; drag the hour column (or Ctrl +
   wheel, the − / + buttons, a pinch on a phone) to zoom in, up to CAL_MAX_HOUR pixels per hour */
const CAL_LONG = 240, CAL_MAX_HOUR = 120;
const CAL_POINT_DOMAINS = ['button','input_button','scene','script'];
const calEl = document.getElementById('calendar');
const cal = { span:7, day:0, group:'', color:'sched', rec:true, inv:true, dis:false, items:[], hour:46, fit:true };
const calPhone = () => window.matchMedia('(max-width:560px)').matches;

function calSun(day){   // day 0 = Monday
  const w = (app.sunWeek || [])[day];
  return { sunrise:toMin((w && w.sunrise) || sunTime('sunrise')), sunset:toMin((w && w.sunset) || sunTime('sunset')) };
}
function calMinute(t, day){
  if (t.kind === 'clock') return toMin(t.value);
  return Math.max(0, Math.min(1439, calSun(day)[t.kind] + (t.offset || 0)));
}
function calGroupOf(id){
  for (const [gid, g] of Object.entries(app.layout.groups || {})) if ((g.children || []).includes(id)) return gid;
  return '';
}
function calHue(s, mode){
  if (mode === 'group'){
    const ids = Object.keys(app.layout.groups || {}), g = calGroupOf(s.id);
    return g ? Math.round(ids.indexOf(g) * 360 / Math.max(1, ids.length) + 20) % 360 : 215;
  }
  const key = mode === 'domain' ? domainsOf(s.entities)[0] || '' : s.id;
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return Math.round((h % 1000) * 137.508) % 360;
}

/* Items of a scheduler: {kind:'blk'|'pt'|'rec', d (0 = Monday), from, to (minutes), evs, …} */
function calItems(s){
  const out = [], domains = domainsOf(s.entities);
  const evs = [];
  for (let d = -1; d <= 7; d++){            // the week loops: -1 is the Sunday before, 7 the Monday after
    const wd = (d + 7) % 7;
    for (const e of s.entries){
      if (!e.weekdays.includes(String(wd + 1))) continue;
      const m = calMinute(e.time, wd);
      evs.push({ d, m, abs:d * 1440 + m, entry:e, on:e.action === 'on' });
    }
  }
  evs.sort((a, b) => a.abs - b.abs);
  const inWeek = e => e.d >= 0 && e.d < 7;
  if (s.type === 'recurring' && s.rule){
    for (let d = 0; d < 7; d++){
      const day = evs.filter(e => e.d === d);
      if (!day.length) continue;
      const first = Math.min(...day.map(e => e.m)), last = Math.max(...day.map(e => e.m));
      out.push({ kind:'rec', d, from:first, to:Math.max(last, first + 20), s, evs:day, inv:day.every(e => e.entry.if_condition === false) });
    }
    return out;
  }
  const drawn = evs.filter(e => e.entry.if_condition !== false);
  evs.filter(e => e.entry.if_condition === false && inWeek(e)).forEach(e => out.push({ kind:'pt', inv:true, d:e.d, from:e.m, to:e.m, s, evs:[e] }));
  if (domains.length && domains.every(dm => CAL_POINT_DOMAINS.includes(dm))){
    drawn.filter(inWeek).forEach(e => out.push({ kind:'pt', d:e.d, from:e.m, to:e.m, s, evs:[e] }));
    return out;
  }
  const blocks = [];
  let open = null;
  for (const e of drawn){
    if (e.on){ if (open) open.evs.push(e); else open = { a:e.abs, evs:[e] }; }
    else if (open){ open.evs.push(e); blocks.push({ a:open.a, b:e.abs, evs:open.evs }); open = null; }
    else if (inWeek(e)) out.push({ kind:'pt', off:true, d:e.d, from:e.m, to:e.m, s, evs:[e] });
  }
  if (open) blocks.push({ a:open.a, b:8 * 1440, evs:open.evs, open:true });
  for (const b of blocks){
    for (let d = 0; d < 7; d++){
      const lo = Math.max(b.a, d * 1440), hi = Math.min(b.b, (d + 1) * 1440);
      if (hi <= lo) continue;
      out.push({ kind:'blk', d, from:lo - d * 1440, to:hi - d * 1440, contTop:b.a < d * 1440, contBot:b.b > (d + 1) * 1440,
                 s, evs:b.evs, a:b.a, b:b.b, open:b.open });
    }
  }
  return out;
}

function calVisible(it){
  const s = it.s;
  if (!cal.dis && !s.enabled) return false;
  if (!cal.rec && it.kind === 'rec') return false;
  if (!cal.inv && it.inv) return false;
  if (cal.group === '-') return !calGroupOf(s.id);
  if (cal.group && calGroupOf(s.id) !== cal.group) return false;
  return true;
}

/* Overlapping items share the width in lanes, as in Google Calendar */
function calLayout(items){
  const vis = items.map(it => ({ it, top:it.from, bot:Math.max(it.to, it.from + (it.kind === 'pt' ? 24 : 22)) }))
                   .sort((a, b) => a.top - b.top || b.bot - a.bot);
  let cluster = null, end = -1;
  const clusters = [];
  for (const v of vis){
    if (!cluster || v.top >= end){ cluster = []; clusters.push(cluster); end = v.bot; } else end = Math.max(end, v.bot);
    cluster.push(v);
  }
  for (const c of clusters){
    const lanes = [];
    for (const v of c){
      let i = lanes.findIndex(l => l <= v.top);
      if (i < 0){ i = lanes.length; lanes.push(0); }
      lanes[i] = v.bot; v.lane = i;
    }
    c.forEach(v => { v.n = lanes.length; });
  }
  return vis;
}

const CAL_ICON = {
  cond:'<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.6V15M12 19h.01"/></svg>',
  rnd:'<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h3l9 10h6M3 17h3l3-3.4M15 7h6M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>',
  force:'<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
};
function calBadges(it){
  const b = [];
  if (it.s.condition) b.push(CAL_ICON.cond);
  if (it.evs.some(e => hasRandom(e.entry))) b.push(CAL_ICON.rnd);
  if (it.evs.some(e => e.entry.force)) b.push(CAL_ICON.force);
  return b.length ? '<span class="badges">' + b.join('') + '</span>' : '';
}
function calTimeLabel(it){
  if (it.kind === 'pt') return toHHMM(it.from);
  if (it.kind === 'rec') return it.s.rule.from + '–' + it.s.rule.to + ' · ' + tr('every {n} min', { n:it.s.rule.every });
  return (it.contTop ? '…' : '') + toHHMM(it.a) + ' – ' + (it.open ? '…' : toHHMM(it.b));
}

function renderCalendar(){
  refreshNow();
  const CAL_HOUR = cal.hour, CAL_PX = CAL_HOUR / 60;
  const hourStep = CAL_HOUR >= 20 ? 1 : CAL_HOUR >= 12 ? 2 : 3;
  cal.items = Object.values(app.schedulers).flatMap(calItems);
  const days = cal.span === 7 ? [0,1,2,3,4,5,6] : [cal.day];
  const cols = '52px repeat(' + days.length + ',minmax(0,1fr))';
  const today = NOW.day - 1;
  const vis = cal.items.filter(calVisible);

  document.querySelectorAll('#cal-span button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === cal.span)));
  const wd = document.getElementById('cal-wd');
  wd.hidden = cal.span === 7;
  wd.innerHTML = WD.map((w, k) => '<button data-d="' + k + '" aria-pressed="' + (k === cal.day) + '">' + w + '</button>').join('');
  const groups = Object.entries(app.layout.groups || {});
  if (cal.group && cal.group !== '-' && !app.layout.groups[cal.group]) cal.group = '';
  document.getElementById('cal-group').innerHTML = '<option value="">' + tr('All schedulers') + '</option>' +
    groups.map(([gid, g]) => '<option value="' + esc(gid) + '"' + (cal.group === gid ? ' selected' : '') + '>' + esc(g.name) + '</option>').join('') +
    '<option value="-"' + (cal.group === '-' ? ' selected' : '') + '>' + tr('Not in a group') + '</option>';

  const head = document.getElementById('cal-head');
  head.style.gridTemplateColumns = cols;
  head.classList.toggle('week', cal.span === 7);
  head.innerHTML = '<div></div>' + days.map(d => {
    const n = vis.filter(it => it.d === d).reduce((sum, it) => sum + it.evs.filter(e => e.d === d).length, 0), sun = calSun(d);
    return '<div class="cal-dh' + (d === today ? ' today' : '') + '"><button data-d="' + d + '" title="' + WD_LONG[d] + '">' + (cal.span === 1 ? WD_LONG[d] : WD[d]) + '</button>' +
      '<div class="sun"><span class="r">☀ ' + toHHMM(sun.sunrise) + '</span><span class="s">☾ ' + toHHMM(sun.sunset) + '</span></div>' +
      '<span class="sum">' + trn(n, '{n} event', '{n} events') + '</span></div>';
  }).join('');

  let g = '<div class="cal-gutter">';
  for (let h = hourStep; h < 24; h += hourStep) g += '<span style="top:' + h * CAL_HOUR + 'px">' + String(h).padStart(2, '0') + ':00</span>';
  g += '</div>';
  let maxLanes = 1;
  for (const d of days){
    const sun = calSun(d);
    g += '<div class="cal-col' + (d === today ? ' today' : '') + '">' +
      '<div class="night" style="top:0;height:' + sun.sunrise * CAL_PX + 'px"></div><div class="night" style="top:' + sun.sunset * CAL_PX + 'px;bottom:0"></div>';
    for (let h = 1; h < 24; h++) g += '<div class="hl" style="top:' + h * CAL_HOUR + 'px"></div>';
    g += '<div class="sl" style="top:' + sun.sunrise * CAL_PX + 'px"></div><div class="sl set" style="top:' + sun.sunset * CAL_PX + 'px"></div>';

    const dayItems = vis.filter(it => it.d === d);
    // week view: only where more than `cap` lanes are needed, long periods become rails (longest first, at most 5 side by side)
    const cap = cal.span === 7 ? 3 : 99;
    const railSet = new Set();
    while (cal.span === 7){
      const crowded = calLayout(dayItems.filter(it => !railSet.has(it))).filter(v => v.n > cap).map(v => v.it);
      const longest = crowded.filter(it => it.kind !== 'pt' && it.to - it.from >= CAL_LONG).sort((a, b) => (b.to - b.from) - (a.to - a.from))[0];
      if (!longest) break;
      railSet.add(longest);
    }
    const rails = [...railSet].sort((a, b) => a.from - b.from || b.to - a.to);
    const railEnd = [];
    let railHidden = 0;
    for (const it of rails){
      let k = railEnd.findIndex(e => e <= it.from);
      if (k < 0){ k = railEnd.length; railEnd.push(0); }
      railEnd[k] = it.to; it.rail = k;
    }
    const RW = 4, left0 = railEnd.length ? Math.min(railEnd.length, 5) * (RW + 1) + 2 : 0;
    for (const it of rails){
      if (it.rail >= 5){ railHidden++; continue; }
      g += '<button class="cal-rail' + (it.kind === 'rec' ? ' rec' : '') + (it.s.enabled ? '' : ' disabled') + '" data-i="' + cal.items.indexOf(it) + '"' +
        ' title="' + esc(it.s.name + ' · ' + calTimeLabel(it)) + '" aria-label="' + esc(it.s.name) + '"' +
        ' style="--h:' + calHue(it.s, cal.color) + ';top:' + it.from * CAL_PX + 'px;height:' + ((it.to - it.from) * CAL_PX - 1) + 'px;left:' + (1 + it.rail * (RW + 1)) + 'px;width:' + RW + 'px"></button>';
    }
    if (railHidden) g += '<button class="cal-more" data-day="' + d + '" style="top:2px;left:' + (left0 + 1) + 'px;right:auto" title="' + esc(tr('More long periods')) + '">' + tr('+{n} long', { n:railHidden }) + '</button>';

    const hidden = {};
    for (const v of calLayout(dayItems.filter(it => !rails.includes(it)))){
      const it = v.it, s = it.s, hue = calHue(s, cal.color);
      if (v.lane >= cap){ const h = Math.floor(v.top / 60); hidden[h] = (hidden[h] || 0) + 1; continue; }
      const n = Math.min(v.n, cap);
      maxLanes = Math.max(maxLanes, n);
      const lw = '((100% - ' + left0 + 'px) / ' + n + ')';
      const left = 'calc(' + left0 + 'px + ' + lw + ' * ' + v.lane + ' + 1px)', width = 'calc(' + lw + ' - 3px)';
      const top = v.top * CAL_PX, height = Math.max((v.bot - v.top) * CAL_PX - 1, 17);
      for (const e of it.evs){
        if (it.kind === 'rec' || e.d !== d || !hasRandom(e.entry)) continue;
        const r = randomBounds(e.entry), lo = Math.max(0, e.m - r.before), hi = Math.min(1439, e.m + r.after);
        g += '<div class="cal-rnd" style="--h:' + hue + ';--p:' + Math.round((e.m - lo) / Math.max(1, hi - lo) * 100) + '%;top:' + lo * CAL_PX + 'px;height:' + (hi - lo) * CAL_PX + 'px;left:' + left + ';width:' + width + '"></div>';
      }
      let cls = 'cal-it ' + it.kind;
      if (it.off) cls += ' off';
      if (it.inv) cls += ' ifnot';
      if (!s.enabled) cls += ' disabled';
      if (it.contTop) cls += ' cont-top';
      if (it.contBot) cls += ' cont-bot';
      if (it.kind !== 'pt' && height < 34) cls += ' short';
      const attrs = ' data-i="' + cal.items.indexOf(it) + '" style="--h:' + hue + ';top:' + top + 'px;height:' + (it.kind === 'pt' ? 18 : height) + 'px;left:' + left + ';width:' + width + '"';
      if (it.kind === 'pt'){
        g += '<button class="' + cls + '"' + attrs + ' title="' + esc(s.name + ' · ' + toHHMM(it.from)) + '"><span class="dot"></span><span class="nm">' + toHHMM(it.from) + ' ' + esc(s.name) + '</span></button>';
      } else {
        let inner = '<span class="nm">' + esc(s.name) + calBadges(it) + '</span><span class="tm">' + esc(calTimeLabel(it)) + '</span>';
        if (it.kind === 'rec') it.evs.filter(e => e.on).forEach(e => { inner += '<i class="tick" style="top:' + (e.m - it.from) * CAL_PX + 'px"></i>'; });
        if (it.kind === 'blk') it.evs.slice(1, -1).filter(e => e.on && e.d === d).forEach(e => { inner += '<i class="chg" style="top:' + (e.m - it.from) * CAL_PX + 'px"></i>'; });
        g += '<button class="' + cls + '"' + attrs + ' title="' + esc(s.name) + '">' + inner + '</button>';
      }
    }
    for (const h in hidden) g += '<button class="cal-more" data-day="' + d + '" style="top:' + (h * CAL_HOUR + 2) + 'px" title="' + esc(tr('Show {day}', { day:WD_LONG[d] })) + '">+' + hidden[h] + '</button>';
    if (d === today) g += '<div class="now" style="top:' + NOW.minute * CAL_PX + 'px"></div>';
    g += '</div>';
  }
  const grid = document.getElementById('cal-grid');
  grid.style.gridTemplateColumns = cols;
  grid.style.height = 24 * CAL_HOUR + 'px';
  grid.classList.toggle('compact', CAL_HOUR < 30);
  // day view: every lane keeps a readable width; when they don't fit, the grid scrolls sideways
  grid.style.minWidth = cal.span === 1 ? (52 + maxLanes * 72) + 'px' : '';
  grid.innerHTML = g;
  document.getElementById('cal-count').textContent = tr('{n} of {total} schedulers', { n:new Set(vis.map(it => it.s.id)).size, total:Object.keys(app.schedulers).length });
  calClosePop();
}

function calClosePop(){
  document.getElementById('cal-pop').hidden = true;
  calEl.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
}
function calOpenPop(button){
  const it = cal.items[+button.dataset.i], s = it.s, pop = document.getElementById('cal-pop');
  if (!it) return;
  calClosePop();
  button.classList.add('sel');
  const domains = domainsOf(s.entities);
  let when;
  if (it.kind === 'pt') when = WD_LONG[it.d] + ' · ' + toHHMM(it.from);
  else if (it.kind === 'rec'){
    const r = s.rule;
    const act = { pulse:tr('on for {n} min', { n:r.duration }), pulse_random:tr('on for {a}–{b} min at random', { a:r.duration_min, b:r.duration_max }), on:actionWord('on', domains), off:actionWord('off', domains) }[r.action];
    when = WD_LONG[it.d] + ' · ' + r.from + '–' + r.to + ' · ' + tr('every {n} min', { n:r.every }) + ' · ' + act;
  } else {
    const at = a => { const d = Math.floor(a / 1440); return (d !== it.d ? WD[(d + 7) % 7] + ' ' : '') + toHHMM(a); };
    when = WD_LONG[it.d] + ' · ' + at(it.a) + ' → ' + (it.open ? tr('no off event') : at(it.b));
  }
  const chips = s.entities.map(id => '<span class="chip">' + esc(entityName(id)) + '</span>').join('') +
    (s.condition ? '<span class="chip">' + CAL_ICON.cond + ' ' + tr(it.inv ? 'only if the condition is false' : 'only if the condition is true') + '</span>' : '') +
    (!s.enabled ? '<span class="chip">' + tr('Disabled') + '</span>' : '');
  const shown = it.evs;
  const list = shown.slice(0, 40).map(e => {
    const x = e.entry, notes = [];
    if (x.action === 'on' && x.extra && Object.keys(x.extra).length) notes.push(extraHTML(x.extra));
    if (x.time.kind !== 'clock') notes.push(esc(timeToken(x.time)));
    if (hasRandom(x)){ const r = randomBounds(x); notes.push(tr('random {r} ({a}–{b})', { r:esc(randomText(x)), a:toHHMM(Math.max(0, e.m - r.before)), b:toHHMM(Math.min(1439, e.m + r.after)) })); }
    if (x.force) notes.push(tr('forced'));
    const day = it.kind === 'blk' && e.d !== it.d ? WD[(e.d + 7) % 7] + ' ' : '';
    return '<li><b class="' + x.action + '">' + esc(actionWord(x.action, domains)) + '</b><span class="t">' + day + toHHMM(e.m) + '</span><span class="s">' + notes.join(' · ') + '</span></li>';
  }).join('') + (shown.length > 40 ? '<li><span class="s">' + tr('… {n} more', { n:shown.length - 40 }) + '</span></li>' : '');
  pop.style.setProperty('--h', calHue(s, cal.color));
  pop.innerHTML = '<button class="icon-btn x" data-x aria-label="' + esc(tr('Close')) + '">' + ICON.x + '</button>' +
    '<h3><i></i>' + esc(s.name) + '</h3><div class="when">' + esc(when) + '</div><div class="chips">' + chips + '</div><ul>' + list + '</ul>' +
    '<div class="acts"><button class="btn small" data-toggle="' + s.id + '">' + tr(s.enabled ? 'Disable' : 'Enable') + '</button>' +
    '<button class="btn small primary" data-edit="' + s.id + '">' + tr('Edit scheduler') + '</button></div>';
  pop.hidden = false;
  if (calPhone()){ pop.style.left = pop.style.top = ''; return; }
  // next to the item, inside the visible part of the grid
  const body = document.getElementById('cal-body').getBoundingClientRect(), view = document.getElementById('cal-scroll').getBoundingClientRect();
  const r = button.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
  let x = r.right + 8;
  if (x + pw > view.right - 8) x = r.left - pw - 8;
  if (x < view.left + 8) x = view.left + Math.max(8, (view.width - pw) / 2);
  const y = Math.max(view.top + 8, Math.min(r.top, view.bottom - ph - 8));
  pop.style.left = (x - body.left) + 'px';
  pop.style.top = (y - body.top) + 'px';
}

function openCalendar(){
  refreshNow();
  cal.day = NOW.day - 1;
  cal.span = calPhone() ? 1 : 7;
  calEl.hidden = false;
  document.body.style.overflow = 'hidden';
  cal.fit = true;
  renderCalendar();
  calFit();
}
/* Pixels per hour that show the whole day in the visible height */
function calFitHour(){
  const head = document.getElementById('cal-head').offsetHeight;
  const visible = calPhone() ? window.innerHeight - document.querySelector('.cal-bar').offsetHeight - head - 8
                             : document.getElementById('cal-scroll').clientHeight;
  return Math.max(8, Math.floor(visible / 24 * 10) / 10);
}
function calScroller(){ return calPhone() ? calEl : document.getElementById('cal-scroll'); }
function calFit(){
  cal.fit = true;
  cal.hour = calFitHour();
  renderCalendar();
  calScroller().scrollTop = calPhone() ? document.getElementById('cal-grid').getBoundingClientRect().top - calEl.getBoundingClientRect().top + calEl.scrollTop - document.querySelector('.cal-bar').offsetHeight - document.getElementById('cal-head').offsetHeight : 0;
}
/* Zoom to `hour` pixels per hour keeping the minute under `clientY` (a screen position) where it is */
function calZoomTo(hour, clientY){
  const min = calFitHour(), max = Math.max(CAL_MAX_HOUR, min);
  hour = Math.max(min, Math.min(max, hour));
  if (Math.abs(hour - cal.hour) < 0.1) return;
  const grid = document.getElementById('cal-grid'), before = grid.getBoundingClientRect();
  if (clientY === undefined){
    const view = calScroller().getBoundingClientRect();
    clientY = (Math.max(view.top, before.top) + Math.min(view.bottom, before.bottom)) / 2;
  }
  const minute = Math.max(0, Math.min(1440, (clientY - before.top) / (cal.hour / 60)));
  cal.hour = hour;
  cal.fit = hour <= min + 0.1;
  renderCalendar();
  const after = grid.getBoundingClientRect();
  calScroller().scrollTop += after.top + minute * hour / 60 - clientY;
}
function closeCalendar(){
  calEl.hidden = true;
  if (!ed) document.body.style.overflow = '';
}
function calShowDay(d){ cal.day = d; cal.span = 1; renderCalendar(); }

document.getElementById('btn-calendar').addEventListener('click', openCalendar);
document.getElementById('tab-list').addEventListener('click', () => window.scrollTo({ top:0, behavior:'smooth' }));
document.getElementById('lang-switch').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-lang]');
  if (b && b.dataset.lang !== LANG) applyLang(b.dataset.lang);
});
document.getElementById('cal-zoom-in').addEventListener('click', () => calZoomTo(cal.hour * 1.5));
document.getElementById('cal-zoom-out').addEventListener('click', () => calZoomTo(cal.hour / 1.5));
document.getElementById('cal-zoom-fit').addEventListener('click', calFit);
window.addEventListener('resize', () => { if (!calEl.hidden && cal.fit) calFit(); });
/* drag the hour column: up zooms in, down zooms out */
(function(){
  let drag = null, frame = 0, pending = null;
  // zoom steps wait for the next frame; the last one always runs (also when the gesture ends first)
  const zoomLater = (hour, y) => { pending = [hour, y]; cancelAnimationFrame(frame); frame = requestAnimationFrame(flush); };
  const flush = () => { if (pending){ const [hour, y] = pending; pending = null; calZoomTo(hour, y); } };
  const grid = document.getElementById('cal-grid');
  grid.addEventListener('pointerdown', ev => {
    if (!ev.target.closest('.cal-gutter') || ev.pointerType === 'touch') return;
    ev.preventDefault();
    drag = { y:ev.clientY, hour:cal.hour, anchor:ev.clientY };
    grid.setPointerCapture(ev.pointerId);
  });
  grid.addEventListener('pointermove', ev => {
    if (!drag) return;
    const hour = drag.hour * Math.pow(2, (drag.y - ev.clientY) / 120);
    zoomLater(hour, drag.anchor);
  });
  const end = () => { drag = null; flush(); };
  grid.addEventListener('pointerup', end);
  grid.addEventListener('pointercancel', end);
  /* Ctrl + wheel (also the pinch of a touchpad) */
  document.getElementById('cal-scroll').addEventListener('wheel', ev => {
    if (!ev.ctrlKey) return;
    ev.preventDefault();
    calZoomTo(cal.hour * Math.pow(2, -ev.deltaY / 250), ev.clientY);
  }, { passive:false });
  /* pinch with two fingers on a phone; one finger scrolls as usual. While the fingers move the grid is only
     stretched (redrawing it would remove the element the touches belong to); it is redrawn when they lift */
  let pinch = null;
  const body = document.getElementById('cal-body');
  const distance = t => Math.abs(t[0].clientY - t[1].clientY) + Math.abs(t[0].clientX - t[1].clientX) * 0.25;
  const pinchEnd = () => {
    if (!pinch) return;
    const { hour, y, ratio } = pinch;
    pinch = null;
    grid.style.transform = grid.style.transformOrigin = '';
    calZoomTo(hour * ratio, y);
  };
  body.addEventListener('touchstart', ev => {
    if (ev.touches.length !== 2) return;
    const y = (ev.touches[0].clientY + ev.touches[1].clientY) / 2;
    pinch = { dist:Math.max(20, distance(ev.touches)), hour:cal.hour, y, ratio:1 };
    calClosePop();
    grid.style.transformOrigin = '0 ' + (y - grid.getBoundingClientRect().top) + 'px';
  }, { passive:true });
  body.addEventListener('touchmove', ev => {
    if (!pinch || ev.touches.length !== 2) return;
    ev.preventDefault();
    const min = calFitHour(), max = Math.max(CAL_MAX_HOUR, min);
    pinch.ratio = Math.max(min, Math.min(max, pinch.hour * Math.max(20, distance(ev.touches)) / pinch.dist)) / pinch.hour;
    grid.style.transform = 'scaleY(' + pinch.ratio + ')';
  }, { passive:false });
  body.addEventListener('touchend', ev => { if (ev.touches.length < 2) pinchEnd(); });
  body.addEventListener('touchcancel', pinchEnd);
})();
document.getElementById('cal-close').addEventListener('click', closeCalendar);
document.getElementById('cal-span').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b){ cal.span = +b.dataset.v; renderCalendar(); } });
document.getElementById('cal-wd').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) calShowDay(+b.dataset.d); });
document.getElementById('cal-head').addEventListener('click', ev => { const b = ev.target.closest('button[data-d]'); if (b && cal.span === 7) calShowDay(+b.dataset.d); });
document.getElementById('cal-group').addEventListener('change', ev => { cal.group = ev.target.value; renderCalendar(); });
document.getElementById('cal-color').addEventListener('change', ev => { cal.color = ev.target.value; renderCalendar(); });
document.getElementById('cal-rec').addEventListener('change', ev => { cal.rec = ev.target.checked; renderCalendar(); });
document.getElementById('cal-inv').addEventListener('change', ev => { cal.inv = ev.target.checked; renderCalendar(); });
document.getElementById('cal-dis').addEventListener('change', ev => { cal.dis = ev.target.checked; renderCalendar(); });
document.getElementById('cal-grid').addEventListener('click', ev => {
  const more = ev.target.closest('.cal-more');
  if (more) return calShowDay(+more.dataset.day);
  const item = ev.target.closest('.cal-it,.cal-rail');
  if (item) calOpenPop(item); else calClosePop();
});
document.getElementById('cal-pop').addEventListener('click', ev => {
  if (ev.target.closest('[data-x]')) return calClosePop();
  const edit = ev.target.closest('[data-edit]');
  if (edit){ calClosePop(); openEditor(edit.dataset.edit); return; }
  const toggle = ev.target.closest('[data-toggle]');
  if (toggle){
    const s = app.schedulers[toggle.dataset.toggle];
    if (s) mutate(api('POST', 'api/schedulers/' + s.id + '/enabled', { enabled:!s.enabled }), tr(s.enabled ? '{name} disabled' : '{name} enabled', { name:s.name }));
  }
});
document.getElementById('cal-scroll').addEventListener('scroll', calClosePop, { passive:true });
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape' || calEl.hidden || ed || [...document.querySelectorAll('.sheet')].some(s => !s.hidden)) return;
  if (!document.getElementById('cal-pop').hidden) calClosePop(); else closeCalendar();
});
setInterval(() => { if (!calEl.hidden && document.getElementById('cal-pop').hidden) renderCalendar(); }, 60000);

/* ============================================================
   Options and logs
   ============================================================ */
let logLines = [], logFilter = 'all', logQuery = '', optDraft = null, logTimer = null;

function openSheet(id){ document.getElementById(id).hidden = false; document.body.style.overflow = 'hidden'; }
function closeSheets(){
  document.querySelectorAll('.sheet').forEach(s => { s.hidden = true; });
  if (!ed && calEl.hidden) document.body.style.overflow = '';
  clearInterval(logTimer); logTimer = null;
}

async function fetchLog(){
  try {
    const data = await api('GET', 'api/log');
    // "[2026-11-06 07:15:05] WARNING message"; lines without a timestamp continue the previous one
    const parsed = [];
    for (const raw of data.lines){
      const m = raw.match(/^\[(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)\] (DEBUG|INFO|WARNING|ERROR|CRITICAL)\s+(.*)$/);
      if (m) parsed.push({ date:m[1], time:m[2], level:m[3] === 'CRITICAL' ? 'error' : m[3].toLowerCase(), msg:m[4] });
      else if (parsed.length) parsed[parsed.length-1].msg += '\n' + raw;
      else parsed.push({ date:'', time:'', level:'info', msg:raw });
    }
    logLines = parsed;
    renderLogs();
  } catch (err) { document.getElementById('log-meta').textContent = err.message; }
}

function renderLogs(){
  const view = document.getElementById('log-view');
  const atBottom = view.scrollHeight - view.scrollTop - view.clientHeight < 40;
  const q = logQuery.toLowerCase();
  const today = logLines.length ? logLines[logLines.length-1].date : '';
  const lines = logLines.filter(l =>
    (logFilter === 'all' || (logFilter === 'warning' ? l.level === 'warning' || l.level === 'error' : l.level === 'error')) &&
    (!q || l.msg.toLowerCase().includes(q)));
  const mark = s => q ? esc(s).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => '<mark>' + m + '</mark>') : esc(s);
  view.innerHTML = lines.length
    ? lines.map(l => '<div class="log-line ' + l.level + '"><span class="lt" title="' + l.date + '">' + (l.date && l.date !== today ? l.date.slice(5) + ' ' : '') + l.time + '</span><span class="lv">' + l.level.toUpperCase() + '</span><span class="lm">' + mark(l.msg) + '</span></div>').join('')
    : '<div class="log-empty">' + tr(logLines.length ? 'No lines match the filter.' : 'The log is empty.') + '</div>';
  if (atBottom || !renderLogs.done) view.scrollTop = view.scrollHeight;
  renderLogs.done = true;
  document.getElementById('log-meta').textContent = tr('{n} of {total} lines', { n:lines.length, total:logLines.length }) + (app.options.debug ? ', ' + tr('debug mode on') : '');
}

function renderOptions(){
  const o = optDraft;
  const sw = (id, on, label) => '<label class="switch"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span class="knob"></span></label>';
  const notifiers = app.notifiers || [];
  if (o.notifier && !notifiers.includes(o.notifier)) notifiers.push(o.notifier);
  document.getElementById('opt-body').innerHTML =
    '<div class="opt-row"><span class="ot">' + tr('Language') + '</span><span class="oh">' + tr('The language of this page. It is remembered in this browser.') + '</span>' +
      '<select class="input oc" id="opt-lang">' + Object.keys(LANGS).map(c => '<option value="' + c + '" lang="' + c + '"' + (c === LANG ? ' selected' : '') + '>' + esc(LANGS[c].name) + '</option>').join('') + '</select></div>' +
    '<div class="opt-row"><span class="ot">' + tr('Retries when an entity doesn’t respond') + '</span><span class="oh">' + tr('The first check is after 5 seconds, then one every minute.') + '</span>' +
      '<span class="oc stepper"><button data-retry="-1" aria-label="' + esc(tr('Fewer retries')) + '">−</button><output id="opt-retries">' + o.max_retry + '</output><button data-retry="1" aria-label="' + esc(tr('More retries')) + '">+</button></span></div>' +
    '<div class="opt-row"><span class="ot">' + tr('Notify on error') + '</span><span class="oh">' + tr('Notifier used when an action fails. Notifiers are set up in Home Assistant.') + (app.notifiers === null ? ' ' + tr('Loading the list…') : '') + '</span>' +
      '<select class="input oc" id="opt-notifier"><option value="">' + tr('Disabled') + '</option>' + notifiers.map(n => '<option value="' + esc(n) + '"' + (o.notifier === n ? ' selected' : '') + '>notify.' + esc(n) + '</option>').join('') + '</select></div>' +
    '<div class="opt-row"><span class="ot">' + tr('Always show details') + '</span><span class="oh">' + tr('Show every scheduler’s details in the list. The arrow still hides them one by one.') + '</span><span class="oc">' + sw('opt-details', o.details_uncovered, tr('Always show details')) + '</span></div>' +
    '<div class="opt-row"><span class="ot">' + tr('Switches in Home Assistant') + '</span><span class="oh">' + tr('Creates a switch for every scheduler through MQTT. The broker is found automatically; set it in the app configuration to use another one.') + (o.mqtt_enabled ? ' ' + tr('Status: {status}.', { status:esc(app.status.mqtt || '') }) : '') + '</span><span class="oc">' + sw('opt-mqtt', o.mqtt_enabled, tr('Switches in Home Assistant')) + '</span></div>' +
    '<div class="opt-row"><span class="ot">' + tr('Theme') + '</span><span class="oh">' + tr('Automatic follows the light or dark theme of your device.') + '</span>' +
      '<select class="input oc" id="opt-theme">' + [['auto','Automatic'],['light','Light'],['dark','Dark']].map(([v, l]) => '<option value="' + v + '"' + ((o.theme || 'auto') === v ? ' selected' : '') + '>' + tr(l) + '</option>').join('') + '</select></div>' +
    '<div class="opt-row"><span class="ot">' + tr('Debug mode') + '</span><span class="oh">' + tr('Writes detailed lines to the log. The log grows quickly, so turn it off when you’re done.') + '</span><span class="oc">' + sw('opt-debug', o.debug, tr('Debug mode')) + '</span></div>' +
    '<div class="opt-row wide"><span class="ot">' + tr('Hidden entities') + '</span><span class="oh">' + tr('Entities you never want in the list, one pattern per line. Use * as a wildcard, for example <code>switch.*_led</code>.') + '</span>' +
      '<textarea class="input oc" id="opt-excluded" rows="4" spellcheck="false">' + esc(o.excluded_entities) + '</textarea></div>';
}

document.getElementById('btn-logs').addEventListener('click', () => {
  renderLogs.done = false; logLines = []; renderLogs();
  openSheet('sheet-logs'); fetchLog();
  logTimer = setInterval(fetchLog, 5000);
});
document.getElementById('btn-options').addEventListener('click', async () => {
  optDraft = { ...app.options }; renderOptions(); openSheet('sheet-options');
  try { app.notifiers = await api('GET', 'api/notifiers'); } catch (err) { app.notifiers = []; }
  if (optDraft) renderOptions();
});
document.querySelectorAll('.sheet').forEach(sheet => sheet.addEventListener('click', ev => {
  if (ev.target === sheet || ev.target.closest('[data-close]')) closeSheets();
}));
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && [...document.querySelectorAll('.sheet')].some(s => !s.hidden)) closeSheets();
});
document.getElementById('log-filter').addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  logFilter = b.dataset.v;
  b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  renderLogs();
});
document.getElementById('log-q').addEventListener('input', ev => { logQuery = ev.target.value.trim(); renderLogs(); });
document.getElementById('log-clear').addEventListener('click', async () => {
  try { await api('POST', 'api/log/clear'); toast(tr('Log cleared')); fetchLog(); } catch (err) { toast(err.message); }
});
document.getElementById('opt-body').addEventListener('click', ev => {
  const b = ev.target.closest('[data-retry]');
  if (!b) return;
  optDraft.max_retry = Math.max(0, Math.min(5, optDraft.max_retry + Number(b.dataset.retry)));
  document.getElementById('opt-retries').textContent = optDraft.max_retry;
});
document.getElementById('opt-body').addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'opt-notifier') optDraft.notifier = t.value;
  if (t.id === 'opt-details') optDraft.details_uncovered = t.checked;
  if (t.id === 'opt-mqtt') optDraft.mqtt_enabled = t.checked;
  if (t.id === 'opt-debug') optDraft.debug = t.checked;
  if (t.id === 'opt-theme') optDraft.theme = t.value;
  if (t.id === 'opt-lang') applyLang(t.value);       // the language is not a server option: it applies at once and stays in this browser
});
document.getElementById('opt-body').addEventListener('input', ev => {
  if (ev.target.id === 'opt-excluded') optDraft.excluded_entities = ev.target.value;
});
document.getElementById('opt-save').addEventListener('click', async () => {
  if (optDraft.details_uncovered !== app.options.details_uncovered) app.openDetails = {};
  const excludedChanged = optDraft.excluded_entities !== app.options.excluded_entities;
  const data = await mutate(api('POST', 'api/options', optDraft), tr('Settings saved'));
  if (data){ closeSheets(); optDraft = null; if (excludedChanged) loadEntities(true); }
});

/* ============================================================
   Start
   ============================================================ */
applyLang(detectLang(), true);
applyState(JSON.parse(document.getElementById('initial-state').textContent));
loadEntities().then(() => { if (!ed) renderList(); });

