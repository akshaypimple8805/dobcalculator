import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import DOBCalcEngine from '../assets/js/dob-engine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const enginePath = path.resolve(__dirname, '../assets/js/dob-engine.js');

function assertNoForbiddenDashes(value, context = 'output') {
  if (typeof value === 'string') {
    assert.ok(!value.includes('\u2014'), `Found em-dash in ${context}: ${value}`);
    assert.ok(!value.includes('--'), `Found double hyphen in ${context}: ${value}`);
  } else if (Array.isArray(value)) {
    for (const item of value) assertNoForbiddenDashes(item, context);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) assertNoForbiddenDashes(v, context);
  }
}

test('UMD export works in browser window global as well as Node CJS', () => {
  const code = fs.readFileSync(enginePath, 'utf8');
  const sandbox = { globalThis: {} };
  sandbox.window = sandbox.globalThis;
  vm.runInNewContext(code, sandbox);
  assert.equal(typeof sandbox.globalThis.DOBCalcEngine.calculateAge, 'function');
  assert.equal(typeof DOBCalcEngine.calculateAge, 'function');
});

test('parseFlexibleDate handles ISO, DMY/MDY hints, unambiguous auto-detection, and named months', () => {
  assert.deepEqual(DOBCalcEngine.parseFlexibleDate('1995-08-15'), {
    ok: true, year: 1995, month: 8, day: 15, iso: '1995-08-15'
  });
  assert.deepEqual(DOBCalcEngine.parseFlexibleDate('1995/08/15'), {
    ok: true, year: 1995, month: 8, day: 15, iso: '1995-08-15'
  });
  assert.deepEqual(DOBCalcEngine.parseFlexibleDate('15/08/1995', 'dmy'), {
    ok: true, year: 1995, month: 8, day: 15, iso: '1995-08-15'
  });
  assert.deepEqual(DOBCalcEngine.parseFlexibleDate('15-08-1995', 'dmy'), {
    ok: true, year: 1995, month: 8, day: 15, iso: '1995-08-15'
  });
  // Unambiguous auto-detection overrides orderHint when day > 12
  assert.deepEqual(DOBCalcEngine.parseFlexibleDate('15/08/1995', 'mdy'), {
    ok: true, year: 1995, month: 8, day: 15, iso: '1995-08-15'
  });
  assert.deepEqual(DOBCalcEngine.parseFlexibleDate('08/15/1995', 'dmy'), {
    ok: true, year: 1995, month: 8, day: 15, iso: '1995-08-15'
  });
  // Ambiguous <= 12 respects orderHint
  assert.equal(DOBCalcEngine.parseFlexibleDate('05/06/1995', 'dmy').iso, '1995-06-05');
  assert.equal(DOBCalcEngine.parseFlexibleDate('05/06/1995', 'mdy').iso, '1995-05-06');

  // Named months
  assert.equal(DOBCalcEngine.parseFlexibleDate('15 Aug 1995').iso, '1995-08-15');
  assert.equal(DOBCalcEngine.parseFlexibleDate('Aug 15, 1995').iso, '1995-08-15');
  assert.equal(DOBCalcEngine.parseFlexibleDate('Sept 5, 2001').iso, '2001-09-05');
  assert.equal(DOBCalcEngine.parseFlexibleDate('15th August 1995').iso, '1995-08-15');
});

test('parseFlexibleDate validates leap years, calendar bounds, and strict future checks', () => {
  assert.equal(DOBCalcEngine.parseFlexibleDate('2000-02-29').ok, true);
  assert.equal(DOBCalcEngine.parseFlexibleDate('2024-02-29').ok, true);

  const r1 = DOBCalcEngine.parseFlexibleDate('2025-02-29');
  assert.equal(r1.ok, false);
  assertNoForbiddenDashes(r1);

  assert.equal(DOBCalcEngine.parseFlexibleDate('1900-02-29').ok, false);
  assert.equal(DOBCalcEngine.parseFlexibleDate('2000-02-30').ok, false);
  assert.equal(DOBCalcEngine.parseFlexibleDate('1995-04-31').ok, false);
  assert.equal(DOBCalcEngine.parseFlexibleDate('1995-13-01').ok, false);
  assert.equal(DOBCalcEngine.parseFlexibleDate('').ok, false);

  const futureCheck = DOBCalcEngine.parseFlexibleDate('2027-01-01', 'dmy', { targetDate: '2026-12-16' });
  assert.equal(futureCheck.ok, false);
  assertNoForbiddenDashes(futureCheck);

  const strictNowCheck = DOBCalcEngine.parseFlexibleDate('2026-12-17', 'dmy', {
    strictFuture: true,
    nowDate: new Date(2026, 11, 16)
  });
  assert.equal(strictNowCheck.ok, false);
});

