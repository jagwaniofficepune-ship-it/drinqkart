# Restore incoming WhatsApp messages

The single-file function in [index.ts](./index.ts) keeps the HR attendance sender at the existing base URL. It accepts Maytapi events on a separate path. Use the spelling `mayteapi-whatsapp-message-logs` from the existing deployment.

## Before deploying

1. Download the live function and record the existing webhook configuration privately. Check which HR jobs call this specific function. Leave the separate HR_SYSTEM_WhatsApp_Queue_Worker and whatsapp_send_message functions unchanged.
2. In Supabase Edge Function secrets, keep WHATSAPP_API_URL and WHATSAPP_API_TOKEN for the existing HR sender. Set MAYTAPI_PRODUCT_ID and MAYTAPI_PHONE_ID for the single receiving phone. Set MAYTAPI_WEBHOOK_SECRET to a new random 64-character hex string. Generate it privately, for example with `openssl rand -hex 32`. Do not use the provider API token for this value.
3. For HR callers, configure a different random WHATSAPP_QUEUE_SECRET and send it in the x-queue-secret header on the original base URL. Existing trusted server callers using the project's service-role bearer token also work. An anonymous key or a normal user token alone will fail. Keep the previous authentication in place during the transition. Never give Maytapi a service-role key.
4. Verify the database has the existing public.whatsapp_contacts, whatsapp_conversations and whatsapp_messages tables, unique IDs, an unread_count column, and accepts the message status 'received'. The function uses Supabase's built-in SUPABASE_DB_URL for transactional writes. No migration is included.

## Deploy and connect

1. In the Supabase dashboard open the existing function, replace its source with index.ts, and deploy. Only after deploying the new code, turn off gateway JWT verification for this function alone. The new code checks credentials on both routes. Do not disable verification on the original unprotected version.
2. For the intended phone, set the Maytapi webhook to the URL below. Replace both placeholders privately. Keep the entire path confidential, including in screenshots and request logs. Rotate the secret if exposed. Confirm you are not replacing a shared webhook used by another integration.

```text
https://<project-ref>.supabase.co/functions/v1/mayteapi-whatsapp-message-logs/incoming/<MAYTAPI_WEBHOOK_SECRET>
```

3. Deploy the frontend changes for visible-tab refresh. Send a new direct text from a different phone. Check the function invocation returned 200 and the following read-only query shows a new timestamp. A skipped event also returns 200, so verify the actual row.

```sql
select message_type, max(timestamp) as latest_incoming
from public.whatsapp_messages
where from_me = false
group by message_type;
```

4. Confirm the correct chat displays the message. Check HR routing without sending a notification by posting a record with status sent, a nonempty id and employee_id to the base URL with the HR credential. Expect an Already sent response. No message should be sent.
5. For a 401 check the gateway setting and path secret. For 403 check product and phone IDs. For 400 check message shape. For 503 check the secrets. For 500 check the database error code in function logs. Never post secrets or raw message contents.

This handles new direct text and supported media events. It stores provider media URLs without copying the media files. Groups, acknowledgments, unsupported message types and outgoing echoes are skipped. Historical gaps require a separate source or replay. If reverting to the old function, restore gateway verification before removing the new authentication checks.

References: [Maytapi webhook events](https://maytapi.com/features/whatsapp-webhook-api), [Supabase function authentication](https://supabase.com/docs/guides/functions/auth-headers), [Supabase environment variables](https://supabase.com/docs/guides/functions/secrets).
