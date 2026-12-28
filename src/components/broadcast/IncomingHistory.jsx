import React, { useEffect, useState } from 'react'
import { incomingHistory } from '../../store/incomingHistory'
import { supabase } from '../../lib/supabase'

export default function IncomingHistory({ selectedId, conversations, onOpen, onClose }) {
  const [days, setDays] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    incomingHistory(supabase).then(data => {
      if (active) setDays(data)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [])
  const ids = new Set(conversations.map(c => c.id))
  function countLink(replies, label) {
    if (!replies.length) return <span className="text-slate-400">0</span>
    const first = replies.find(row => ids.has(row.conversation_id))
    if (!first) return <span title="No linked conversation" className="text-amber-700">{replies.length} unlinked</span>
    return <button type="button" className="text-emerald-800 underline font-semibold"
      aria-label={label + ', ' + replies.length + ' replies'} onClick={() => onOpen(first)}>{replies.length}</button>
  }
  return (
    <section className="min-h-0 overflow-y-auto p-3 text-xs bg-white">
      <div className="flex justify-between items-center">
        <strong>Incoming · Last 15 days</strong>
        <button type="button" onClick={onClose} className="text-emerald-800 font-semibold">Back to chats</button>
      </div>
      {failed ? <p role="alert">Could not read incoming history.</p> : !days ? <p>Loading history…</p> : <>
        <p className="my-2 text-slate-600">Select a count to open the latest reply for that day. Dates use IST.</p>
        <table className="w-full text-right tabular-nums">
          <thead><tr><th className="text-left">Date</th><th>All chats</th><th>Open chat</th></tr></thead>
          <tbody>{days.map(({ date, replies }) => (
            <tr key={date} className="border-t border-slate-100">
              <td className="text-left py-1.5">{date.split('-').reverse().join('/')}</td>
              <td>{countLink(replies, date + ' all chats')}</td>
              <td>{selectedId ? countLink(replies.filter(r => r.conversation_id === selectedId), date + ' open chat') : '—'}</td>
            </tr>
          ))}</tbody>
        </table>
      </>}
    </section>
  )
}
