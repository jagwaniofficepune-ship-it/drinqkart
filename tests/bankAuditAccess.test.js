import test from 'node:test'
import assert from 'node:assert/strict'
import { bankAuditAccess, bankAuditPages, expandBankAuditAccess } from '../src/utils/bankAuditAccess.js'

test('individual grants open Bank Audit and limit edits to assigned tabs', () => {
  const keys = ['petty-cash.Bank Audit - Auditor Work.modify', 'petty_cash.bank audit - result and sign-off.view']
  assert.equal(bankAuditAccess(keys, 'Bank Audit'), true)
  assert.deepEqual(bankAuditPages.filter(page => bankAuditAccess(keys, page)), bankAuditPages.slice(1, 3))
  assert.deepEqual(bankAuditPages.filter(page => bankAuditAccess(keys, page, true)), [bankAuditPages[1]])
})

test('legacy grants retain their level when expanded in settings', () => {
  for (const level of ['view', 'modify']) {
    const expanded = expandBankAuditAccess(['hr.Masters.modify', 'petty_cash.bank audit.' + level])
    assert.deepEqual(expanded, ['hr.Masters.modify', ...bankAuditPages.map(page => 'petty-cash.' + page + '.' + level)])
    assert.deepEqual(expandBankAuditAccess(expanded), expanded)
  }
})

test('explicit tabs supersede a stale page grant and unrelated permissions grant nothing', () => {
  const keys = ['petty-cash.Bank Audit.modify', 'petty-cash.Bank Audit - Masters.view']
  assert.deepEqual(bankAuditPages.filter(page => bankAuditAccess(keys, page)), [bankAuditPages[3]])
  assert.equal(bankAuditAccess(keys, bankAuditPages[3], true), false)
  assert.equal(bankAuditAccess(['hr.Bank Audit.modify', 'petty-cash.Form Entry.modify'], 'Bank Audit'), false)
})
