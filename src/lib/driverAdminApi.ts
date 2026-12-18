import { getAdminToken, redirectToAdminLogin, type CabDriver } from "./admin";
import type {
  Earnings,
  IssueDetail,
  IssueSummary,
  Payment,
} from "../driver/api";

const baseUrl = (
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "https://localhost:7100" : "")
)
  .trim()
  .replace(/\/$/, "");
const driversRoot = "/api/v1/drivers";

export function generateDriverPassword(_details: {
  name: string;
  car: string;
  phone: string;
}): string {
  const random = new Uint16Array(1);
  crypto.getRandomValues(random);
  return String(random[0] % 10000).padStart(4, "0");
}

type BackendDriver = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  vehicleNumber: string;
  vehicleModel: string;
  serviceArea: string;
  screenId: string;
  status: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toCabDriver(value: BackendDriver): CabDriver {
  return {
    id: value.id,
    driver: value.fullName,
    car: value.vehicleNumber,
    model: value.vehicleModel,
    phone: value.phone,
    email: value.email,
    area: value.serviceArea,
    screenId: value.screenId,
    status: parseStatus(value.status),
  };
}

function parseStatus(status: string): CabDriver["status"] {
  if (
    status === "Available" ||
    status === "Assigned" ||
    status === "Maintenance"
  )
    return status;
  throw new Error("The driver directory returned an invalid availability.");
}

function toBackendPayload(input: Omit<CabDriver, "id">) {
  return {
    fullName: input.driver,
    phone: input.phone,
    email: input.email,
    vehicleNumber: input.car,
    vehicleModel: input.model,
    serviceArea: input.area,
    screenId: input.screenId,
    status: input.status,
  };
}

async function send(path: string, init: RequestInit): Promise<unknown> {
  const token = getAdminToken();
  if (!token) throw new Error("Sign in to the admin portal to continue.");
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${driversRoot}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new Error(
      "Could not connect to Adrover. Check your connection and try again.",
    );
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Non-JSON body; the status code is enough.
  }
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      redirectToAdminLogin();
      throw new Error("Your admin session has expired. Sign in again to continue.");
    }
    const record =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : null;
    const nested =
      record && typeof record.error === "object" && record.error !== null
        ? (record.error as Record<string, unknown>)
        : null;
    const message =
      record && typeof record.message === "string" && record.message
        ? record.message
        : nested && typeof nested.message === "string" && nested.message
          ? nested.message
          : "We could not complete your request. Please try again.";
    throw new Error(message);
  }
  return typeof body === "object" && body !== null && "data" in body
    ? body.data
    : body;
}

/** Loads the driver directory from the database. */
export async function listDrivers(): Promise<CabDriver[]> {
  const data = await send("", { method: "GET" });
  if (!Array.isArray(data))
    throw new Error("The driver directory could not be loaded.");
  return (data as BackendDriver[]).map(toCabDriver);
}

export type InactiveDriver = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  vehicleNumber: string;
  vehicleModel: string;
  serviceArea: string;
  licenseImageUrl: string;
  licenseImageName: string;
};

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toInactiveDriver(raw: unknown): InactiveDriver {
  const r = isRecord(raw) ? raw : {};
  const licenseImageUrl =
    asString(r.licenseImageUrl) ||
    asString(r.licenseImage) ||
    asString(r.licenseUrl) ||
    asString(r.license);
  const derivedName = licenseImageUrl
    ? licenseImageUrl.split("/").pop()?.split("?")[0] ?? "license-image"
    : "";
  const licenseImageName =
    asString(r.licenseImageName) ||
    asString(r.licenseFileName) ||
    asString(r.fileName) ||
    derivedName;

  return {
    id: asString(r.id),
    fullName: asString(r.fullName) || asString(r.name) || asString(r.driver),
    phone: asString(r.phone),
    email: asString(r.email),
    vehicleNumber: asString(r.vehicleNumber) || asString(r.car),
    vehicleModel: asString(r.vehicleModel) || asString(r.model),
    serviceArea: asString(r.serviceArea) || asString(r.area),
    licenseImageUrl,
    licenseImageName,
  };
}

/** Loads inactive/pending-approval drivers from /api/v1/drivers/inactive. */
export async function listInactiveDrivers(): Promise<InactiveDriver[]> {
  const data = await send("/inactive", { method: "GET" });
  const list = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.drivers)
      ? data.drivers
      : isRecord(data) && Array.isArray(data.items)
        ? data.items
        : null;
  if (!list) {
    throw new Error("The inactive drivers list could not be loaded.");
  }
  return list.map(toInactiveDriver);
}

