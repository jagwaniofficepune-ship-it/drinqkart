/** Read past the API row limit while keeping a stable sort order and deduplicating page boundaries. */
export async function readChatPages(query, currentMessages) {
  const rows = new Map();
  let offset = 0;
  let total;
  while (true) {
    const { data, error, count } = await query(offset === 0).range(offset, offset + 499);
    if (error) throw error;
    if (offset === 0) {
      total = count;
      // Backfilled messages can change the count without changing the newest message.
      if (currentMessages && total === currentMessages.length && data.length &&
          data.every((row, i) => {
            const old = currentMessages[currentMessages.length - 1 - i];
            return old?.id === row.id && old.status === row.status && old.ack_code === row.ack_code &&
              old.content === row.content && old.media_url === row.media_url && old.timestamp === row.timestamp;
          })) return currentMessages;
    }
    if (!data.length) break;
    const previousSize = rows.size;
    for (const row of data) rows.set(row.id, row);
    offset += data.length;
    if (total != null ? offset >= total : data.length < 500) break;
    if (previousSize === rows.size) throw new Error('Chat pagination did not advance');
  }
  const result = [...rows.values()];
  return currentMessages ? result.reverse() : result;
}
