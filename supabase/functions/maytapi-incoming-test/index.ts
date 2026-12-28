import postgres from "npm:postgres@3.4.7";

const mediaTypes = new Set(["image", "video", "document", "audio", "ptt", "sticker", "gif", "ptv"]);
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

function incomingMessage(event: Record<string, any>) {
  const msg = event.message;
  if (!msg || msg.fromMe !== false) throw new Error("Invalid sender");
  const id = text(msg.id);
  const chat = text(event.conversation);
  if (!id || !/^\d{5,16}@(c\.us|s\.whatsapp\.net)$/.test(chat)) throw new Error("Invalid chat");
  const phone = chat.split("@")[0];
  const cid = phone + "@c.us";
  const timestamp = Number(event.timestamp ?? msg.timestamp ?? msg.time);
  if (!Number.isFinite(timestamp) || timestamp <= 0) throw new Error("Invalid timestamp");
  const sentAt = new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp).toISOString();
  const name = text(event.user?.name) || phone;
  let content = text(msg.text);
  let media: string | null = null;
  if (mediaTypes.has(msg.type)) {
    const url = new URL(msg.url);
    if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid media");
    media = url.href;
    content = text(msg.caption) || text(msg.filename) || "[" + msg.type + "]";
  }
  if (!content) throw new Error("Missing content");
  return { id, cid, phone, name, sentAt, content, media, phoneId: Number(event.phone_id) };
}

let db: ReturnType<typeof postgres> | undefined;
async function storeIncoming(m: ReturnType<typeof incomingMessage>) {
  const url = Deno.env.get("SUPABASE_DB_URL");
  if (!url) throw new Error("Missing database connection");
  db ??= postgres(url, { prepare: false, max: 1, idle_timeout: 15, connect_timeout: 8 });
  return db.begin(async sql => {
    // Preserve custom contact names and avatars. Create both parents before the message.
    await sql`insert into public.whatsapp_contacts (id, phone_number, name, updated_at)
      values (${m.cid}, ${m.phone}, ${m.name}, now()) on conflict (id) do nothing`;
    await sql`insert into public.whatsapp_conversations
      (id, contact_id, phone_id, last_message_text, last_message_at, unread_count, updated_at)
      values (${m.cid}, ${m.cid}, ${m.phoneId}, ${m.content}, ${m.sentAt}, 0, now())
      on conflict (id) do nothing`;
    const inserted = await sql`insert into public.whatsapp_messages
      (id, conversation_id, contact_id, from_me, message_type, content, media_url, status, ack_code, timestamp)
      values (${m.id}, ${m.cid}, ${m.cid}, false, ${m.media ? "media" : "text"},
        ${m.content}, ${m.media}, 'received', 0, ${m.sentAt})
      on conflict (id) do nothing returning id`;
    if (!inserted.length) return false;

    // Count a delayed message once without replacing a newer conversation preview.
    await sql`update public.whatsapp_conversations set
      unread_count = coalesce(unread_count, 0) + 1,
      last_message_text = case when last_message_at is null or last_message_at <= ${m.sentAt}
        then ${m.content} else last_message_text end,
      last_message_at = greatest(last_message_at, ${m.sentAt}),
      updated_at = now() where id = ${m.cid}`;
    return true;
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  // The IDs filter events for this account but cannot authenticate the sender.
  // Older HR deployments may only have the full Maytapi send URL.
  const sendUrl = Deno.env.get("WHATSAPP_API_URL") || "";
  const ids = sendUrl.match(/^https:\/\/api\.maytapi\.com\/api\/([^/?#]+)\/(\d+)\/sendMessage\/?(?:[?#]|$)/i);
  const product = Deno.env.get("MAYTAPI_PRODUCT_ID") || ids?.[1];
  const phone = Deno.env.get("MAYTAPI_PHONE_ID") || ids?.[2];
  if (!product || !phone || !/^[1-9]\d*$/.test(phone))
    return Response.json({ error: "Webhook not configured" }, { status: 503 });
  const payload = await req.json().catch(() => null);
  // Maytapi wraps its setup probe in { body: ... }. Live messages are flat.
  const probe = payload?.type == null && payload?.body != null;
  const body = probe ? payload.body : payload;
  if (!body || typeof body.type !== "string") {
    console.warn("Maytapi rejected: missing event type or invalid JSON");
    return Response.json({ error: "Invalid event" }, { status: 400 });
  }
  const productId = body.product_id ?? body.productId;
  const phoneId = body.phone_id ?? body.phoneId;
  if (productId !== product || (phoneId !== phone && phoneId !== Number(phone)))
    return new Response(null, { status: 403 });
  if (body.type !== "message" || body.message?.fromMe === true ||
      text(body.conversation).endsWith("@g.us") || body.conversation === "status@broadcast" ||
      (body.message?.type && body.message.type !== "text" && !mediaTypes.has(body.message.type))) {
    return Response.json({ skipped: true });
  }
  let message;
  try {
    message = incomingMessage({ ...body, phone_id: phoneId });
  } catch (error) {
    // Never include request bodies, message contents or media URLs in diagnostics.
    const reason = error instanceof TypeError ? "Invalid media URL" :
      error instanceof RangeError ? "Invalid timestamp" :
      error instanceof Error ? error.message : "Invalid incoming message";
    console.warn("Maytapi rejected:", reason);
    return Response.json({ error: reason }, { status: 400 });
  }
  try {
    if (probe) {
      console.info("Maytapi setup probe validated; no message stored");
      return Response.json({ success: true, probe: true, stored: false });
    }
    // Test mode validates the payload only. Writes require an explicit opt-in.
    if (Deno.env.get("MAYTAPI_TEST_WRITE") !== "true") {
      return Response.json({ success: true, dryRun: true, stored: false, type: message.media ? "media" : "text" });
    }
    const inserted = await storeIncoming(message);
    return Response.json({ success: true, duplicate: !inserted });
  } catch (error) {
    console.error("Incoming WhatsApp write failed", (error as { code?: string }).code || "database");
    return Response.json({ error: "Unable to save message" }, { status: 500 });
  }
});