export async function approveDriver(id: string): Promise<void> {
  await send(`/${encodeURIComponent(id)}/approve`, { method: "POST" });
}

export async function rejectDriver(id: string): Promise<void> {
  await send(`/${encodeURIComponent(id)}/reject`, { method: "POST" });
}

/** Creates a driver with a one-time generated password; only its hash is stored. */
export async function saveNewDriver(
  input: Omit<CabDriver, "id">,
  password: string,
): Promise<void> {
  await send("", {
    method: "POST",
    body: JSON.stringify({ ...toBackendPayload(input), password }),
  });
}

/** Updates driver details, including the editable screen ID. */
export async function saveDriverUpdate(
  id: string,
  input: Omit<CabDriver, "id">,
  password?: string,
): Promise<void> {
  await send(`/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({
      ...toBackendPayload(input),
      ...(password ? { password } : {}),
    }),
  });
}

export type DriverAssignment = {
  id: string;
  advertisementId: string;
  name: string;
  scheduledAt: string;
  targetPlays: number;
  ratePerPlay: number;
  status: "assigned" | "paused" | "completed";
  playsCompleted: number;
};

export type DriverOperations = {
  campaigns: { id: string; name: string; startDate: string; endDate: string }[];
  assignments: DriverAssignment[];
  earnings: Earnings;
  payouts: Payment[];
  issues: { summary: IssueSummary; confirmed: boolean }[];
};

export async function getDriverOperations(
  id: string,
): Promise<DriverOperations> {
  const data = await send(`/${encodeURIComponent(id)}/operations`, {
    method: "GET",
  });
  if (
    typeof data !== "object" ||
    data === null ||
    !("campaigns" in data) ||
    !Array.isArray(data.campaigns) ||
    !("assignments" in data) ||
    !Array.isArray(data.assignments) ||
    !("payouts" in data) ||
    !Array.isArray(data.payouts) ||
    !("issues" in data) ||
    !Array.isArray(data.issues) ||
    !("earnings" in data) ||
    typeof data.earnings !== "object" ||
    data.earnings === null
  )
    throw new Error("The driver operations response was invalid.");
  return data as DriverOperations;
}

export async function updateDriverOperation(
  id: string,
  path: string,
  method: "POST" | "PUT",
  body: Record<string, unknown>,
): Promise<void> {
  await send(`/${encodeURIComponent(id)}${path}`, {
    method,
    body: JSON.stringify(body),
  });
}

export async function scheduleDriverPayout(
  id: string,
  payload: {
    transactionId: string;
    amount: number;
    periodStart: string;
    periodEnd: string;
    scheduledAt: string;
  },
): Promise<void> {
  await send(`/${encodeURIComponent(id)}/payouts`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function saveDriverPaymentDetails(
  id: string,
  payload: {
    paymentMonth: string;
    transactionId: string;
    amount: number;
    note: string;
    scheduledAt: string;
  },
): Promise<void> {
  await send(`/${encodeURIComponent(id)}/payouts`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateDriverPayout(
  id: string,
  payoutId: string,
  payload: {
    status: "pending" | "processing" | "released" | "failed";
    reference: string | null;
  },
): Promise<void> {
  await send(`/${encodeURIComponent(id)}/payouts/${encodeURIComponent(payoutId)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export type DriverPayoutHistoryEntry = {
  paymentMonth: string;
  transactionId: string;
  amount: number;
  note: string | null;
  scheduledAt: string;
};

export type DriverPayoutRecord = DriverPayoutHistoryEntry & {
  driverId: string;
  driverName: string | null;
  vehicleNumber: string | null;
  status: string;
  reference: string | null;
};

export async function getAllDriverPayouts(): Promise<DriverPayoutRecord[]> {
  const data = await send("/payouts", { method: "GET" });
  const list = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.items)
      ? data.items
      : isRecord(data) && Array.isArray(data.payouts)
        ? data.payouts
        : null;
  if (!list) throw new Error("Driver payouts could not be loaded.");

  return list.map((entry) => {
    if (!isRecord(entry)) throw new Error("Driver payouts response was invalid.");
    const driverId =
      typeof entry.driverId === "string"
        ? entry.driverId
        : typeof entry.driverID === "string"
          ? entry.driverID
          : typeof entry.driver === "object" && entry.driver !== null && "id" in entry.driver && typeof entry.driver.id === "string"
            ? entry.driver.id
            : "";
    const driverRecord = isRecord(entry.driver) ? entry.driver : null;
    const driverName =
      typeof entry.driverName === "string"
        ? entry.driverName
        : typeof entry.driverFullName === "string"
          ? entry.driverFullName
          : driverRecord && typeof driverRecord.fullName === "string"
            ? driverRecord.fullName
            : null;
    const vehicleNumber =
      typeof entry.vehicleNumber === "string"
        ? entry.vehicleNumber
        : typeof entry.car === "string"
          ? entry.car
          : driverRecord && typeof driverRecord.vehicleNumber === "string"
            ? driverRecord.vehicleNumber
            : null;
    const paymentMonth =
      typeof entry.paymentMonth === "string" && entry.paymentMonth
        ? entry.paymentMonth
        : typeof entry.month === "string" && entry.month
          ? entry.month
          : "";
    const transactionId =
      typeof entry.transactionId === "string"
        ? entry.transactionId
        : typeof entry.paymentId === "string"
          ? entry.paymentId
          : "";
    const amountValue = entry.amount ?? entry.paymentAmount ?? entry.payoutAmount ?? null;
    const amount = typeof amountValue === "number"
      ? amountValue
      : typeof amountValue === "string"
        ? Number(amountValue)
        : NaN;
    const scheduledAtValue = entry.scheduledAt ?? entry.paymentDate ?? entry.paidAt ?? null;
    const scheduledAt = typeof scheduledAtValue === "string" && scheduledAtValue ? scheduledAtValue : "-";
    const note = typeof entry.note === "string"
      ? entry.note
      : typeof entry.reference === "string"
        ? entry.reference
        : null;
    const status = typeof entry.status === "string" ? entry.status : "";
    if (!driverId || !paymentMonth || !transactionId || !Number.isFinite(amount)) {
      throw new Error("Driver payouts response was invalid.");
    }
    return {
      driverId,
      driverName,
      vehicleNumber,
      paymentMonth,
      transactionId,
      amount,
      note,
      scheduledAt,
      status,
      reference: typeof entry.reference === "string" ? entry.reference : null,
    };
  });
}

export async function getDriverPayoutHistory(
  id: string,
): Promise<DriverPayoutHistoryEntry[]> {
  const data = await send(`/${encodeURIComponent(id)}/payouts/history`, {
    method: "GET",
  });
  const list = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.items)
      ? data.items
      : null;
  if (!list) {
    throw new Error("Driver payout history could not be loaded.");
  }
  return list.map((entry) => {
    if (!isRecord(entry)) {
      throw new Error("Driver payout history response was invalid.");
    }
    const paymentMonth =
      typeof entry.paymentMonth === "string" && entry.paymentMonth
        ? entry.paymentMonth
        : typeof entry.month === "string" && entry.month
          ? entry.month
          : "";
    const transactionId =
      typeof entry.transactionId === "string"
        ? entry.transactionId
        : typeof entry.paymentId === "string"
          ? entry.paymentId
          : "";
    const amountValue =
      entry.amount ?? entry.paymentAmount ?? entry.payoutAmount ?? null;
    const amount =
      typeof amountValue === "number"
        ? amountValue
        : typeof amountValue === "string"
          ? Number(amountValue)
          : NaN;
    const note =
      typeof entry.note === "string"
        ? entry.note
        : typeof entry.reference === "string"
          ? entry.reference
          : null;
    const scheduledAtValue = entry.scheduledAt ?? entry.paymentDate ?? null;
    const scheduledAt =
      typeof scheduledAtValue === "string" && scheduledAtValue
        ? scheduledAtValue
        : "-";
    if (!paymentMonth || !transactionId || !Number.isFinite(amount))
      throw new Error("Driver payout history response was invalid.");
    return {
      paymentMonth,
      transactionId,
      amount,
      note,
      scheduledAt,
    };
  });
}

export async function sendDriverNotification(
  id: string,
  payload: { title: string; message: string },
): Promise<void> {
  await send(`/${encodeURIComponent(id)}/notifications`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getDriverIssue(
  id: string,
  issueId: string,
): Promise<IssueDetail> {
  const data = await send(
    `/${encodeURIComponent(id)}/issues/${encodeURIComponent(issueId)}`,
    { method: "GET" },
  );
  if (
    typeof data !== "object" ||
    data === null ||
    !("id" in data) ||
    data.id !== issueId ||
    !("history" in data) ||
    !Array.isArray(data.history)
  )
    throw new Error("The driver issue response was invalid.");
  return data as IssueDetail;
}
