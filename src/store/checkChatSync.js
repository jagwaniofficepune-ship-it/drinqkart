const latestIncoming = query => query.eq('from_me', false)
  .order('timestamp', { ascending: false, nullsFirst: false }).limit(1);

export async function checkChatSync(db, selectedId) {
  const incoming = () => db.from('whatsapp_messages')
    .select('id,conversation_id,timestamp', { count: 'exact' });
  const [all, selected] = await Promise.all([
    latestIncoming(incoming()),
    selectedId ? latestIncoming(incoming().eq('conversation_id', selectedId)) : null,
  ]);
  if (all.error || selected?.error) throw all.error || selected.error;
  return {
    count: all.count,
    latest: all.data[0] ?? null,
    selectedId,
    selectedCount: selected?.count ?? 0,
    selectedLatest: selected?.data[0] ?? null,
  };
}

export function summarizeChatSync(report, conversations, selectedId, messages) {
  const latestId = report.latest?.conversation_id;
  const linked = conversations.some(chat => chat.id === latestId);
  const sameThread = report.selectedId && report.selectedId === selectedId;
  const loaded = sameThread ? messages.filter(m => m.conversation_id === selectedId && m.from_me === false) : [];
  return {
    linked,
    loaded: sameThread ? loaded.length : null,
    latestLoaded: !!report.selectedLatest && loaded.some(m => m.id === report.selectedLatest.id),
  };
}
