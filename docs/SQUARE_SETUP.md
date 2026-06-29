# Square invoices — setup

The code is fully built. This is the external setup that requires your Square
account. Do it all in **Sandbox** first, then repeat for **Production**.

## How the feature works
1. Customer books → you do the job.
2. Admin → **Billing** → open/create that customer's invoice.
3. Click **"Send invoice email"** or **"Send Square invoice link"** → Square
   creates a hosted invoice with credit/debit cards and Square gift cards
   enabled, then we email the link to the customer.
4. Customer pays on Square's hosted invoice page (we never see card or gift card
   data — PCI SAQ-A).
5. For demo/manual mode, record the payment in the admin portal after confirming
   it in Square. Later, Square can call our **webhook** so the invoice flips to
   **Paid** automatically and the amount is added to the customer's lifetime
   spend.

The invoice is never marked paid by the browser redirect. In manual mode, you
record it yourself. In automated mode, it is marked paid only by the
signature-verified webhook.

## Prerequisite: run the DB migration (required)
Supabase dashboard → SQL editor → paste and run
`supabase/migrations/0003_square_payments.sql`. This adds the `square_*` columns
the integration writes to. Without it, "Send Square invoice link" will error.

## Env vars
Set these in `.env.local` (local) and in Vercel (production). Placeholders are
already scaffolded in `.env.local`.

| Var | Where to get it |
|---|---|
| `SQUARE_ACCESS_TOKEN` | Developer Dashboard → your app → **Credentials** (toggle Sandbox/Production) |
| `SQUARE_ENVIRONMENT` | `sandbox` while testing, `production` when live |
| `SQUARE_LOCATION_ID` | See "Get Location ID" below |
| `SQUARE_WEBHOOK_SIGNATURE_KEY` | Optional for demo/manual mode. Later: App → **Webhooks** → your subscription → Signature Key |
| `SQUARE_WEBHOOK_URL` | Optional for demo/manual mode. Later: the EXACT URL you register in Square (HMAC is checked against it) |

## Steps
1. **Create app** — [developer.squareup.com](https://developer.squareup.com) →
   Create app → toggle to **Sandbox** → copy the Sandbox Access Token. The token
   needs access to Customers, Orders, and Invoices because this integration
   creates/searches a Square customer, creates an order, creates an invoice, and
   publishes the hosted invoice URL.

2. **Get Location ID** — run:
   ```bash
   curl https://connect.squareupsandbox.com/v2/locations \
     -H "Square-Version: 2026-05-20" \
     -H "Authorization: Bearer YOUR_SANDBOX_ACCESS_TOKEN"
   ```
   Copy the `"id"` (e.g. `L8C4F...`) → `SQUARE_LOCATION_ID`.
   (Production uses `https://connect.squareup.com`.)

3. **Webhook (optional until you want automatic paid status)** — needs a public HTTPS URL (can't reach localhost). Either deploy
   to Vercel and use `https://YOUR-DOMAIN/api/square/webhook`, or run
   `ngrok http 3000` for a temporary `https://xxxx.ngrok.io/api/square/webhook`.
   Then: App → **Webhooks** → **Add endpoint** → that URL → API version
   `2026-05-20` → subscribe to **`payment.created`** and **`payment.updated`** →
   Save → reveal the **Signature Key**. Set `SQUARE_WEBHOOK_SIGNATURE_KEY` and
   `SQUARE_WEBHOOK_URL` (URL must match character-for-character).

4. **Restart / redeploy** so the env vars load.

5. **Test** — admin → Billing → invoice with a customer email → **Send invoice
   email** or **Send Square invoice link** → open the Square invoice URL → pay
   with sandbox test card `4111 1111 1111 1111`, any future expiry, CVV `111`,
   ZIP `94103`. In manual mode, confirm the payment in Square and then record it
   in the admin portal.

## Gift cards
The app now creates Square Invoices with `accepted_payment_methods.card=true`
and `accepted_payment_methods.square_gift_card=true`. That enables credit cards,
debit cards, and Square gift cards on Square's hosted invoice page. Vouchers that
are not Square gift cards are not a Square invoice payment method; handle those
as a manual discount or recorded payment in the admin portal.

## Go live
Repeat steps 1–4 with **Production** credentials and a production webhook on your
real domain, set `SQUARE_ENVIRONMENT=production` in Vercel, and redeploy.

## Troubleshooting
- **Square invoice created but invoice never marks paid** → webhook isn't reaching us or
  the signature fails. Check `SQUARE_WEBHOOK_URL` matches exactly, the Signature
  Key is correct, and the endpoint shows deliveries in Square's dashboard.
- **"Square is not configured" (503)** → `SQUARE_ACCESS_TOKEN` or
  `SQUARE_LOCATION_ID` missing in that environment.
- **Amount mismatch in logs** → the webhook saw a paid amount/currency different
  from the invoice's outstanding balance; it intentionally does NOT auto-mark
  paid — review manually.
