// Prochaines compétitions du club, lues dans l'agenda Google « Force Occitane ».
// Le serveur interroge Google (pas le navigateur du visiteur) et garde la réponse 15 min en cache.
const ICS_URL = process.env.GOOGLE_CALENDAR_ICS ||
  'https://calendar.google.com/calendar/ical/1104781df3a97fe611a4b413ef4fa31399b53cce90fe22c05487fa51ae329ac1%40group.calendar.google.com/public/basic.ics';
const MAX = 8;

// Lignes repliées (RFC 5545) : une ligne qui commence par un espace prolonge la précédente
const unfold = txt => txt.replace(/\r?\n[ \t]/g, '');
const unescape = v => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();

// Date au format AAAA-MM-JJ, à l'heure de Paris pour les événements horodatés
function toDay(value, params) {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (!h) return { day: `${y}-${mo}-${d}`, allDay: true };
  if (!z) return { day: `${y}-${mo}-${d}`, allDay: false }; // heure locale (TZID) : la date suffit
  const date = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  return { day: date.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), allDay: false };
}

function parse(ics) {
  const events = [];
  for (const block of unfold(ics).split('BEGIN:VEVENT').slice(1)) {
    const body = block.split('END:VEVENT')[0];
    const ev = {};
    for (const line of body.split(/\r?\n/)) {
      const i = line.indexOf(':'); if (i < 0) continue;
      const [name, ...params] = line.slice(0, i).split(';');
      ev[name.toUpperCase()] = { value: line.slice(i + 1), params };
    }
    if (!ev.DTSTART || (ev.STATUS && ev.STATUS.value === 'CANCELLED')) continue;
    const start = toDay(ev.DTSTART.value, ev.DTSTART.params);
    if (!start) continue;
    let end = ev.DTEND ? toDay(ev.DTEND.value, ev.DTEND.params) : null;
    let endDay = end ? end.day : start.day;
    // En journée entière, DTEND est le lendemain du dernier jour
    if (start.allDay && end && end.allDay) {
      const d = new Date(end.day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1);
      endDay = d.toISOString().slice(0, 10);
      if (endDay < start.day) endDay = start.day;
    }
    events.push({
      start: start.day,
      end: endDay,
      title: ev.SUMMARY ? unescape(ev.SUMMARY.value) : 'Compétition',
      location: ev.LOCATION ? unescape(ev.LOCATION.value) : '',
      description: ev.DESCRIPTION ? unescape(ev.DESCRIPTION.value) : ''
    });
  }
  return events;
}

async function handler(req, res) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
  try {
    const r = await fetch(ICS_URL, { headers: { 'User-Agent': 'site-espace-forme' } });
    if (!r.ok) throw new Error('agenda ' + r.status);
    const events = parse(await r.text())
      .filter(e => e.end >= today)
      .sort((a, b) => a.start.localeCompare(b.start))
      .slice(0, MAX);
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=86400');
    res.status(200).json({ events });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=60');
    res.status(502).json({ events: [], error: 'agenda indisponible' });
  }
}

module.exports = handler;
module.exports.parse = parse;