test('formatUnit and formatDurationBreakdown enforce strict singular/plural grammar', () => {
  assert.equal(DOBCalcEngine.formatUnit(1, 'day', 'days'), '1 day');
  assert.equal(DOBCalcEngine.formatUnit(2, 'day', 'days'), '2 days');
  assert.equal(DOBCalcEngine.formatUnit(1, 'month', 'months'), '1 month');
  assert.equal(DOBCalcEngine.formatUnit(0, 'day', 'days'), '0 days');

  assert.equal(
    DOBCalcEngine.formatDurationBreakdown({ years: 31, months: 4, days: 1 }),
    '31 years, 4 months, 1 day'
  );
  assert.equal(
    DOBCalcEngine.formatDurationBreakdown({ years: 1, months: 1, days: 1 }),
    '1 year, 1 month, 1 day'
  );
  assert.equal(
    DOBCalcEngine.formatDurationBreakdown({ years: 0, months: 0, days: 0 }),
    '0 days'
  );
  assert.equal(
    DOBCalcEngine.formatDurationBreakdown({ years: 2, months: 0, days: 1 }, { includeZero: true }),
    '2 years, 0 months, 1 day'
  );
});

test('calculateAge matches verified benchmark 1995-08-15 on 2026-12-16', () => {
  const res = DOBCalcEngine.calculateAge('1995-08-15', '2026-12-16');
  assert.equal(res.ok, true);
  assert.equal(res.years, 31);
  assert.equal(res.months, 4);
  assert.equal(res.days, 1);
  assert.equal(res.totalDays, 11446);
  assert.equal(res.totalMonths, 376);
  assert.equal(res.remainderMonthDays, 1);
  assert.equal(res.totalWeeks, 1635);
  assert.equal(res.remainderWeekDays, 1);
  assert.equal(res.weekdayBorn, 'Tuesday');
  assert.equal(res.totalHours, 11446 * 24);
  assert.equal(res.totalMinutes, 11446 * 1440);
  assert.equal(res.totalSeconds, 11446 * 86400);

  // Live clock at midnight default
  assert.equal(res.liveYears, 31);
  assert.equal(res.liveMonths, 4);
  assert.equal(res.liveDays, 1);
  assert.equal(res.liveHours, 0);
  assert.equal(res.liveMinutes, 0);
  assert.equal(res.liveSeconds, 0);

  // Next birthday
  assert.equal(res.nextBirthday.iso, '2027-08-15');
  assert.equal(res.nextBirthday.weekday, 'Sunday');
  assert.equal(res.nextBirthday.daysUntil, 242);
  assert.equal(res.nextBirthday.turningAge, 32);
  assert.equal(res.nextBirthday.isToday, false);

  // Cultural & enriched insights
  assert.equal(res.westernZodiac.sign, 'Leo');
  assert.equal(res.chineseZodiac.animal, 'Pig');
  assert.equal(res.chineseZodiac.element, 'Wood');
  assert.equal(res.birthstone.name, 'Peridot');
  assert.equal(res.generation.name, 'Millennial');
  assert.equal(res.koreanAge.traditional, 32);
  assert.equal(res.koreanAge.international, 31);

  const milestoneLabels = res.milestones.map((m) => m.label);
  assert.deepEqual(milestoneLabels, [
    'Half Birthday',
    '10,000 Days Old',
    '15,000 Days Old',
    '20,000 Days Old',
    '1 Billion Seconds Old'
  ]);
  const tenK = res.milestones.find((m) => m.label === '10,000 Days Old');
  assert.equal(tenK.reached, true);
  assert.equal(tenK.iso, '2022-12-31');

  const planets = res.planetAges.map((p) => p.planet);
  assert.deepEqual(planets, ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']);
  assert.ok(res.planetAges[0].years > 120);

  assert.ok(res.lifeStats.heartbeats > 1000000000);
  assert.ok(res.lifeStats.breaths > 200000000);
  assert.ok(res.lifeStats.sleepYears > 10);

  const share = DOBCalcEngine.formatShareText(res);
  assert.ok(share.includes('31 years, 4 months, 1 day'));
  assert.ok(share.includes('Tuesday'));
  assertNoForbiddenDashes(res);
  assertNoForbiddenDashes(share);
});

test('calculateAge matches verified leap-year benchmark 2000-02-29 on 2026-12-16 (no Omni off-by-1 bug)', () => {
  const resMar1 = DOBCalcEngine.calculateAge('2000-02-29', '2026-12-16', { leapMode: 'mar1' });
  assert.equal(resMar1.ok, true);
  assert.equal(resMar1.years, 26);
  assert.equal(resMar1.months, 9);
  assert.equal(resMar1.days, 17);
  assert.equal(resMar1.totalDays, 9787);
  assert.equal(resMar1.nextBirthday.iso, '2027-03-01');
  assert.equal(resMar1.nextBirthday.daysUntil, 75);
  assert.equal(resMar1.nextBirthday.turningAge, 27);
  assert.equal(resMar1.nextBirthday.isToday, false);

  const resFeb28 = DOBCalcEngine.calculateAge('2000-02-29', '2026-12-16', { leapMode: 'feb28' });
  assert.equal(resFeb28.ok, true);
  assert.equal(resFeb28.years, 26);
  assert.equal(resFeb28.months, 9);
  assert.equal(resFeb28.days, 17);
  assert.equal(resFeb28.totalDays, 9787);
  assert.equal(resFeb28.nextBirthday.iso, '2027-02-28');
  assert.equal(resFeb28.nextBirthday.daysUntil, 74);
  assert.equal(resFeb28.nextBirthday.turningAge, 27);
});

test('calculateAge handles birthTime + live nowDate clock and birthday-today edge cases', () => {
  const afterBirthTime = DOBCalcEngine.calculateAge('1995-08-15', '2026-12-16', {
    birthTime: '08:15',
    nowDate: new Date(2026, 11, 16, 10, 45, 30)
  });
  assert.equal(afterBirthTime.liveYears, 31);
  assert.equal(afterBirthTime.liveMonths, 4);
  assert.equal(afterBirthTime.liveDays, 1);
  assert.equal(afterBirthTime.liveHours, 2);
  assert.equal(afterBirthTime.liveMinutes, 30);
  assert.equal(afterBirthTime.liveSeconds, 30);

  const beforeBirthTime = DOBCalcEngine.calculateAge('1995-08-15', '2026-12-16', {
    birthTime: '22:00',
    nowDate: new Date(2026, 11, 16, 10, 15, 20)
  });
  assert.equal(beforeBirthTime.liveYears, 31);
  assert.equal(beforeBirthTime.liveMonths, 4);
  assert.equal(beforeBirthTime.liveDays, 0);
  assert.equal(beforeBirthTime.liveHours, 12);
  assert.equal(beforeBirthTime.liveMinutes, 15);
  assert.equal(beforeBirthTime.liveSeconds, 20);

  const bdayToday = DOBCalcEngine.calculateAge('2000-02-29', '2027-03-01', { leapMode: 'mar1' });
  assert.equal(bdayToday.nextBirthday.isToday, true);
  assert.equal(bdayToday.nextBirthday.daysUntil, 0);
  assert.equal(bdayToday.nextBirthday.turningAge, 27);

  const invalidDob = DOBCalcEngine.calculateAge('2027-01-01', '2026-12-16');
  assert.equal(invalidDob.ok, false);
  assertNoForbiddenDashes(invalidDob);
});

test('calculateAgeDifference computes exact gap and olderLabel', () => {
  const diff = DOBCalcEngine.calculateAgeDifference('1995-08-15', '2000-02-29');
  assert.equal(diff.ok, true);
  assert.equal(diff.olderPerson, 'A');
  assert.equal(diff.years, 4);
  assert.equal(diff.months, 6);
  assert.equal(diff.days, 14);
  assert.equal(diff.totalDays, 1659);
  assert.ok(diff.olderLabel.includes('Person A is older by 4 years, 6 months, 14 days'));

  const reverseDiff = DOBCalcEngine.calculateAgeDifference('2000-02-29', '1995-08-15');
  assert.equal(reverseDiff.olderPerson, 'B');
  assert.equal(reverseDiff.totalDays, 1659);

  const same = DOBCalcEngine.calculateAgeDifference('1995-08-15', '15/08/1995');
  assert.equal(same.olderPerson, 'equal');
  assert.equal(same.totalDays, 0);
  assertNoForbiddenDashes(diff);
});

test('calculateBirthYear and buildBirthYearTable work accurately', () => {
  const passed = DOBCalcEngine.calculateBirthYear(31, '2026-12-16', true);
  assert.equal(passed.ok, true);
  assert.equal(passed.estimatedYear, 1995);
  assert.deepEqual(passed.window, { startIso: '1995-01-01', endIso: '1995-12-16' });
  assert.equal(passed.generation.name, 'Millennial');

  const notPassed = DOBCalcEngine.calculateBirthYear(31, '2026-08-01', false);
  assert.equal(notPassed.ok, true);
  assert.equal(notPassed.estimatedYear, 1994);
  assert.deepEqual(notPassed.window, { startIso: '1994-08-02', endIso: '1994-12-31' });

  const table = DOBCalcEngine.buildBirthYearTable(2026, 1930);
  assert.equal(table.length, 97);
  assert.equal(table[0].year, 1930);
  assert.equal(table[0].age, 96);
  const row1995 = table.find((r) => r.year === 1995);
  assert.equal(row1995.age, 31);
  assert.equal(row1995.generation, 'Millennial');
  assert.equal(row1995.chineseZodiac, 'Wood Pig');
  assertNoForbiddenDashes(table);
});

test('checkExamEligibility enforces exact cutoff age and boundary diffDays', () => {
  const eligible = DOBCalcEngine.checkExamEligibility('2000-08-01', '2026-08-01', 21, 32);
  assert.equal(eligible.ok, true);
  assert.equal(eligible.status, 'eligible');
  assert.equal(eligible.diffDays, 0);
  assert.equal(eligible.age.years, 26);

  const under = DOBCalcEngine.checkExamEligibility('2005-08-02', '2026-08-01', 21, 32);
  assert.equal(under.ok, true);
  assert.equal(under.status, 'under');
  assert.equal(under.diffDays, 1);

  const over = DOBCalcEngine.checkExamEligibility('1994-07-31', '2026-08-01', 21, 32);
  assert.equal(over.ok, true);
  assert.equal(over.status, 'over');
  assert.equal(over.diffDays, 1);

  const exactMax = DOBCalcEngine.checkExamEligibility('1994-08-01', '2026-08-01', 21, 32);
  assert.equal(exactMax.ok, true);
  assert.equal(exactMax.status, 'eligible');
  assert.equal(exactMax.diffDays, 0);
  assertNoForbiddenDashes(eligible);
});

test('calculatePetAge computes AVMA/AAHA weighted human years and life stages', () => {
  const smallDog5 = DOBCalcEngine.calculatePetAge('dog', 5, 0, 'small');
  assert.equal(smallDog5.ok, true);
  assert.equal(smallDog5.humanYears, 36);
  assert.equal(smallDog5.lifeStage, 'Mature Adult');

  const giantDog5 = DOBCalcEngine.calculatePetAge('dog', 5, 0, 'giant');
  assert.equal(giantDog5.ok, true);
  assert.equal(giantDog5.humanYears, 45);

  const puppy6m = DOBCalcEngine.calculatePetAge('dog', 0, 6, 'medium');
  assert.equal(puppy6m.humanYears, 7.5);
  assert.equal(puppy6m.lifeStage, 'Puppy');

  const cat2 = DOBCalcEngine.calculatePetAge('cat', 2, 0);
  assert.equal(cat2.humanYears, 24);
  assert.equal(cat2.lifeStage, 'Young Adult');

  const cat12 = DOBCalcEngine.calculatePetAge('cat', 12, 0);
  assert.equal(cat12.humanYears, 64);
  assert.equal(cat12.lifeStage, 'Senior');

  assert.equal(DOBCalcEngine.calculatePetAge('bird', 2, 0).ok, false);
  assertNoForbiddenDashes(smallDog5);
});

test('stepTallyCounter handles stepping, bounds clamping, and floating steps cleanly', () => {
  const inc = DOBCalcEngine.stepTallyCounter(0, 1, 0, 10);
  assert.deepEqual(inc, {
    ok: true, value: 1, previous: 0, deltaApplied: 1, clamped: false, atMin: false, atMax: false
  });

  const clampHigh = DOBCalcEngine.stepTallyCounter(9, 5, 0, 10);
  assert.equal(clampHigh.value, 10);
  assert.equal(clampHigh.clamped, true);
  assert.equal(clampHigh.atMax, true);
  assert.equal(clampHigh.deltaApplied, 1);

  const clampLow = DOBCalcEngine.stepTallyCounter(1, -5, 0, 10);
  assert.equal(clampLow.value, 0);
  assert.equal(clampLow.clamped, true);
  assert.equal(clampLow.atMin, true);

  const floatStep = DOBCalcEngine.stepTallyCounter(0.1, 0.2);
  assert.equal(floatStep.value, 0.3);

  assert.equal(DOBCalcEngine.stepTallyCounter(5, 1, 10, 2).ok, false);
});

test('calculateAgeIfBornIn computes exact age range, monthly grid, and SSA/RMD milestones', () => {
  const born1972 = DOBCalcEngine.calculateAgeIfBornIn(1972, '2026-12-18');
  assert.equal(born1972.ok, true);
  assert.equal(born1972.youngerAge, 53);
  assert.equal(born1972.olderAge, 54);
  assert.equal(born1972.ageRangeLabel, '53 or 54 years old');
  assert.equal(born1972.isLeapYear, true);
  assert.equal(born1972.generation.name, 'Generation X');
  assert.equal(born1972.chineseZodiac.label, 'Water Rat');
  assert.equal(born1972.milestones.earlyRetire62Year, 2034);
  assert.equal(born1972.milestones.medicare65Year, 2037);
  assert.equal(born1972.milestones.fraYears, 67);
  assert.equal(born1972.milestones.rmdAge, 75);
  assert.equal(born1972.milestones.rmdYear, 2047);
  assert.equal(born1972.monthlyBreakdown.length, 12);
  assert.equal(born1972.monthlyBreakdown[0].ageText, '54 years');
  assert.equal(born1972.monthlyBreakdown[11].ageText, '53 or 54 years');

  const born1955 = DOBCalcEngine.calculateAgeIfBornIn(1955, '2026-12-18', 5);
  assert.equal(born1955.ok, true);
  assert.equal(born1955.selectedMonthName, 'May');
  assert.equal(born1955.selectedMonthAgeText, '71 years');
  assert.equal(born1955.milestones.fraLabel, '66 yrs, 2 mos');
  assert.equal(born1955.milestones.rmdAge, 73);

  const born2005 = DOBCalcEngine.calculateAgeIfBornIn(2005, '2026-12-18');
  assert.equal(born2005.ageRangeLabel, '20 or 21 years old');
  assert.equal(born2005.generation.name, 'Generation Z');

  assert.equal(DOBCalcEngine.calculateAgeIfBornIn(1899, '2026-12-18').ok, false);
  assert.equal(DOBCalcEngine.calculateAgeIfBornIn(2028, '2026-12-18').ok, false);
  assertNoForbiddenDashes(born1972);
  assertNoForbiddenDashes(born1955);
});
