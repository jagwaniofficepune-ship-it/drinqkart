import { attendanceId } from './attendanceEmployees.js'
import { isLeavePayable } from './leavePayable.js'

export function indexApprovedLeaves(rows) {
  const byEmployee = new Map()
  for (const row of rows ?? []) {
    const id = attendanceId(row.employee_id)
    if (!id || String(row.status).trim().toLowerCase() !== 'approved') continue
    if (!byEmployee.has(id)) byEmployee.set(id, [])
    byEmployee.get(id).push(row)
  }
  return byEmployee
}

// Only dates left absent after punches, holidays and roster days off qualify.
export function resolveMonthlyAbsences(dates, leaves = []) {
  let absentDays = 0
  let payableLeaveDays = 0
  for (const date of dates) {
    const leave = leaves.find(row => row.from_date <= date && date <= row.to_date)
    if (!leave) absentDays++
    else if (isLeavePayable(leave)) payableLeaveDays++
  }
  return { absentDays, payableLeaveDays }
}

export function monthlyPayableDays(row) {
  return (row.presentDays || 0) + (row.halfDayDays || 0) * 0.5 +
    (row.unpunchedHolidayDays || 0) + (row.weeklyOffDays || 0) +
    (row.dayOffDays || 0) + (row.payableLeaveDays || 0)
}
