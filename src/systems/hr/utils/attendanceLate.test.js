import test from 'node:test';
import assert from 'node:assert/strict';
import { effectiveLate, shiftLate, workedStatus } from './attendanceLate.js';

test('ten minutes are inclusive for default and rostered starts', () => {
  for (const [punch, start, minutes] of [
    ['10:00', undefined, 0], ['10:09', undefined, 0], ['10:10:59', undefined, 0],
    ['10:11', undefined, 1], ['10:37', '10:00', 27], ['2:40 PM', '14:30', 0], ['2:41 PM', '14:30', 1],
    ['2026-12-23T04:40:00Z', '10:00', 0],
  ]) {
    const actual = shiftLate({late_minute: 30}, punch, start);
    assert.equal(actual, minutes);
    assert.equal(workedStatus('Late', actual), minutes ? 'Late' : 'Present');
  }
});

test('blank or zero Late clears stale L even after grace', () => {
  for (const late_minute of [null, '', ' ', '-', 0, '0']) {
    assert.equal(workedStatus('L', shiftLate({late_minute}, '10:25')), 'Present');
  }
  assert.equal(effectiveLate({late_minute: '11'}), 11);
  assert.equal(shiftLate({}, '10:11'), 1);
});

test('saved minutes are not reduced twice and old gross values use the actual shift', () => {
  for (const minutes of [1, 10, 27]) {
    assert.equal(effectiveLate({late_minute: minutes}), minutes);
    assert.equal(workedStatus('Present', minutes), 'Late');
  }
  for (const late_minute of [27, 37]) {
    assert.equal(shiftLate({late_minute}, '09:07', '08:30'), 27);
  }
  assert.equal(shiftLate({late_minute: 10}, '10:10', '10:00'), 0);
});

test('other attendance statuses are preserved', () => {
  for (const status of ['Half Day', 'On Leave', 'Weekly Off', 'Absent', 'Holiday']) {
    assert.equal(workedStatus(status, 0), status);
    assert.equal(workedStatus(status, 15), status);
  }
});
