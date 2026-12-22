import test from 'node:test'
import assert from 'node:assert/strict'
import {
  attendanceId, attendanceName, indexAttendanceEmployees, fetchEmployeeAttendance,
} from '../src/systems/hr/utils/attendanceEmployees.js'

test('only the HR employee ID and Aadhaar name are used', () => {
  const directory = indexAttendanceEmployees([
    { employee_id: ' 0012 ', name_as_per_aadhar: 'First', user_name: 'Login' },
    { employee_id: 12, name_as_per_aadhar: ' Second ' },
    { employee_id: '12A', name_as_per_aadhar: 'Third' },
    { id: 1003, user_name: 'Account', name_as_per_aadhar: 'Unrelated' },
  ])
  assert.equal(attendanceName(directory, '0012'), 'First')
  assert.equal(attendanceName(directory, '12'), 'Second')
  assert.equal(attendanceName(directory, '12A'), 'Third')
  assert.equal(attendanceName(directory, 1003), 'Unknown Employee (1003)')
  assert.equal(attendanceId(0), '0')
})

test('empty, duplicate and unnamed records do not assign the wrong name', () => {
  const directory = indexAttendanceEmployees([
    { employee_id: '1', name_as_per_aadhar: 'One' },
    { employee_id: 1, name_as_per_aadhar: 'Another' },
    { employee_id: '2', user_name: 'Login', name_as_per_aadhar: ' ' },
  ])
  assert.equal(attendanceName(directory, 1), 'Unknown Employee (1)')
  assert.equal(attendanceName(directory, 2), 'Unknown Employee (2)')
  assert.equal(attendanceName(directory, null), 'Unknown Employee')
})

test('attendance requests are scoped to the exact ID and month, never a name', () => {
  const calls = []
  const query = {}
  for (const method of ['from', 'select', 'eq', 'gte', 'lte']) {
    query[method] = (...args) => { calls.push([method, ...args]); return query }
  }
  fetchEmployeeAttendance(query, ' 0012 ', '2026-12-01', '2026-12-31')
  assert.deepEqual(calls, [
    ['from', 'hr_attendance'], ['select', '*'], ['eq', 'employee_id', '0012'],
    ['gte', 'attendance_date', '2026-12-01'], ['lte', 'attendance_date', '2026-12-31'],
  ])
})

test('no attendance query can run without a valid employee ID', () => {
  for (const id of [undefined, null, '', ' ', 'N/A', '?']) {
    assert.throws(() => fetchEmployeeAttendance({}, id), /missing employee ID/)
  }
})
