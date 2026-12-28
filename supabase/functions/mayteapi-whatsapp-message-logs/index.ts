import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import postgres from "npm:postgres@3.4.7";
import { timingSafeEqual } from "node:crypto";

function matches(value: string, secret?: string) {
  if (!secret || !value) return false;
  const encoder = new TextEncoder();
  const a = encoder.encode(value), b = encoder.encode(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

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

async function receiveMaytapi(req: Request, token: string) {
  const secret = Deno.env.get("MAYTAPI_WEBHOOK_SECRET");
  const product = Deno.env.get("MAYTAPI_PRODUCT_ID");
  const phone = Deno.env.get("MAYTAPI_PHONE_ID");
  if (!secret || secret.length < 32 || !product || !phone || !/^[1-9]\d*$/.test(phone))
    return Response.json({ error: "Webhook not configured" }, { status: 503 });
  if (!matches(token, secret)) return new Response(null, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.type !== "string")
    return Response.json({ error: "Invalid event" }, { status: 400 });
  if (body.product_id !== product || String(body.phone_id) !== phone)
    return new Response(null, { status: 403 });
  if (body.type !== "message" || body.message?.fromMe === true ||
      text(body.conversation).endsWith("@g.us") || body.conversation === "status@broadcast" ||
      (body.message?.type && body.message.type !== "text" && !mediaTypes.has(body.message.type))) {
    return Response.json({ skipped: true });
  }
  let message;
  try {
    message = incomingMessage(body);
  } catch {
    return Response.json({ error: "Invalid incoming message" }, { status: 400 });
  }
  try {
    const inserted = await storeIncoming(message);
    return Response.json({ success: true, duplicate: !inserted });
  } catch (error) {
    console.error("Incoming WhatsApp write failed", (error as { code?: string }).code || "database");
    return Response.json({ error: "Unable to save message" }, { status: 500 });
  }
}


interface QueueRecord {
  id: string;
  employee_id: string;
  employee_name: string | null;
  attendance_date: string;
  punch_type: "PRESENT" | "LUNCH_START" | "LUNCH_OVER" | "DAY_OFF";
  punch_time: string | null;
  is_late: boolean;
  late_minute: number;
  working_hour: string | null;
  status: string;
  attempts: number;
}

function buildWhatsAppMessage(record: QueueRecord): string {
  const name = record.employee_name || record.employee_id;
  const time = record.punch_time || "-";

  switch (record.punch_type) {
    case "PRESENT": {
      if (record.is_late && record.late_minute > 0) {
        return `Hi ${name}, your attendance is marked PRESENT at ${time}. You are late by ${record.late_minute} min(s).`;
      }
      return `Hi ${name}, your attendance is marked PRESENT at ${time}. Have a great day!`;
    }
    case "LUNCH_START":
      return `Hi ${name}, your LUNCH START is recorded at ${time}.`;
    case "LUNCH_OVER":
      return `Hi ${name}, your LUNCH OVER is recorded at ${time}.`;
    case "DAY_OFF": {
      const hrs = record.working_hour || "00:00:00";
      return `Hi ${name}, your DAY OFF (Clock Out) is recorded at ${time}. Total working hours today: ${hrs}.`;
    }
    default:
      return `Hi ${name}, attendance punch recorded at ${time}.`;
  }
}

function normalizePhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  if (req.method !== "POST") return new Response(null, { status: 405 });
  // The webhook credential never authorizes HR sends, even for a crafted queue payload.
  const path = new URL(req.url).pathname;
  const incoming = path.match(/\/incoming\/([^/]+)\/?$/);
  if (incoming) return receiveMaytapi(req, incoming[1]);
  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  const queueSecret = Deno.env.get("WHATSAPP_QUEUE_SECRET");
  if (!matches(bearer, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) &&
      !(queueSecret && queueSecret.length >= 32 && matches(req.headers.get("x-queue-secret") || "", queueSecret))) {
    return new Response(null, { status: 401 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const whatsappApiUrl = Deno.env.get("WHATSAPP_API_URL");
  const whatsappApiToken = Deno.env.get("WHATSAPP_API_TOKEN");

  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const body = await req.json();
    // Supports Supabase Database Webhook payload ({ type: 'INSERT', record: {...} }) or direct { record: {...} }
    const record: QueueRecord | undefined = body?.record ?? body;

    if (!record || !record.id || !record.employee_id) {
      return new Response(JSON.stringify({ success: false, error: "Invalid queue payload" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (record.status === "sent") {
      return new Response(JSON.stringify({ success: true, skipped: "Already sent" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Look up employee phone number
    const { data: emp, error: empError } = await supabase
      .from("hr_management_employees")
      .select("employee_id, HR_SYSTEM_employee_data")
      .eq("employee_id", record.employee_id)
      .maybeSingle();

    if (empError) throw empError;

    const meta = (emp?.HR_SYSTEM_employee_data as Record<string, any>) || {};
    const rawPhone =
      meta.whatsapp_number ||
      meta.mobile_number ||
      meta.phone_number ||
      meta.phone ||
      meta.contact_number ||
      "";

    if (!rawPhone) {
      await supabase
        .from("whatsapp_queue")
        .update({
          status: "failed",
          attempts: (record.attempts || 0) + 1,
          last_error: "Employee phone number not found",
          updated_at: new Date().toISOString(),
        })
        .eq("id", record.id);

      return new Response(JSON.stringify({ success: false, error: "Phone number not found" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const phone = normalizePhoneNumber(String(rawPhone));
    const message = buildWhatsAppMessage(record);

    if (!whatsappApiUrl || !whatsappApiToken) {
      throw new Error("Missing WHATSAPP_API_URL or WHATSAPP_API_TOKEN environment variable");
    }

    const waRes = await fetch(whatsappApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-maytapi-key": whatsappApiToken,
      },
      body: JSON.stringify({
        to_number: `${phone}@c.us`,
        type: "text",
        message,
      }),
    });

    if (!waRes.ok) {
      const errText = await waRes.text();
      throw new Error(`WhatsApp API error (${waRes.status}): ${errText}`);
    }

    await supabase
      .from("whatsapp_queue")
      .update({
        status: "sent",
        attempts: (record.attempts || 0) + 1,
        sent_at: new Date().toISOString(),
        last_error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", record.id);

    return new Response(JSON.stringify({ success: true, id: record.id, punch_type: record.punch_type }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    const errMsg = (err as Error).message || "Unknown error";
    console.error("[whatsapp-queue-worker] Error:", errMsg);

    return new Response(JSON.stringify({ success: false, error: errMsg }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
