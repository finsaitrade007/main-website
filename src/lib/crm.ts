/**
 * Sends contact-form leads to the FinsaiTrade CRM (POST /api/v1/public/leads).
 *
 * Env (server only):
 *   CRM_LEADS_URL      – CRM backend base URL, e.g. https://api.finsaitrade.net
 *   CRM_LEADS_API_KEY  – a key made in the CRM: Admin → Integrations → API keys (source "Web form")
 *
 * Without both, nothing is sent and the form keeps working by email alone.
 * The CRM decides the programme: every lead lands in SPP, and the lead type set
 * here (from "Select your query") becomes the lead's type or a "move to Trader"
 * suggestion for staff.
 */

/** "Select your query" → the CRM's lead type. General questions are left to the CRM. */
const LEAD_TYPE_BY_QUERY: Record<string, "IB_PARTNER" | "TRADER"> = {
  "Partnerships / IB": "IB_PARTNER",
  "Account support": "TRADER",
  "Trading & platform": "TRADER",
  "Deposits & withdrawals": "TRADER",
};

export function crmConfigured(): boolean {
  return !!(process.env.CRM_LEADS_URL?.trim() && process.env.CRM_LEADS_API_KEY?.trim());
}

export type ContactLead = {
  fullName: string;
  email: string;
  dialCode?: string;
  mobile?: string;
  queryType?: string;
  message?: string;
  page?: string;
};

type CrmResult =
  | { ok: true; status: string; leadId?: string }
  | { ok: false; error: string };

async function post(body: Record<string, unknown>): Promise<{ status: number; json: unknown }> {
  const base = process.env.CRM_LEADS_URL!.trim().replace(/\/+$/, "");
  const res = await fetch(`${base}/api/v1/public/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": process.env.CRM_LEADS_API_KEY!.trim(),
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    /* empty or non-JSON body */
  }
  return { status: res.status, json };
}

export async function sendLeadToCrm(lead: ContactLead): Promise<CrmResult> {
  if (!crmConfigured()) return { ok: false, error: "CRM not configured" };

  const leadType = lead.queryType ? LEAD_TYPE_BY_QUERY[lead.queryType] : undefined;
  const digits = lead.mobile?.replace(/[^\d]/g, "") ?? "";
  const dial = lead.dialCode?.replace(/[^\d+]/g, "") ?? "";
  const phone = digits ? `${dial.startsWith("+") ? dial : dial ? `+${dial}` : ""}${digits}` : undefined;

  const notes = [
    lead.queryType ? `Query: ${lead.queryType}` : null,
    lead.message ? `Message:\n${lead.message}` : null,
    `From the finsaitrade.com contact form${lead.page ? ` (${lead.page})` : ""}.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const body: Record<string, unknown> = {
    fullName: lead.fullName,
    email: lead.email,
    ...(phone ? { phone } : {}),
    ...(leadType ? { leadType } : {}),
    notes: notes.slice(0, 5000),
    tags: ["Website contact form", ...(lead.queryType ? [lead.queryType] : [])],
    customFields: { queryType: lead.queryType ?? null, websitePage: lead.page ?? null },
    // The form's required checkbox: consent to be contacted about the enquiry.
    consent: {
      email: true,
      wording:
        "I have read and accepted the terms and conditions specified in the Privacy Policy and do here by consent to the collecting, processing and/or disclosing of the personal data provided by me to fulfil the above-said purposes.",
      wordingVersion: "finsaitrade.com/contactus",
    },
  };

  try {
    let r = await post(body);
    // A phone number the CRM can't parse must not cost us the lead: retry without it.
    if (r.status === 400 && phone && /phone/i.test(JSON.stringify(r.json))) {
      const { phone: _drop, ...rest } = body;
      void _drop;
      rest.notes = `${rest.notes}\n\nPhone as typed: ${lead.dialCode ?? ""} ${lead.mobile ?? ""}`.trim();
      r = await post(rest);
    }
    if (r.status >= 200 && r.status < 300) {
      const j = (r.json ?? {}) as { status?: string; leadId?: string };
      return { ok: true, status: j.status ?? "OK", leadId: j.leadId };
    }
    return { ok: false, error: `CRM responded ${r.status}: ${JSON.stringify(r.json).slice(0, 300)}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
