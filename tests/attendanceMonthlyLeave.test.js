import test from 'node:test'
import assert from 'node:assert/strict'
import { isLeavePayable, isLossOfPay } from '../src/systems/hr/utils/leavePayable.js'
import { indexApprovedLeaves, resolveMonthlyAbsences, monthlyPayableDays } from '../src/systems/hr/utils/monthlyLeave.js'

const leave = {
  employee_id: '107', status: 'Approved', is_payable: 'Payable',
  from_date: '2026-11-21', to_date: '2026-11-22'
}

test('paid leave replaces one absence without double counting a weekly off or duplicate approval', () => {
  const dates = [4, 21, 23, 24, 25, 26, 27, 28].map(day => '2026-11-' + String(day).padStart(2, '0'))
  const approved = indexApprovedLeaves([leave, leave])
  const result = resolveMonthlyAbsences(dates, approved.get('107'))
  assert.equal(result.absentDays, 7)
  assert.equal(monthlyPayableDays({ presentDays: 18, weeklyOffDays: 4, ...result }), 23)
})

test('LP and Loss of Pay override a payable flag', () => {
  for (const label of ['LP', ' loss of PAY ', 'lp']) {
    assert.equal(isLossOfPay(label), true)
    assert.equal(isLeavePayable({ ...leave, status: label }), false)
    for (const field of ['leave_type', 'is_payable']) {
      const result = resolveMonthlyAbsences(['2026-11-21'], [{ ...leave, [field]: label }])
      assert.deepEqual(result, { absentDays: 0, payableLeaveDays: 0 })
    }
  }
})

test('unpaid approval excuses absence but pending leave and other employee codes do not', () => {
  const approved = indexApprovedLeaves([
    { ...leave, is_payable: 'Non Payable' },
    { ...leave, employee_id: '0107', status: 'Pending' }
  ])
  const dates = ['2026-11-21', '2026-11-22']
  assert.deepEqual(resolveMonthlyAbsences(dates, approved.get('107')), { absentDays: 0, payableLeaveDays: 0 })
  assert.deepEqual(resolveMonthlyAbsences(dates, approved.get('0107')), { absentDays: 2, payableLeaveDays: 0 })
})
