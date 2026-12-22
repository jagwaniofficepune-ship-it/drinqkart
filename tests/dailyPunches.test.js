import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyClockTimes, dailyOutCutoff, resolveDailyPunches } from '../src/systems/hr/utils/dailyPunches.js';

test('overview and daily clocks prefer both manual endpoints over the full API log', () => {
  const record = {
    punch_log: '08:52 -> 12:00 -> 18:00',
    manual_punches: { manual: { 1: '8:30 AM', 2: '5:30 PM' } },
  };
  const times = dailyClockTimes(record, '2026-12-22', 0);
  assert.equal(times.inTime, '08:30');
  assert.equal(times.outTime, '17:30');
  assert.equal(times.punches.length, 4);
});

test('one manual punch uses the second API time for OUT', () => {
  const record = { manual_punches: { manual: { 1: '08:30' } }, punch_log: '08:52 | 18:00' };
  assert.equal(dailyClockTimes(record, '2026-12-22', 0).outTime, '18:00');
});

test('odd count waits until cutoff and applies late-night restriction to manual OUT', () => {
  const record = { manual_punches: { 1: '08:30', 2: '23:59' }, punch_log: '08:52 | 18:00' };
  const date = '2026-12-22';
  assert.equal(dailyClockTimes(record, date, dailyOutCutoff(date) - 1).outTime, null);
  assert.equal(dailyClockTimes(record, date, dailyOutCutoff(date)).outTime, '23:00');
});

const resolve = (manual, api, punch_log = '') =>
  resolveDailyPunches({ manual_punches: { manual, api }, punch_log });

test('pending OUT closes at 23:30 IST, regardless of browser time zone', () => {
  assert.equal(dailyOutCutoff('2026-12-22'), Date.parse('2026-12-22T18:00:00Z'));
});

test('manual OUT wins over a later API punch without dropping that event', () => {
  const result = resolve(['08:30', '17:30'], ['08:52', '12:00', '18:00']);
  assert.equal(result.first, '08:30');
  assert.equal(result.last, '17:30');
  assert.equal(result.punches.length, 4);
});

test('first manual replaces first API even when their times differ', () => {
  const result = resolve(['09:15'], ['8:52 AM']);
  assert.deepEqual(result.punches, ['09:15']);
  assert.equal(result.last, undefined);
  assert.deepEqual(result.api, ['08:52']);
});

test('one manual punch leaves the final later API punch available for OUT', () => {
  const result = resolve(['8:30 AM'], ['7:10 PM', '08:52']);
  assert.deepEqual(result.punches, ['08:30', '19:10']);
  assert.equal(result.last, '19:10');
});

test('second manual takes OUT priority even when API punched later', () => {
  const result = resolve(['18:00', '08:30'], ['09:00', '12:00', '20:00']);
  assert.equal(result.first, '08:30');
  assert.equal(result.last, '18:00');
  assert.equal(result.punches.length, 4);
  assert.deepEqual(result.api, ['09:00', '12:00', '20:00']);
});

test('matching later times count separately', () => {
  assert.deepEqual(resolve(['09:00', '17:00'], ['09:00', '17:00']).punches,
    ['09:00', '17:00', '17:00']);
});

test('apply 06:00 through 23:59 before selecting the first pair', () => {
  assert.deepEqual(resolve(['00:00', '05:59'], [], '05:15 | 06:00 | 11:59 PM').punches,
    ['06:00', '23:59']);
  assert.deepEqual(resolve(['05:59', '06:05'], ['06:01']).punches, ['06:05']);
});

test('full biometric log includes sixth punch without recounting numbered API fields', () => {
  const result = resolve(['08:00'], ['09:00','10:00','11:00','12:00','13:00'],
    '09:00 -> 10:00 -> 11:00 -> 12:00 -> 13:00 -> 18:30');
  assert.equal(result.punches.length, 6);
  assert.equal(result.last, '18:30');
});

test('legacy manual fields and empty drafts preserve API data', () => {
  const record = { manual_punches: { 1: '08:00', 2: '17:00', is_manual: true }, punch_log: '09:00 | 18:00' };
  assert.deepEqual(resolveDailyPunches(record).punches, ['08:00', '18:00', '17:00']);
  assert.deepEqual(resolveDailyPunches(record, {}).punches, ['09:00', '18:00']);
  assert.deepEqual(resolveDailyPunches({}).punches, []);
});
