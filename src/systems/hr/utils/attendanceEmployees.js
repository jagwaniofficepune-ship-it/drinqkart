// Employee IDs are opaque codes. Never convert them to numbers or substitute row IDs.
export function attendanceId(value) {
  const id = String(value ?? '').trim()
  return /^(?:n\/a|null|undefined|\?)$/i.test(id) ? '' : id
}

export function indexAttendanceEmployees(employees) {
  const byId = new Map()
  for (const employee of employees ?? []) {
    const id = attendanceId(employee.employee_id)
    if (id) byId.set(id, byId.has(id) ? null : employee)
  }
  return byId
}

export function attendanceName(byId, employeeId) {
  const id = attendanceId(employeeId)
  const name = byId.get(id)?.name_as_per_aadhar?.trim()
  return name || (id ? `Unknown Employee (${id})` : 'Unknown Employee')
}

// Resolve status after combining the attendance and HR directory lists.
export function filterAttendanceByStatus(employees, filter, dates, getAttendanceForDate) {
  if (filter === 'ALL') return employees
  return employees.filter(employee => dates.some(date => {
    const status = getAttendanceForDate(employee.id, date)?.status || 'Absent'
    return status === filter || (filter === 'Present' && status === 'Late')
  }))
}

export function fetchEmployeeAttendance(client, employeeId, startDate, endDate) {
  const id = attendanceId(employeeId)
  if (!id) throw new Error('Attendance unavailable: missing employee ID.')
  return client.from('hr_attendance')
    .select('*')
    .eq('employee_id', id)
    .gte('attendance_date', startDate)
    .lte('attendance_date', endDate)
}
