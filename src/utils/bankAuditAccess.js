export const bankAuditTabs = ['Bank Store', 'Auditor Work', 'Result and Sign-off', 'Masters']
export const bankAuditPage = tab => 'Bank Audit - ' + tab
export const bankAuditPages = bankAuditTabs.map(bankAuditPage)

// A legacy whole-page grant applies only until individual tabs are configured.
export function expandBankAuditAccess(keys) {
  const other = []
  const grants = new Map()
  let legacy
  for (const key of keys) {
    const match = /^(?:petty[-_]cash\.)?(bank[ -]?audit(?: - [^.]+)?)(?:\.(view|modify))?$/i.exec(String(key).trim())
    if (!match) {
      other.push(key)
      continue
    }
    const page = bankAuditPages.find(name => name.toLowerCase() === match[1].toLowerCase())
    const level = match[2]?.toLowerCase() || 'view'
    if (page) {
      if (grants.get(page) !== 'modify') grants.set(page, level)
    } else if (/^bank[ -]?audit$/i.test(match[1])) {
      if (legacy !== 'modify') legacy = level
    } else {
      other.push(key)
    }
  }
  if (!grants.size && legacy) bankAuditPages.forEach(page => grants.set(page, legacy))
  for (const [page, level] of grants) other.push(`petty-cash.${page}.${level}`)
  return other
}

export function bankAuditAccess(keys, page, modify = false) {
  const pages = page === 'Bank Audit' ? bankAuditPages : [page]
  const expanded = expandBankAuditAccess(keys)
  return pages.some(name => expanded.includes(`petty-cash.${name}.modify`) ||
    (!modify && expanded.includes(`petty-cash.${name}.view`)))
}
