import { getAdminToken, redirectToAdminLogin } from "./admin";

const baseUrl = (
  import.meta.env?.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "https://localhost:7100" : "")
)
  .trim()
  .replace(/\/$/, "");

export type RegistrationDraftSummary = {
  id: string;
  name: string;
  brand: string;
  targetArea: string;
  step: string;
  submittedAt: string;
  amount: number | null;
  paidAmount: number;
  balance: number | null;
  hasVideo: boolean;
  hasBanner: boolean;
};

export type UnfinishedRegistration = {
  clientId: string;
  name: string;
  email: string;
  phone: string;
  drafts: RegistrationDraftSummary[];
};

export type FollowUpChannel = "note" | "email" | "sms";
export type FollowUpStatus = "Saved" | "Pending" | "Accepted" | "Failed" | "Unknown";
export type ClientFollowUp = {
  id: string;
  channel: FollowUpChannel;
  subject: string;
  message: string;
  recipient: string;
  status: FollowUpStatus;
  error: string | null;
  by: string;
  createdAt: string;
  nextFollowUpAt: string | null;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  if (typeof value !== "string") throw new Error("The registration follow-up response was invalid.");
  return value;
}

function date(value: unknown): string {
  const result = text(value);
  if (!Number.isFinite(Date.parse(result))) throw new Error("The follow-up date was invalid.");
  return result;
}

async function request(
  path: string,
  init: RequestInit = {},
  options: { absolutePath?: boolean } = {},
): Promise<unknown> {
  if (!baseUrl) throw new Error("Configure the backend API to manage unfinished registrations.");
  const token = getAdminToken();
  if (!token) throw new Error("Sign in with a SuperAdmin account to manage client follow-ups.");
  let response: Response;
  try {
    response = await fetch(
      options.absolutePath ? `${baseUrl}${path}` : `${baseUrl}/api/admin${path}`,
      {
        ...init,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          ...(init.body ? { "Content-Type": "application/json" } : {}),
        },
      },
    );
  } catch {
    throw new Error("Could not reach the follow-up service. For message attempts, reload history before retrying.");
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // The status code still identifies failed requests.
  }
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      redirectToAdminLogin();
      throw new Error("Your SuperAdmin session is missing or expired. Sign in again.");
    }
    const nestedError = record(body) && record(body.error) ? body.error : null;
    throw new Error(
      record(body) && typeof body.message === "string"
        ? body.message
        : nestedError && typeof nestedError.message === "string"
          ? nestedError.message
          : `Follow-up request failed (HTTP ${response.status}). Reload history before retrying a message.`,
    );
  }
  return record(body) && "data" in body ? body.data : body;
}

function pick(value: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (key in value) return value[key];
  }
  return undefined;
}

function optionalText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function optionalCount(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return 0;
}

function optionalNullableCount(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return null;
}

function parseDraft(value: unknown): RegistrationDraftSummary {
  if (!record(value)) throw new Error("Registration draft details could not be loaded.");
  const submittedAt = pick(value, ["submittedAt", "createdAt", "savedAt"]);
  const parsedDate =
    typeof submittedAt === "string" && Number.isFinite(Date.parse(submittedAt))
      ? submittedAt
      : new Date(0).toISOString();
  const amount = optionalNullableCount(pick(value, ["amount", "totalAmount"]));
  const paidAmount = optionalCount(pick(value, ["paidAmount", "amountPaid"]));
  const balance = optionalNullableCount(pick(value, ["balance", "outstanding", "pendingAmount"]));
  return {
    id: optionalText(pick(value, ["id", "draftId", "registrationId"])) || `draft-${Math.random().toString(36).slice(2, 10)}`,
    name: optionalText(pick(value, ["name", "campaignName", "registrationName"])) || "Untitled campaign",
    brand: optionalText(pick(value, ["brand", "brandName"])) || "-",
    targetArea: optionalText(pick(value, ["targetArea", "location", "serviceArea"])) || "-",
    step: optionalText(pick(value, ["step", "registrationStage", "status"])) || "Pending",
    submittedAt: parsedDate,
    amount,
    paidAmount,
    balance: balance ?? (amount === null ? null : Math.max(0, amount - paidAmount)),
    hasVideo: pick(value, ["hasVideo", "videoUploaded"]) === true,
    hasBanner: pick(value, ["hasBanner", "bannerUploaded"]) === true,
  };
}

