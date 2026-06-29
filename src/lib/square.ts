/**
 * Server-only Square helpers (REST via fetch — no SDK dependency).
 *
 * We use Square's hosted Invoices: Square renders the payment page, so card and
 * Square gift card data never touches our server (PCI SAQ-A). Payment
 * confirmation must eventually come from the signature-verified webhook — never
 * from the browser success redirect.
 *
 * Required env (all server-only, never NEXT_PUBLIC_):
 *   SQUARE_ACCESS_TOKEN          — access token for the chosen environment
 *   SQUARE_ENVIRONMENT           — "sandbox" | "production"
 *   SQUARE_LOCATION_ID           — the location to attribute payments to
 *
 * Optional until automatic paid-status sync is enabled:
 *   SQUARE_WEBHOOK_SIGNATURE_KEY — to verify incoming webhooks
 *   SQUARE_WEBHOOK_URL           — the exact notification URL set in Square
 */
import crypto from "crypto";

const SQUARE_VERSION = "2026-05-20";
const PAYMENT_LINK_ENV = ["SQUARE_ACCESS_TOKEN", "SQUARE_LOCATION_ID"] as const;

export function missingSquarePaymentEnv(): string[] {
  return PAYMENT_LINK_ENV.filter((name) => !process.env[name]?.trim());
}

export function isSquareConfigured(): boolean {
  return missingSquarePaymentEnv().length === 0;
}

export const squareConfigured = isSquareConfigured();

function baseUrl(): string {
  return process.env.SQUARE_ENVIRONMENT === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";
}

export type SquareInvoiceLink = {
  id: string;
  url: string;
  orderId: string;
  customerId: string;
};

async function squareFetch(path: string, init: RequestInit) {
  const missing = missingSquarePaymentEnv();
  if (missing.length > 0) {
    throw new Error(`Square is not configured. Missing: ${missing.join(", ")}.`);
  }

  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "Square-Version": SQUARE_VERSION,
      Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`,
      ...init.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      data?.errors?.[0]?.detail || `Square error (HTTP ${res.status})`;
    throw new Error(detail);
  }
  return data;
}

function splitCustomerName(name: string): { givenName?: string; familyName?: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return {};
  if (parts.length === 1) return { givenName: parts[0] };
  return {
    givenName: parts.slice(0, -1).join(" "),
    familyName: parts[parts.length - 1],
  };
}

async function findSquareCustomerByEmail(email: string): Promise<string | null> {
  const data = await squareFetch("/v2/customers/search", {
    method: "POST",
    body: JSON.stringify({
      limit: 1,
      query: {
        filter: {
          email_address: { exact: email },
        },
      },
    }),
  });

  return data?.customers?.[0]?.id ?? null;
}

async function createSquareCustomer(args: {
  idempotencyKey: string;
  name: string;
  email: string;
}): Promise<string> {
  const { givenName, familyName } = splitCustomerName(args.name);
  const data = await squareFetch("/v2/customers", {
    method: "POST",
    body: JSON.stringify({
      idempotency_key: args.idempotencyKey.slice(0, 45),
      given_name: givenName,
      family_name: familyName,
      email_address: args.email,
    }),
  });

  const id = data?.customer?.id;
  if (!id) throw new Error("Square did not return a customer id.");
  return id;
}

async function getSquareCustomerId(args: {
  idempotencyKey: string;
  name: string;
  email: string;
}): Promise<string> {
  const existing = await findSquareCustomerByEmail(args.email);
  if (existing) return existing;
  return createSquareCustomer(args);
}

async function createSquareOrder(args: {
  idempotencyKey: string;
  invoiceNumber: string;
  amountCents: number;
  currency: string;
}): Promise<string> {
  const data = await squareFetch("/v2/orders", {
    method: "POST",
    body: JSON.stringify({
      idempotency_key: args.idempotencyKey.slice(0, 192),
      order: {
        location_id: process.env.SQUARE_LOCATION_ID,
        reference_id: args.invoiceNumber,
        line_items: [
          {
            name: `Dr. Shiny invoice ${args.invoiceNumber}`,
            quantity: "1",
            base_price_money: {
              amount: args.amountCents,
              currency: args.currency,
            },
          },
        ],
      },
    }),
  });

  const id = data?.order?.id;
  if (!id) throw new Error("Square did not return an order id.");
  return id;
}

/**
 * Create and publish a hosted Square invoice for a fixed server-side amount.
 * Enables card/debit and Square gift cards in Square's accepted payment methods.
 */
export async function createSquareInvoiceLink(args: {
  idempotencyKey: string;
  invoiceNumber: string;
  customerName: string;
  customerEmail: string;
  amountCents: number;
  currency: string;
  dueDate: string;
  description?: string;
}): Promise<SquareInvoiceLink> {
  const customerId = await getSquareCustomerId({
    idempotencyKey: `cust_${args.customerEmail.toLowerCase()}`,
    name: args.customerName,
    email: args.customerEmail,
  });

  const orderId = await createSquareOrder({
    idempotencyKey: `order_${args.idempotencyKey}`,
    invoiceNumber: args.invoiceNumber,
    amountCents: args.amountCents,
    currency: args.currency,
  });

  const created = await squareFetch("/v2/invoices", {
    method: "POST",
    body: JSON.stringify({
      idempotency_key: `invoice_${args.idempotencyKey}`.slice(0, 192),
      invoice: {
        location_id: process.env.SQUARE_LOCATION_ID,
        order_id: orderId,
        primary_recipient: {
          customer_id: customerId,
        },
        delivery_method: "SHARE_MANUALLY",
        title: `Dr. Shiny invoice ${args.invoiceNumber}`,
        description: args.description?.slice(0, 1000),
        payment_requests: [
          {
            request_type: "BALANCE",
            due_date: args.dueDate,
            // Show a tip field on Square's hosted invoice page. Allowed only on
            // the final BALANCE/INSTALLMENT request.
            tipping_enabled: true,
          },
        ],
        accepted_payment_methods: {
          card: true,
          square_gift_card: true,
          bank_account: false,
          buy_now_pay_later: false,
          cash_app_pay: false,
        },
      },
    }),
  });

  const invoice = created?.invoice;
  if (!invoice?.id || typeof invoice.version !== "number") {
    throw new Error("Square did not return a publishable invoice.");
  }

  const published = await squareFetch(`/v2/invoices/${invoice.id}/publish`, {
    method: "POST",
    body: JSON.stringify({
      idempotency_key: `publish_${args.idempotencyKey}`.slice(0, 192),
      version: invoice.version,
    }),
  });

  const publishedInvoice = published?.invoice;
  if (!publishedInvoice?.public_url) {
    throw new Error("Square did not return a hosted invoice URL.");
  }

  return {
    id: publishedInvoice.id,
    url: publishedInvoice.public_url,
    orderId,
    customerId,
  };
}

/**
 * Verify a Square webhook signature. Square computes
 *   HMAC-SHA256(signatureKey, notificationUrl + rawBody)  → base64
 * and sends it in the `x-square-hmacsha256-signature` header. Compare in
 * constant time against our own computation. Pass the RAW request body.
 */
export function verifySquareSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const key = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  const url = process.env.SQUARE_WEBHOOK_URL;
  if (!key || !url || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", key)
    .update(url + rawBody)
    .digest("base64");

  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
