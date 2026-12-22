import test from 'node:test'
import assert from 'node:assert/strict'
import { filterAttendanceByStatus } from '../src/systems/hr/utils/attendanceEmployees.js'

const rows = [
  { id: '3013', isRemaining: true },
  { id: '002', isRemaining: true },
  { id: '003' },
  { id: '004', isRemaining: true },
  { id: '005', isRemaining: true },
]
const statuses = {
  '2026-12-22': { '3013': 'Present', '002': 'Half Day', '003': 'Late', '004': 'Absent', '005': 'Weekly Off' },
  '2026-12-23': { '3013': 'Late', '002': 'On Leave', '003': 'Present', '004': 'Present', '005': 'Holiday' },
}
const lookup = (id, date) => ({ status: statuses[date][id] })
const ids = (filter, dates = ['2026-12-22']) =>
  filterAttendanceByStatus(rows, filter, dates, lookup).map(row => row.id)

test('employees from the HR list use the status shown for the selected date', () => {
  assert.deepEqual(ids('Present'), ['3013', '003'])
  assert.deepEqual(ids('Late'), ['003'])
  assert.deepEqual(ids('Half Day'), ['002'])
  assert.deepEqual(ids('Absent'), ['004'])
  assert.deepEqual(ids('Late', ['2026-12-23']), ['3013'])
  assert.deepEqual(ids('Absent', ['2026-12-23']), [])
})

test('calendar matches any displayed date and returns each employee once', () => {
  assert.deepEqual(ids('Present', Object.keys(statuses)), ['3013', '003', '004'])
  assert.deepEqual(ids('Late', Object.keys(statuses)), ['3013', '003'])
})

test('All Statuses preserves the existing list and other filters', () => {
  const subset = rows.slice(1, 3)
  assert.equal(filterAttendanceByStatus(subset, 'ALL', [], lookup), subset)
})