function parseClient(value: unknown): UnfinishedRegistration {
  if (!record(value) || !Array.isArray(value.drafts))
    throw new Error("The unfinished registration response was invalid.");
  return {
    clientId: optionalText(pick(value, ["clientId", "id", "userId"])),
    name: optionalText(pick(value, ["name", "clientName"])),
    email: optionalText(pick(value, ["email", "clientEmail"])),
    phone: optionalText(pick(value, ["phone", "mobile", "phoneNumber"])),
    drafts: value.drafts.map(parseDraft),
  };
}

function parsePendingRegistration(value: unknown): UnfinishedRegistration {
  if (!record(value)) throw new Error("The unfinished registration response was invalid.");
  return {
    clientId: optionalText(pick(value, ["clientId", "id", "userId"])),
    name: optionalText(pick(value, ["name", "clientName"])),
    email: optionalText(pick(value, ["email", "clientEmail"])),
    phone: optionalText(pick(value, ["phone", "mobile", "phoneNumber"])),
    drafts: [parseDraft(value)],
  };
}

function registrationList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (!record(value)) return [];
  if (Array.isArray(value.items)) return value.items;
  const nested = pick(value, ["pendingRegistrations", "registrations", "results"]);
  return Array.isArray(nested) ? nested : [];
}

export async function getUnfinishedRegistrations(): Promise<UnfinishedRegistration[]> {
  const body = await request("/admin/pending-registrations", {}, { absolutePath: true });
  const list = registrationList(body);
  if (!list.length) return [];

  const byClient = new Map<string, UnfinishedRegistration>();
  list.forEach((entry, index) => {
    const parsed = record(entry) && Array.isArray(entry.drafts)
      ? parseClient(entry)
      : parsePendingRegistration(entry);
    const key = parsed.clientId || parsed.email || parsed.phone || `client-${index + 1}`;
    const existing = byClient.get(key);
    if (existing) {
      existing.drafts.push(...parsed.drafts);
      if (!existing.clientId) existing.clientId = parsed.clientId;
      if (!existing.name) existing.name = parsed.name;
      if (!existing.email) existing.email = parsed.email;
      if (!existing.phone) existing.phone = parsed.phone;
      return;
    }
    byClient.set(key, {
      ...parsed,
      clientId: parsed.clientId || key,
      name: parsed.name || "Unknown client",
      email: parsed.email || "",
      phone: parsed.phone || "",
    });
  });

  return [...byClient.values()];
}

function parseFollowUp(value: unknown): ClientFollowUp {
  if (!record(value)
    || (value.channel !== "note" && value.channel !== "email" && value.channel !== "sms")
    || (value.status !== "Saved" && value.status !== "Pending" && value.status !== "Accepted"
      && value.status !== "Failed" && value.status !== "Unknown"))
    throw new Error("The client follow-up history was invalid.");
  return {
    id: text(value.id), channel: value.channel, status: value.status,
    subject: text(value.subject), message: text(value.message), recipient: text(value.recipient),
    error: value.error === null ? null : text(value.error),
    by: text(value.by), createdAt: date(value.createdAt),
    nextFollowUpAt: value.nextFollowUpAt === null ? null : date(value.nextFollowUpAt),
  };
}

export async function getClientFollowUps(clientId: string): Promise<ClientFollowUp[]> {
  const body = await request(`/clients/${encodeURIComponent(clientId)}/follow-ups`);
  if (!Array.isArray(body)) throw new Error("Client follow-up history could not be loaded.");
  return body.map(parseFollowUp);
}

export async function saveClientFollowUp(
  clientId: string,
  payload: {
    requestId: string;
    channel: FollowUpChannel;
    subject: string;
    message: string;
    nextFollowUpAt: string | null;
  },
): Promise<ClientFollowUp> {
  return parseFollowUp(await request(`/clients/${encodeURIComponent(clientId)}/follow-ups`, {
    method: "POST", body: JSON.stringify(payload),
  }));
}
