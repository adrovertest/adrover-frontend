import { send } from "./advertisementApi";

export type ClientProfile = {
  name: string;
  email: string;
  phone: string;
  businessName: string | null;
  preferredServiceArea: string | null;
};

export type ClientPayment = {
  id: string;
  orderId: string;
  paymentId: string | null;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  createdAt: string;
  processedAt: string | null;
  advertisementName: string | null;
};

export type PaymentHistoryPage = {
  items: ClientPayment[];
  total: number;
  skip: number;
  take: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function field(
  record: Record<string, unknown>,
  camel: string,
  pascal: string,
): unknown {
  return record[camel] ?? record[pascal];
}

function requiredString(value: unknown): value is string {
  return typeof value === "string";
}

function parseProfile(value: unknown): ClientProfile {
  if (!isRecord(value)) throw new Error("Invalid profile");
  const name = field(value, "name", "Name");
  const email = field(value, "email", "Email");
  const phone = field(value, "phone", "Phone");
  if (
    !requiredString(name) ||
    !requiredString(email) ||
    !requiredString(phone)
  ) {
    throw new Error("Invalid profile");
  }
  return {
    name, email, phone,
    businessName: nullableString(field(value, "businessName", "BusinessName")),
    preferredServiceArea: nullableString(field(value, "preferredServiceArea", "PreferredServiceArea")),
  };
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function parsePayment(value: unknown): ClientPayment | null {
  if (!isRecord(value)) return null;
  const id = field(value, "id", "Id");
  const rawAmount = field(value, "amount", "Amount");
  const amount = typeof rawAmount === "string" ? Number(rawAmount) : rawAmount;
  const rawStatus = field(value, "status", "Status");
  const createdAt = field(value, "createdAt", "CreatedAt");
  if (
    !requiredString(id) ||
    typeof amount !== "number" ||
    !Number.isFinite(amount)
  ) {
    return null;
  }
  return {
    id,
    orderId: nullableString(field(value, "orderId", "OrderId")) ?? "",
    paymentId: nullableString(field(value, "paymentId", "PaymentId")),
    amount,
    currency: nullableString(field(value, "currency", "Currency")) || "INR",
    status:
      typeof rawStatus === "string" && rawStatus
        ? rawStatus
        : typeof rawStatus === "number"
          ? String(rawStatus)
          : "Pending",
    paymentMethod:
      nullableString(field(value, "paymentMethod", "PaymentMethod")) ?? "",
    createdAt: typeof createdAt === "string" ? createdAt : "",
    processedAt: nullableString(field(value, "processedAt", "ProcessedAt")),
    advertisementName: nullableString(
      field(value, "advertisementName", "AdvertisementName"),
    ),
  };
}

export async function getClientProfile(): Promise<ClientProfile> {
  try {
    return parseProfile(await send("/api/Users/me", { method: "GET" }));
  } catch {
    throw new Error("We couldn't load your profile. Please try again.");
  }
}

export async function updateClientProfile(
  name: string,
): Promise<ClientProfile> {
  try {
    return parseProfile(
      await send("/api/Users/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }),
    );
  } catch {
    throw new Error("We couldn't save your changes. Please try again.");
  }
}

export async function getClientPaymentHistory(
  pageNumber: number,
  pageSize = 10,
): Promise<PaymentHistoryPage> {
  try {
    const query = new URLSearchParams({
      pageNumber: String(pageNumber),
      pageSize: String(pageSize),
    });
    const value = await send(`/api/Payments/history?${query.toString()}`, {
      method: "GET",
    });
    if (!isRecord(value)) throw new Error("Invalid payment history");
    const items = field(value, "items", "Items");
    if (!Array.isArray(items)) throw new Error("Invalid payment history");
    const parsed = items
      .map(parsePayment)
      .filter((item): item is ClientPayment => item !== null);
    const num = (v: unknown, fallback: number) =>
      typeof v === "number" && Number.isFinite(v) ? v : fallback;
    return {
      items: parsed,
      total: num(field(value, "total", "Total"), parsed.length),
      skip: num(field(value, "skip", "Skip"), (pageNumber - 1) * pageSize),
      take: num(field(value, "take", "Take"), pageSize),
    };
  } catch (failure) {
    if (failure instanceof Error && /session|sign in|connect/i.test(failure.message))
      throw failure;
    throw new Error("We couldn't load your payment history. Please try again.");
  }
}
