(() => {
  'use strict';

  const TIME_ZONE = 'America/Los_Angeles';

  // Extra one-off closures, as 'YYYY-MM-DD' in Pacific time. The yearly holidays are in isHoliday().
  const CLOSED_DATES = [];

  // Every salon closes on: New Year's Day, Easter Sunday, Memorial Day, July 4, Labor Day,
  // Thanksgiving and Christmas. If this list changes, update the text in the Locations section too.
  function isHoliday(key) {
    const [year, month, date] = key.split('-').map(Number);
    const weekday = new Date(Date.UTC(year, month - 1, date)).getUTCDay();
    if (['01-01', '07-04', '12-25'].includes(key.slice(5))) return true;
    if (month === 5 && weekday === 1 && date >= 25) return true; // Last Monday in May
    if (month === 9 && weekday === 1 && date <= 7) return true; // First Monday in September
    if (month === 11 && weekday === 4 && date >= 22 && date <= 28) return true; // Fourth Thursday
    return key === easterSunday(year);
  }

  // Gregorian Easter (the "anonymous" algorithm).
  function easterSunday(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const g = Math.floor((8 * b + 13) / 25);
    const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;
    const pad = (value) => String(value).padStart(2, '0');
    return `${year}-${pad(Math.floor(n / 31))}-${pad((n % 31) + 1)}`;
  }

  const isClosed = (key) => isHoliday(key) || CLOSED_DATES.includes(key);

  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  /* ---------- Booking dialog ---------- */

  // Every [data-book] link points at #book, so it still works if the dialog can't open.
  const dialog = document.getElementById('book-dialog');
  const salonList = document.querySelector('.salons');

  if (dialog && salonList && typeof dialog.showModal === 'function') {
    dialog.querySelector('[data-book-list]').append(salonList.cloneNode(true));

    document.querySelectorAll('[data-book]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        dialog.showModal();
      });
    });

    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());

    // A click on the backdrop lands on the dialog element itself.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  /* ---------- Open / closed status ---------- */

  // "10-18 9:30-19 …" (Sunday first) becomes [[600, 1080], [570, 1140], …] in minutes.
  function parseHours(text) {
    const toMinutes = (value) => {
      const [hours, minutes = '0'] = value.split(':');
      return Number(hours) * 60 + Number(minutes);
    };
    const days = text.trim().split(/\s+/).map((range) => range.split('-').map(toMinutes));
    const valid = days.length === 7 && days.every((d) => d.length === 2 && d.every(Number.isFinite));
    return valid ? days : null;
  }

  function formatTime(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const hour12 = hours % 12 || 12;
    const suffix = hours < 12 ? 'am' : 'pm';
    return minutes ? `${hour12}:${String(minutes).padStart(2, '0')}${suffix}` : `${hour12}${suffix}`;
  }

  function pacificNow() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: TIME_ZONE,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date());
    const get = (type) => parts.find((part) => part.type === type).value;
    return {
      day: WEEKDAYS.indexOf(get('weekday')),
      minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')),
      year: Number(get('year')),
      month: Number(get('month')),
      date: Number(get('day')),
    };
  }

  function dateKey(now, offsetDays) {
    const d = new Date(Date.UTC(now.year, now.month - 1, now.date + offsetDays));
    return d.toISOString().slice(0, 10);
  }

  function statusFor(hours, now) {
    const closedToday = isClosed(dateKey(now, 0));
    const [opens, closes] = hours[now.day];

    if (closedToday) return { state: 'closed', text: 'Closed today' };

    if (now.minutes >= opens && now.minutes < closes) {
      return { state: 'open', text: `Open until ${formatTime(closes)}` };
    }
    if (now.minutes < opens) {
      return { state: 'closed', text: `Closed · opens ${formatTime(opens)}` };
    }
    for (let offset = 1; offset <= 7; offset += 1) {
      if (isClosed(dateKey(now, offset))) continue;
      const day = (now.day + offset) % 7;
      const when = offset === 1 ? '' : `${WEEKDAYS[day]} `;
      return { state: 'closed', text: `Closed · opens ${when}${formatTime(hours[day][0])}` };
    }
    return { state: 'closed', text: 'Closed' };
  }

  const salons = [...document.querySelectorAll('[data-salon][data-hours]')]
    .map((card) => ({ id: card.dataset.salon, hours: parseHours(card.dataset.hours) }))
    .filter((salon) => salon.hours);

  function refresh() {
    let now;
    try {
      now = pacificNow();
    } catch (error) {
      return; // No time zone support: leave the "Open 7 days" fallback text in place.
    }

    salons.forEach(({ id, hours }) => {
      const status = statusFor(hours, now);
      document.querySelectorAll(`[data-salon="${id}"] [data-status]`).forEach((el) => {
        el.textContent = status.text;
        el.dataset.state = status.state;
      });
    });

    document.querySelectorAll('.hours [data-days]').forEach((row) => {
      row.classList.toggle('is-today', row.dataset.days.split(' ').includes(String(now.day)));
    });
  }

  refresh();
  setInterval(refresh, 60 * 1000);
})();
