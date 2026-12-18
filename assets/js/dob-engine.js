(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DOBCalcEngine = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MS_PER_DAY = 86400000;

  var WEEKDAYS = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
  ];

  var MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];

  var MONTH_MAP = {
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12
  };

  var CHINESE_ANIMALS = [
    'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake',
    'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'
  ];

  var CHINESE_ELEMENTS = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];

  var BIRTHSTONES = [
    null,
    { name: 'Garnet', color: 'Deep Red' },
    { name: 'Amethyst', color: 'Violet' },
    { name: 'Aquamarine', color: 'Sea Blue' },
    { name: 'Diamond', color: 'Clear White' },
    { name: 'Emerald', color: 'Rich Green' },
    { name: 'Pearl', color: 'Cream White' },
    { name: 'Ruby', color: 'Crimson Red' },
    { name: 'Peridot', color: 'Olive Green' },
    { name: 'Sapphire', color: 'Royal Blue' },
    { name: 'Opal', color: 'Iridescent' },
    { name: 'Topaz', color: 'Golden Amber' },
    { name: 'Turquoise', color: 'Sky Teal' }
  ];

  var PLANET_ORBITS = [
    { planet: 'Mercury', orbitalDays: 87.9691 },
    { planet: 'Venus', orbitalDays: 224.701 },
    { planet: 'Mars', orbitalDays: 686.98 },
    { planet: 'Jupiter', orbitalDays: 4332.59 },
    { planet: 'Saturn', orbitalDays: 10759.22 }
  ];

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function pad4(n) {
    var s = String(n);
    while (s.length < 4) {
      s = '0' + s;
    }
    return s;
  }

  function formatIso(year, month, day) {
    return pad4(year) + '-' + pad2(month) + '-' + pad2(day);
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  }

  function daysInMonth(year, month) {
    var lengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return lengths[month - 1];
  }

  function toUtcEpochMs(year, month, day, hour, minute, second) {
    var d = new Date(0);
    d.setUTCFullYear(year, month - 1, day);
    d.setUTCHours(hour || 0, minute || 0, second || 0, 0);
    return d.getTime();
  }

  function diffDaysUTC(a, b) {
    var msA = toUtcEpochMs(a.year, a.month, a.day, 0, 0, 0);
    var msB = toUtcEpochMs(b.year, b.month, b.day, 0, 0, 0);
    return Math.round((msB - msA) / MS_PER_DAY);
  }

  function addDaysToDate(dateObj, deltaDays) {
    var ms = toUtcEpochMs(dateObj.year, dateObj.month, dateObj.day, 0, 0, 0) + deltaDays * MS_PER_DAY;
    var d = new Date(ms);
    var y = d.getUTCFullYear();
    var m = d.getUTCMonth() + 1;
    var day = d.getUTCDate();
    return {
      ok: true,
      year: y,
      month: m,
      day: day,
      iso: formatIso(y, m, day)
    };
  }

  function compareDates(a, b) {
    if (a.year !== b.year) return a.year < b.year ? -1 : 1;
    if (a.month !== b.month) return a.month < b.month ? -1 : 1;
    if (a.day !== b.day) return a.day < b.day ? -1 : 1;
    return 0;
  }

  function getWeekdayName(dateObj) {
    var d = new Date(0);
    d.setUTCFullYear(dateObj.year, dateObj.month - 1, dateObj.day);
    d.setUTCHours(0, 0, 0, 0);
    return WEEKDAYS[d.getUTCDay()];
  }

  function dateFromJsDate(jsDate) {
    return {
      ok: true,
      year: jsDate.getFullYear(),
      month: jsDate.getMonth() + 1,
      day: jsDate.getDate(),
      iso: formatIso(jsDate.getFullYear(), jsDate.getMonth() + 1, jsDate.getDate())
    };
  }

  function validateCalendarDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
      return { ok: false, error: 'Date must contain valid whole numbers.' };
    }
    if (year < 1 || year > 9999) {
      return { ok: false, error: 'Year must be between 0001 and 9999.' };
    }
    if (month < 1 || month > 12) {
      return { ok: false, error: 'Month must be between 1 and 12.' };
    }
    var maxDay = daysInMonth(year, month);
    if (day < 1 || day > maxDay) {
      if (month === 2 && day === 29) {
        return { ok: false, error: year + ' is not a leap year, so February only has 28 days.' };
      }
      return {
        ok: false,
        error: MONTH_NAMES[month - 1] + ' ' + year + ' only has ' + maxDay + ' days.'
      };
    }
    return {
      ok: true,
      year: year,
      month: month,
      day: day,
      iso: formatIso(year, month, day)
    };
  }

  function parseFlexibleDate(input, orderHint, opts) {
    if (orderHint && typeof orderHint === 'object' && !opts) {
      opts = orderHint;
      orderHint = 'dmy';
    }
    var hint = String(orderHint || 'dmy').toLowerCase() === 'mdy' ? 'mdy' : 'dmy';
    var options = opts || {};
    var parsed = null;

    if (input instanceof Date) {
      if (Number.isNaN(input.getTime())) {
        return { ok: false, error: 'Invalid Date object.' };
      }
      parsed = dateFromJsDate(input);
    } else if (input && typeof input === 'object' && typeof input.year === 'number' && typeof input.month === 'number' && typeof input.day === 'number') {
      parsed = validateCalendarDate(input.year, input.month, input.day);
    } else if (typeof input === 'string') {
      var trimmed = input.trim();
      if (!trimmed) {
        return { ok: false, error: 'Please enter a date.' };
      }

      var m;
      // 1. YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
      m = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
      if (m) {
        parsed = validateCalendarDate(Number(m[1]), Number(m[2]), Number(m[3]));
      }

      // 2. DD/MM/YYYY, DD-MM-YYYY, MM/DD/YYYY, MM-DD-YYYY
      if (!parsed) {
        m = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
        if (m) {
          var p1 = Number(m[1]);
          var p2 = Number(m[2]);
          var yr = Number(m[3]);
          var month, day;

          if (p1 > 12 && p2 <= 12) {
            day = p1;
            month = p2;
          } else if (p2 > 12 && p1 <= 12) {
            month = p1;
            day = p2;
          } else if (p1 > 12 && p2 > 12) {
            return { ok: false, error: 'Invalid month or day in date.' };
          } else if (hint === 'mdy') {
            month = p1;
            day = p2;
          } else {
            day = p1;
            month = p2;
          }
          parsed = validateCalendarDate(yr, month, day);
        }
      }

      // 3. "15 Aug 1995", "15 August, 1995", "15-Aug-1995"
      if (!parsed) {
        m = trimmed.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+([A-Za-z]+)\.?[\s,/-]+(\d{4})$/);
        if (m) {
          var mNum = MONTH_MAP[m[2].toLowerCase()];
          if (!mNum) {
            return { ok: false, error: 'Unrecognized month name "' + m[2] + '".' };
          }
          parsed = validateCalendarDate(Number(m[3]), mNum, Number(m[1]));
        }
      }

      // 4. "Aug 15, 1995", "August 15 1995"
      if (!parsed) {
        m = trimmed.match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?[\s,]+(\d{4})$/);
        if (m) {
          var mNum2 = MONTH_MAP[m[1].toLowerCase()];
          if (!mNum2) {
            return { ok: false, error: 'Unrecognized month name "' + m[1] + '".' };
          }
          parsed = validateCalendarDate(Number(m[3]), mNum2, Number(m[2]));
        }
      }

      if (!parsed) {
        return { ok: false, error: 'Unrecognized date format. Use DD/MM/YYYY, YYYY-MM-DD, or 15 Aug 1995.' };
      }
    } else {
      return { ok: false, error: 'Please provide a valid date.' };
    }

    if (!parsed.ok) {
      return parsed;
    }

    // Optional strict future check relative to targetDate / maxDate / nowDate
    var limitInput = options.targetDate !== undefined ? options.targetDate : options.maxDate;
    if (limitInput !== undefined && limitInput !== null && limitInput !== '') {
      var limitParsed = parseFlexibleDate(limitInput, hint);
      if (limitParsed.ok && compareDates(parsed, limitParsed) > 0) {
        return { ok: false, error: 'Date cannot be later than the target date (' + limitParsed.iso + ').' };
      }
    } else if (options.strictFuture) {
      var refNow = options.nowDate instanceof Date && !Number.isNaN(options.nowDate.getTime())
        ? dateFromJsDate(options.nowDate)
        : dateFromJsDate(new Date());
      if (compareDates(parsed, refNow) > 0) {
        return { ok: false, error: 'Date of birth cannot be in the future.' };
      }
    }

    return parsed;
  }

  function formatUnit(count, singular, plural) {
    var n = Number(count);
    var p = plural || (singular + 's');
    return Math.abs(n) === 1 ? (n + ' ' + singular) : (n + ' ' + p);
  }

  function formatDurationBreakdown(input, maybeMonths, maybeDays, maybeOpts) {
    var parts;
    var opts;
    if (typeof input === 'number') {
      parts = { years: input, months: maybeMonths || 0, days: maybeDays || 0 };
      opts = maybeOpts || {};
    } else {
      parts = input || {};
      opts = maybeMonths || {};
    }

    var includeZero = Boolean(opts.includeZero);
    var includeTime = opts.includeTime !== undefined
      ? Boolean(opts.includeTime)
      : (parts.hours !== undefined || parts.minutes !== undefined || parts.seconds !== undefined);
    var separator = opts.separator !== undefined ? opts.separator : ', ';

    var specs = [
      { key: 'years', singular: 'year', plural: 'years' },
      { key: 'months', singular: 'month', plural: 'months' },
      { key: 'days', singular: 'day', plural: 'days' }
    ];

    if (includeTime) {
      specs.push(
        { key: 'hours', singular: 'hour', plural: 'hours' },
        { key: 'minutes', singular: 'minute', plural: 'minutes' },
        { key: 'seconds', singular: 'second', plural: 'seconds' }
      );
    }

    var chunks = [];
    for (var i = 0; i < specs.length; i += 1) {
      var spec = specs[i];
      if (parts[spec.key] === undefined || parts[spec.key] === null) continue;
      var val = Number(parts[spec.key]);
      if (!Number.isFinite(val)) continue;
      if (val !== 0 || includeZero) {
        chunks.push(formatUnit(val, spec.singular, spec.plural));
      }
    }

    if (chunks.length === 0) {
      return formatUnit(0, includeTime && parts.days === undefined ? 'second' : 'day', includeTime && parts.days === undefined ? 'seconds' : 'days');
    }

    return chunks.join(separator);
  }

  function diffCalendarDates(start, end) {
    var years = end.year - start.year;
    var months = end.month - start.month;
    var days = end.day - start.day;

    if (days < 0) {
      var borrowYear = end.year;
      var borrowMonth = end.month - 1;
      while (days < 0) {
        if (borrowMonth < 1) {
          borrowMonth = 12;
          borrowYear -= 1;
        }
        days += daysInMonth(borrowYear, borrowMonth);
        months -= 1;
        borrowMonth -= 1;
      }
    }

    if (months < 0) {
      years -= Math.ceil(Math.abs(months) / 12);
      months = ((months % 12) + 12) % 12;
    }

    return { years: years, months: months, days: days };
  }

  function parseTimeString(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') {
      return { hours: 0, minutes: 0, seconds: 0 };
    }
    var m = timeStr.trim().match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
    if (!m) {
      return { hours: 0, minutes: 0, seconds: 0 };
    }
    var h = Number(m[1]);
    var min = Number(m[2]);
    var s = m[3] ? Number(m[3]) : 0;
    if (h < 0 || h > 23 || min < 0 || min > 59 || s < 0 || s > 59) {
      return { hours: 0, minutes: 0, seconds: 0 };
    }
    return { hours: h, minutes: min, seconds: s };
  }

  function getWesternZodiac(month, day) {
    if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) {
      return { sign: 'Capricorn', symbol: '\u2651', element: 'Earth', dateRange: 'Dec 22 to Jan 19' };
    }
    if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) {
      return { sign: 'Aquarius', symbol: '\u2652', element: 'Air', dateRange: 'Jan 20 to Feb 18' };
    }
    if ((month === 2 && day >= 19) || (month === 3 && day <= 20)) {
      return { sign: 'Pisces', symbol: '\u2653', element: 'Water', dateRange: 'Feb 19 to Mar 20' };
    }
    if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) {
      return { sign: 'Aries', symbol: '\u2648', element: 'Fire', dateRange: 'Mar 21 to Apr 19' };
    }
    if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) {
      return { sign: 'Taurus', symbol: '\u2649', element: 'Earth', dateRange: 'Apr 20 to May 20' };
    }
    if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) {
      return { sign: 'Gemini', symbol: '\u264A', element: 'Air', dateRange: 'May 21 to Jun 20' };
    }
    if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) {
      return { sign: 'Cancer', symbol: '\u264B', element: 'Water', dateRange: 'Jun 21 to Jul 22' };
    }
    if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) {
      return { sign: 'Leo', symbol: '\u264C', element: 'Fire', dateRange: 'Jul 23 to Aug 22' };
    }
    if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) {
      return { sign: 'Virgo', symbol: '\u264D', element: 'Earth', dateRange: 'Aug 23 to Sep 22' };
    }
    if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) {
      return { sign: 'Libra', symbol: '\u264E', element: 'Air', dateRange: 'Sep 23 to Oct 22' };
    }
    if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) {
      return { sign: 'Scorpio', symbol: '\u264F', element: 'Water', dateRange: 'Oct 23 to Nov 21' };
    }
    return { sign: 'Sagittarius', symbol: '\u2650', element: 'Fire', dateRange: 'Nov 22 to Dec 21' };
  }

  function getChineseZodiac(year) {
    var animalIdx = (((year - 4) % 12) + 12) % 12;
    var stemIdx = (((year - 4) % 10) + 10) % 10;
    var elementIdx = Math.floor(stemIdx / 2);
    var animal = CHINESE_ANIMALS[animalIdx];
    var element = CHINESE_ELEMENTS[elementIdx];
    return {
      animal: animal,
      element: element,
      label: element + ' ' + animal
    };
  }

  function getBirthstone(month) {
    var stone = BIRTHSTONES[month];
    return {
      name: stone.name,
      month: MONTH_NAMES[month - 1],
      color: stone.color
    };
  }

  function getGeneration(year) {
    if (year <= 1927) return { name: 'Greatest Generation', range: '1901 to 1927' };
    if (year <= 1945) return { name: 'Silent Generation', range: '1928 to 1945' };
    if (year <= 1964) return { name: 'Baby Boomer', range: '1946 to 1964' };
    if (year <= 1980) return { name: 'Generation X', range: '1965 to 1980' };
    if (year <= 1996) return { name: 'Millennial', range: '1981 to 1996' };
    if (year <= 2012) return { name: 'Generation Z', range: '1997 to 2012' };
    if (year <= 2024) return { name: 'Generation Alpha', range: '2013 to 2024' };
    return { name: 'Generation Beta', range: '2025 onward' };
  }

  function getObservedBirthdayForYear(dob, year, leapMode) {
    if (dob.month === 2 && dob.day === 29 && !isLeapYear(year)) {
      if (leapMode === 'feb28') {
        return { year: year, month: 2, day: 28, iso: formatIso(year, 2, 28) };
      }
      return { year: year, month: 3, day: 1, iso: formatIso(year, 3, 1) };
    }
    return { year: year, month: dob.month, day: dob.day, iso: formatIso(year, dob.month, dob.day) };
  }

  function getHalfBirthdayForYear(dob, year) {
    var halfMonth = ((dob.month - 1 + 6) % 12) + 1;
    var maxDay = daysInMonth(year, halfMonth);
    var halfDay = Math.min(dob.day, maxDay);
    return {
      year: year,
      month: halfMonth,
      day: halfDay,
      iso: formatIso(year, halfMonth, halfDay)
    };
  }

  function computeNextBirthday(dob, target, targetClock, birthClock, leapMode) {
    var candidate = getObservedBirthdayForYear(dob, target.year, leapMode);
    var cmp = compareDates(candidate, target);
    var isToday = cmp === 0;
    var nextDate;
    var turningAge;

    if (cmp >= 0) {
      nextDate = candidate;
      turningAge = target.year - dob.year;
    } else {
      nextDate = getObservedBirthdayForYear(dob, target.year + 1, leapMode);
      turningAge = (target.year + 1) - dob.year;
    }

    var calendarDaysUntil = diffDaysUTC(target, nextDate);
    var targetMs = toUtcEpochMs(
      target.year, target.month, target.day,
      targetClock.hours, targetClock.minutes, targetClock.seconds
    );
    var nextMs = toUtcEpochMs(
      nextDate.year, nextDate.month, nextDate.day,
      birthClock.hours, birthClock.minutes, birthClock.seconds
    );

    var diffSec = Math.max(0, Math.floor((nextMs - targetMs) / 1000));
    var daysUntil = isToday ? 0 : Math.floor(diffSec / 86400);
    var remAfterDays = isToday ? 0 : (diffSec % 86400);
    var hoursUntil = Math.floor(remAfterDays / 3600);
    var minutesUntil = Math.floor((remAfterDays % 3600) / 60);
    var secondsUntil = remAfterDays % 60;

    return {
      iso: nextDate.iso,
      weekday: getWeekdayName(nextDate),
      daysUntil: daysUntil,
      calendarDaysUntil: calendarDaysUntil,
      hoursUntil: hoursUntil,
      minutesUntil: minutesUntil,
      secondsUntil: secondsUntil,
      turningAge: turningAge,
      isToday: isToday
    };
  }

  function computeMilestones(dob, target) {
    // Half Birthday (next upcoming or today)
    var halfCand = getHalfBirthdayForYear(dob, target.year);
    var nextHalf = compareDates(halfCand, target) >= 0
      ? halfCand
      : getHalfBirthdayForYear(dob, target.year + 1);
    var halfDiff = diffDaysUTC(target, nextHalf);

    var milestones = [
      {
        id: 'half-birthday',
        label: 'Half Birthday',
        iso: nextHalf.iso,
        weekday: getWeekdayName(nextHalf),
        daysFromTarget: halfDiff,
        daysRemaining: Math.max(0, halfDiff),
        reached: halfDiff <= 0
      }
    ];

    var dayTargets = [
      { id: '10000-days', label: '10,000 Days Old', days: 10000 },
      { id: '15000-days', label: '15,000 Days Old', days: 15000 },
      { id: '20000-days', label: '20,000 Days Old', days: 20000 },
      { id: '1b-seconds', label: '1 Billion Seconds Old', days: Math.floor(1000000000 / 86400) }
    ];

    for (var i = 0; i < dayTargets.length; i += 1) {
      var item = dayTargets[i];
      var mDate = addDaysToDate(dob, item.days);
      var diff = diffDaysUTC(target, mDate);
      milestones.push({
        id: item.id,
        label: item.label,
        iso: mDate.iso,
        weekday: getWeekdayName(mDate),
        daysFromTarget: diff,
        daysRemaining: Math.max(0, diff),
        reached: diff <= 0
      });
    }

    return milestones;
  }

  function computePlanetAges(totalDays) {
    var list = [];
    for (var i = 0; i < PLANET_ORBITS.length; i += 1) {
      var p = PLANET_ORBITS[i];
      var exactYears = totalDays / p.orbitalDays;
      var frac = exactYears - Math.floor(exactYears);
      var nextBirthdayDays = frac === 0 ? 0 : Math.ceil((1 - frac) * p.orbitalDays);
      list.push({
        planet: p.planet,
        orbitalDays: p.orbitalDays,
        years: Number(exactYears.toFixed(2)),
        nextBirthdayDays: nextBirthdayDays
      });
    }
    return list;
  }

  function computeLifeStats(totalDays, totalHours, totalMinutes) {
    return {
      heartbeats: Math.round(totalMinutes * 72),
      breaths: Math.round(totalMinutes * 16),
      sleepYears: Number((totalDays / (3 * 365.2425)).toFixed(2)),
      sleepHours: Math.round(totalHours / 3)
    };
  }

  function calculateAge(dobInput, targetInput, opts) {
    var options = opts || {};
    var orderHint = options.orderHint || 'dmy';
    var leapMode = options.leapMode === 'feb28' ? 'feb28' : 'mar1';
    var hasExplicitTarget = targetInput !== undefined && targetInput !== null && targetInput !== '';
    var hasNowDate = options.nowDate instanceof Date && !Number.isNaN(options.nowDate.getTime());
    var nowRef = hasNowDate ? options.nowDate : new Date();

    var dob = parseFlexibleDate(dobInput, orderHint);
    if (!dob.ok) {
      return { ok: false, error: dob.error };
    }

    var target = hasExplicitTarget
      ? parseFlexibleDate(targetInput, orderHint)
      : dateFromJsDate(nowRef);

    if (!target.ok) {
      return { ok: false, error: target.error };
    }

    if (compareDates(dob, target) > 0) {
      return { ok: false, error: 'Date of birth cannot be after the target date (' + target.iso + ').' };
    }

    var birthClock = parseTimeString(options.birthTime || '00:00');
    var targetClock;
    if (!hasExplicitTarget) {
      targetClock = {
        hours: nowRef.getHours(),
        minutes: nowRef.getMinutes(),
        seconds: nowRef.getSeconds()
      };
    } else if (hasNowDate && compareDates(target, dateFromJsDate(options.nowDate)) === 0) {
      targetClock = {
        hours: options.nowDate.getHours(),
        minutes: options.nowDate.getMinutes(),
        seconds: options.nowDate.getSeconds()
      };
    } else if (options.targetTime) {
      targetClock = parseTimeString(options.targetTime);
    } else {
      targetClock = { hours: 0, minutes: 0, seconds: 0 };
    }

    // Exact calendar age (target date relative to dob date)
    var cal = diffCalendarDates(dob, target);
    var totalDays = diffDaysUTC(dob, target);
    var totalMonths = cal.years * 12 + cal.months;
    var remainderMonthDays = cal.days;
    var totalWeeks = Math.floor(totalDays / 7);
    var remainderWeekDays = totalDays % 7;

    // Live clock calculation combining dates + birthTime + targetClock
    var dobTimestampMs = toUtcEpochMs(dob.year, dob.month, dob.day, birthClock.hours, birthClock.minutes, birthClock.seconds);
    var targetTimestampMs = toUtcEpochMs(target.year, target.month, target.day, targetClock.hours, targetClock.minutes, targetClock.seconds);
    var elapsedSeconds = Math.max(0, Math.floor((targetTimestampMs - dobTimestampMs) / 1000));

    var birthSecOfDay = birthClock.hours * 3600 + birthClock.minutes * 60 + birthClock.seconds;
    var targetSecOfDay = targetClock.hours * 3600 + targetClock.minutes * 60 + targetClock.seconds;

    var liveEndDate = target;
    var liveDayRemainderSec = targetSecOfDay - birthSecOfDay;
    if (liveDayRemainderSec < 0) {
      if (compareDates(dob, target) === 0) {
        liveDayRemainderSec = 0;
      } else {
        liveDayRemainderSec += 86400;
        liveEndDate = addDaysToDate(target, -1);
      }
    }

    var liveCal = compareDates(dob, liveEndDate) > 0
      ? { years: 0, months: 0, days: 0 }
      : diffCalendarDates(dob, liveEndDate);

    var liveHours = Math.floor(liveDayRemainderSec / 3600);
    var liveMinutes = Math.floor((liveDayRemainderSec % 3600) / 60);
    var liveSeconds = liveDayRemainderSec % 60;

    var totalHours = Math.floor(elapsedSeconds / 3600);
    var totalMinutes = Math.floor(elapsedSeconds / 60);
    var totalSeconds = elapsedSeconds;

    var weekdayBorn = getWeekdayName(dob);
    var nextBirthday = computeNextBirthday(dob, target, targetClock, birthClock, leapMode);
    var westernZodiac = getWesternZodiac(dob.month, dob.day);
    var chineseZodiac = getChineseZodiac(dob.year);
    var birthstone = getBirthstone(dob.month);
    var generation = getGeneration(dob.year);
    var koreanAge = {
      traditional: (target.year - dob.year) + 1,
      international: cal.years
    };
    var milestones = computeMilestones(dob, target);
    var planetAges = computePlanetAges(totalDays);
    var lifeStats = computeLifeStats(totalDays, totalHours, totalMinutes);

    return {
      ok: true,
      dob: dob,
      target: target,
      leapMode: leapMode,
      years: cal.years,
      months: cal.months,
      days: cal.days,
      totalMonths: totalMonths,
      remainderMonthDays: remainderMonthDays,
      totalWeeks: totalWeeks,
      remainderWeekDays: remainderWeekDays,
      totalDays: totalDays,
      totalHours: totalHours,
      totalMinutes: totalMinutes,
      totalSeconds: totalSeconds,
      liveYears: liveCal.years,
      liveMonths: liveCal.months,
      liveDays: liveCal.days,
      liveHours: liveHours,
      liveMinutes: liveMinutes,
      liveSeconds: liveSeconds,
      weekdayBorn: weekdayBorn,
      nextBirthday: nextBirthday,
      westernZodiac: westernZodiac,
      chineseZodiac: chineseZodiac,
      birthstone: birthstone,
      generation: generation,
      koreanAge: koreanAge,
      milestones: milestones,
      planetAges: planetAges,
      lifeStats: lifeStats,
      formattedAge: formatDurationBreakdown({ years: cal.years, months: cal.months, days: cal.days })
    };
  }

  function formatShareText(res) {
    if (!res || !res.ok) return '';
    var ageText = formatDurationBreakdown({ years: res.years, months: res.months, days: res.days });
    var daysText = res.totalDays.toLocaleString('en-US') + ' ' + (res.totalDays === 1 ? 'day' : 'days');
    var nextBdayText = res.nextBirthday.isToday
      ? 'Today (turning ' + res.nextBirthday.turningAge + ')'
      : res.nextBirthday.iso + ' (' + formatUnit(res.nextBirthday.daysUntil, 'day', 'days') + ')';
    return (
      'Age: ' + ageText + ' (' + daysText + ')' +
      ' | Born: ' + res.dob.iso + ' (' + res.weekdayBorn + ')' +
      ' | Next Birthday: ' + nextBdayText +
      ' | Zodiac: ' + res.westernZodiac.sign + ' / ' + res.chineseZodiac.label
    );
  }

  function calculateAgeDifference(dobAInput, dobBInput, opts) {
    var options = opts || {};
    var orderHint = options.orderHint || 'dmy';
    var a = parseFlexibleDate(dobAInput, orderHint);
    if (!a.ok) return { ok: false, error: 'Person A: ' + a.error };
    var b = parseFlexibleDate(dobBInput, orderHint);
    if (!b.ok) return { ok: false, error: 'Person B: ' + b.error };

    var cmp = compareDates(a, b);
    var earlier = cmp <= 0 ? a : b;
    var later = cmp <= 0 ? b : a;
    var cal = diffCalendarDates(earlier, later);
    var totalDays = diffDaysUTC(earlier, later);
    var totalWeeks = Math.floor(totalDays / 7);
    var remainderWeekDays = totalDays % 7;
    var totalMonths = cal.years * 12 + cal.months;
    var formattedDifference = formatDurationBreakdown(cal);

    var olderPerson = cmp === 0 ? 'equal' : (cmp < 0 ? 'A' : 'B');
    var olderLabel;
    if (cmp === 0) {
      olderLabel = 'Both dates of birth are identical (0 days apart).';
    } else if (cmp < 0) {
      olderLabel = 'Person A is older by ' + formattedDifference + '.';
    } else {
      olderLabel = 'Person B is older by ' + formattedDifference + '.';
    }

    return {
      ok: true,
      personA: a,
      personB: b,
      olderPerson: olderPerson,
      olderLabel: olderLabel,
      years: cal.years,
      months: cal.months,
      days: cal.days,
      totalDays: totalDays,
      totalWeeks: totalWeeks,
      remainderWeekDays: remainderWeekDays,
      totalMonths: totalMonths,
      remainderMonthDays: cal.days,
      formattedDifference: formattedDifference
    };
  }

  function calculateBirthYear(ageYears, refDateInput, birthdayPassed) {
    var age = Number(ageYears);
    if (!Number.isInteger(age) || age < 0 || age > 150) {
      return { ok: false, error: 'Please enter a valid age in whole years (0 to 150).' };
    }

    var ref = (refDateInput !== undefined && refDateInput !== null && refDateInput !== '')
      ? parseFlexibleDate(refDateInput, 'dmy')
      : dateFromJsDate(new Date());

    if (!ref.ok) {
      return { ok: false, error: ref.error };
    }

    var passed = birthdayPassed !== false;
    var yearIfPassed = ref.year - age;
    var yearIfNotPassed = ref.year - age - 1;
    var estimatedYear = passed ? yearIfPassed : yearIfNotPassed;

    var startIso;
    var endIso;
    if (passed) {
      var clampedEndDay = Math.min(ref.day, daysInMonth(yearIfPassed, ref.month));
      startIso = formatIso(yearIfPassed, 1, 1);
      endIso = formatIso(yearIfPassed, ref.month, clampedEndDay);
    } else {
      var clampedStartDay = Math.min(ref.day, daysInMonth(yearIfNotPassed, ref.month));
      var baseRefInBirthYear = {
        year: yearIfNotPassed,
        month: ref.month,
        day: clampedStartDay
      };
      var dayAfter = (ref.month === 12 && ref.day === 31)
        ? { year: yearIfNotPassed, month: 12, day: 31, iso: formatIso(yearIfNotPassed, 12, 31) }
        : addDaysToDate(baseRefInBirthYear, 1);
      startIso = dayAfter.iso;
      endIso = formatIso(yearIfNotPassed, 12, 31);
    }

    return {
      ok: true,
      ageYears: age,
      refDate: ref,
      birthdayPassed: passed,
      estimatedYear: estimatedYear,
      possibleYears: [yearIfNotPassed, yearIfPassed],
      window: {
        startIso: startIso,
        endIso: endIso
      },
      generation: getGeneration(estimatedYear),
      chineseZodiac: getChineseZodiac(estimatedYear)
    };
  }

  function buildBirthYearTable(refYear, startYear) {
    var currentYear = typeof refYear === 'number' && Number.isInteger(refYear)
      ? refYear
      : new Date().getFullYear();
    var firstYear = typeof startYear === 'number' && Number.isInteger(startYear)
      ? startYear
      : 1930;

    if (firstYear > currentYear) {
      return [];
    }

    var rows = [];
    for (var yr = firstYear; yr <= currentYear; yr += 1) {
      var age = currentYear - yr;
      rows.push({
        year: yr,
        age: age,
        ageLabel: formatUnit(age, 'year', 'years'),
        generation: getGeneration(yr).name,
        chineseZodiac: getChineseZodiac(yr).label
      });
    }
    return rows;
  }

  function getRetirementMilestones(birthYear) {
    var fraYears = 67;
    var fraMonths = 0;
    if (birthYear <= 1937) {
      fraYears = 65;
    } else if (birthYear <= 1942) {
      fraYears = 65;
      fraMonths = (birthYear - 1937) * 2;
    } else if (birthYear <= 1954) {
      fraYears = 66;
    } else if (birthYear <= 1959) {
      fraYears = 66;
      fraMonths = (birthYear - 1954) * 2;
    } else {
      fraYears = 67;
    }

    var fraLabel = fraMonths > 0
      ? (fraYears + ' yrs, ' + fraMonths + ' mos')
      : (fraYears + ' years');
    var rmdAge = birthYear <= 1950 ? 72 : (birthYear <= 1959 ? 73 : 75);

    return {
      adult18Year: birthYear + 18,
      milestone21Year: birthYear + 21,
      halfCentury50Year: birthYear + 50,
      earlyRetire62Year: birthYear + 62,
      medicare65Year: birthYear + 65,
      fraYears: fraYears,
      fraMonths: fraMonths,
      fraLabel: fraLabel,
      fraYear: birthYear + fraYears + (fraMonths >= 6 ? 1 : 0),
      fraExactWindow: fraMonths > 0 ? ((birthYear + fraYears) + ' to ' + (birthYear + fraYears + 1)) : String(birthYear + fraYears),
      rmdAge: rmdAge,
      rmdYear: birthYear + rmdAge
    };
  }

  function calculateAgeIfBornIn(birthYearInput, refDateInput, birthMonth) {
    var yr = Number(birthYearInput);
    var ref = (refDateInput !== undefined && refDateInput !== null && refDateInput !== '')
      ? parseFlexibleDate(refDateInput, 'dmy')
      : dateFromJsDate(new Date());

    if (!ref.ok) {
      return { ok: false, error: ref.error };
    }
    if (!Number.isInteger(yr) || yr < 1900 || yr > ref.year) {
      return { ok: false, error: 'Please enter a valid birth year between 1900 and ' + ref.year + '.' };
    }

    var olderAge = ref.year - yr;
    var youngerAge = Math.max(0, olderAge - 1);
    var ageRangeLabel = olderAge === 0
      ? '0 years old'
      : (youngerAge + ' or ' + olderAge + ' years old');

    var selectedMonth = null;
    if (birthMonth !== undefined && birthMonth !== null && birthMonth !== '' && birthMonth !== 'all') {
      var mNum = Number(birthMonth);
      if (Number.isInteger(mNum) && mNum >= 1 && mNum <= 12) {
        selectedMonth = mNum;
      }
    }

    var monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    var monthlyBreakdown = [];
    for (var m = 1; m <= 12; m += 1) {
      var sampleStart = { year: yr, month: m, day: 1 };
      var sampleEndDay = daysInMonth(yr, m);
      var sampleEnd = { year: yr, month: m, day: sampleEndDay };
      var maxInMonth = compareDates(sampleStart, ref) <= 0 ? calculateAge(sampleStart, ref) : null;
      var minInMonth = compareDates(sampleEnd, ref) <= 0 ? calculateAge(sampleEnd, ref) : null;

      var monthRangeText = 'Not born yet on ' + ref.iso;
      var status = 'upcoming';
      if (maxInMonth && maxInMonth.ok && minInMonth && minInMonth.ok) {
        monthRangeText = minInMonth.years === maxInMonth.years
          ? formatUnit(maxInMonth.years, 'year', 'years')
          : (minInMonth.years + ' or ' + maxInMonth.years + ' years');
        status = ref.month > m ? 'passed' : (ref.month < m ? 'later' : 'birthday-month');
      } else if (maxInMonth && maxInMonth.ok) {
        monthRangeText = formatUnit(maxInMonth.years, 'year', 'years');
        status = 'birthday-month';
      }

      monthlyBreakdown.push({
        month: m,
        monthName: monthNames[m - 1],
        ageText: monthRangeText,
        minAge: minInMonth && minInMonth.ok ? minInMonth.years : null,
        maxAge: maxInMonth && maxInMonth.ok ? maxInMonth.years : null,
        status: status
      });
    }

    var activeMonthEntry = selectedMonth ? monthlyBreakdown[selectedMonth - 1] : null;

    return {
      ok: true,
      birthYear: yr,
      refDate: ref,
      isLeapYear: isLeapYear(yr),
      youngerAge: youngerAge,
      olderAge: olderAge,
      ageRangeLabel: ageRangeLabel,
      turningYearAge: olderAge,
      selectedMonth: selectedMonth,
      selectedMonthName: activeMonthEntry ? activeMonthEntry.monthName : null,
      selectedMonthAgeText: activeMonthEntry ? activeMonthEntry.ageText : null,
      generation: getGeneration(yr),
      chineseZodiac: getChineseZodiac(yr),
      milestones: getRetirementMilestones(yr),
      monthlyBreakdown: monthlyBreakdown
    };
  }

  function subtractYearsFromDate(dateObj, years) {
    var targetYear = dateObj.year - years;
    var maxDay = daysInMonth(targetYear, dateObj.month);
    var day = Math.min(dateObj.day, maxDay);
    return {
      ok: true,
      year: targetYear,
      month: dateObj.month,
      day: day,
      iso: formatIso(targetYear, dateObj.month, day)
    };
  }

  function checkExamEligibility(dobInput, cutoffDateInput, minYears, maxYears, opts) {
    var options = opts || {};
    var orderHint = options.orderHint || 'dmy';
    var dob = parseFlexibleDate(dobInput, orderHint);
    if (!dob.ok) return { ok: false, error: 'DOB: ' + dob.error };

    var cutoff = parseFlexibleDate(cutoffDateInput, orderHint);
    if (!cutoff.ok) return { ok: false, error: 'Cutoff date: ' + cutoff.error };

    if (compareDates(dob, cutoff) > 0) {
      return { ok: false, error: 'Date of birth cannot be after the cutoff date.' };
    }

    var hasMin = minYears !== undefined && minYears !== null && minYears !== '';
    var hasMax = maxYears !== undefined && maxYears !== null && maxYears !== '';
    var minY = hasMin ? Number(minYears) : null;
    var maxY = hasMax ? Number(maxYears) : null;

    if (hasMin && (!Number.isFinite(minY) || minY < 0)) {
      return { ok: false, error: 'Minimum age must be a non-negative number.' };
    }
    if (hasMax && (!Number.isFinite(maxY) || maxY < 0)) {
      return { ok: false, error: 'Maximum age must be a non-negative number.' };
    }
    if (hasMin && hasMax && minY > maxY) {
      return { ok: false, error: 'Minimum age cannot exceed maximum age.' };
    }

    var ageOnCutoff = diffCalendarDates(dob, cutoff);
    var totalDaysOnCutoff = diffDaysUTC(dob, cutoff);

    var minLatestDob = hasMin ? subtractYearsFromDate(cutoff, minY) : null;
    var maxEarliestDob = hasMax ? subtractYearsFromDate(cutoff, maxY) : null;

    var status = 'eligible';
    var diffDays = 0;

    if (minLatestDob && compareDates(dob, minLatestDob) > 0) {
      status = 'under';
      diffDays = diffDaysUTC(minLatestDob, dob);
    } else if (maxEarliestDob && compareDates(dob, maxEarliestDob) < 0) {
      status = 'over';
      diffDays = diffDaysUTC(dob, maxEarliestDob);
    }

    return {
      ok: true,
      dob: dob,
      cutoffDate: cutoff,
      minYears: minY,
      maxYears: maxY,
      age: ageOnCutoff,
      formattedAge: formatDurationBreakdown(ageOnCutoff),
      totalDays: totalDaysOnCutoff,
      status: status,
      diffDays: diffDays,
      eligibleWindow: {
        earliestDob: maxEarliestDob ? maxEarliestDob.iso : null,
        latestDob: minLatestDob ? minLatestDob.iso : null
      }
    };
  }

  function calculatePetAge(speciesInput, yearsInput, monthsInput, sizeInput) {
    var species = String(speciesInput || 'dog').toLowerCase().trim();
    if (species !== 'dog' && species !== 'cat') {
      return { ok: false, error: 'Species must be "dog" or "cat".' };
    }

    var y = yearsInput !== undefined && yearsInput !== null && yearsInput !== '' ? Number(yearsInput) : 0;
    var m = monthsInput !== undefined && monthsInput !== null && monthsInput !== '' ? Number(monthsInput) : 0;
    if (!Number.isFinite(y) || y < 0 || !Number.isFinite(m) || m < 0) {
      return { ok: false, error: 'Pet age years and months must be non-negative numbers.' };
    }

    var totalMonths = Math.round(y * 12 + m);
    var normYears = Math.floor(totalMonths / 12);
    var normMonths = totalMonths % 12;
    var totalPetYears = totalMonths / 12;

    var size = String(sizeInput || 'medium').toLowerCase().trim();
    var validSizes = { small: 4, medium: 5, large: 6, giant: 7 };
    if (species === 'dog' && !validSizes[size]) {
      return { ok: false, error: 'Dog size must be small, medium, large, or giant.' };
    }
    if (species === 'cat') {
      size = 'standard';
    }

    var rateAfterTwo = species === 'cat' ? 4 : validSizes[size];
    var humanYears;
    if (totalPetYears <= 1) {
      humanYears = totalPetYears * 15;
    } else if (totalPetYears <= 2) {
      humanYears = 15 + (totalPetYears - 1) * 9;
    } else {
      humanYears = 24 + (totalPetYears - 2) * rateAfterTwo;
    }

    humanYears = Number(humanYears.toFixed(1));
    var roundedHumanYears = Math.round(humanYears);

    var lifeStage;
    if (species === 'cat') {
      if (totalPetYears < 1) lifeStage = 'Kitten';
      else if (totalPetYears < 7) lifeStage = 'Young Adult';
      else if (totalPetYears < 11) lifeStage = 'Mature Adult';
      else lifeStage = 'Senior';
    } else {
      var seniorCutoff = size === 'giant' ? 6 : 7;
      if (totalPetYears < 1) lifeStage = 'Puppy';
      else if (totalPetYears < 3) lifeStage = 'Young Adult';
      else if (totalPetYears < seniorCutoff) lifeStage = 'Mature Adult';
      else lifeStage = 'Senior';
    }

    return {
      ok: true,
      species: species,
      size: size,
      petYears: normYears,
      petMonths: normMonths,
      totalPetYears: Number(totalPetYears.toFixed(2)),
      humanYears: humanYears,
      roundedHumanYears: roundedHumanYears,
      lifeStage: lifeStage
    };
  }

  function stepTallyCounter(val, delta, min, max) {
    var current = Number(val);
    var step = delta === undefined || delta === null ? 1 : Number(delta);
    var lower = min === undefined || min === null ? -Infinity : Number(min);
    var upper = max === undefined || max === null ? Infinity : Number(max);

    if (!Number.isFinite(current) || !Number.isFinite(step)) {
      return { ok: false, error: 'Counter value and delta must be finite numbers.' };
    }
    if (Number.isNaN(lower) || Number.isNaN(upper) || lower > upper) {
      return { ok: false, error: 'Minimum bound cannot exceed maximum bound.' };
    }

    var rawNext = current + step;
    if (Math.abs(rawNext) < 1e12 && !Number.isInteger(rawNext)) {
      rawNext = Number(rawNext.toFixed(10));
    }

    var next = rawNext;
    var clamped = false;
    if (next < lower) {
      next = lower;
      clamped = true;
    } else if (next > upper) {
      next = upper;
      clamped = true;
    }

    var deltaApplied = next - current;
    if (Math.abs(deltaApplied) < 1e12 && !Number.isInteger(deltaApplied)) {
      deltaApplied = Number(deltaApplied.toFixed(10));
    }

    return {
      ok: true,
      value: next,
      previous: current,
      deltaApplied: deltaApplied,
      clamped: clamped,
      atMin: next <= lower,
      atMax: next >= upper
    };
  }

  return {
    isLeapYear: isLeapYear,
    daysInMonth: daysInMonth,
    parseFlexibleDate: parseFlexibleDate,
    formatUnit: formatUnit,
    formatDurationBreakdown: formatDurationBreakdown,
    calculateAge: calculateAge,
    formatShareText: formatShareText,
    calculateAgeDifference: calculateAgeDifference,
    calculateBirthYear: calculateBirthYear,
    buildBirthYearTable: buildBirthYearTable,
    calculateAgeIfBornIn: calculateAgeIfBornIn,
    checkExamEligibility: checkExamEligibility,
    calculatePetAge: calculatePetAge,
    stepTallyCounter: stepTallyCounter
  };
}));
