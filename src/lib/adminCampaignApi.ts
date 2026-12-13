import { getAdminToken, redirectToAdminLogin } from "./admin";

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? "https://localhost:7100")
  .trim()
  .replace(/\/$/, "");
export const hasAdminCampaignApi = Boolean(baseUrl);

export type CampaignRefund = {
  paymentRecordId: string;
  refundId: string | null;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: "NotRequested" | "Pending" | "Processed" | "Failed" | "Unknown";
  error: string | null;
};
export type CampaignRefundSummary = {
  advertisementId: string;
  advertisementStatus: string;
  refunds: CampaignRefund[];
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function request(
  path: string,
  body?: Record<string, string | boolean>,
): Promise<unknown> {
  if (!baseUrl)
    throw new Error("Connect the backend to manage campaign approvals.");
  const token = getAdminToken();
  if (!token) throw new Error("Sign in as a SuperAdmin to manage campaigns.");
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/admin/advertisements/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error(
      "Could not confirm the campaign decision. Refresh before retrying.",
    );
  }
  const responseBody: unknown = await response.json().catch(() => null);
  if (!response.ok || !record(responseBody) || responseBody.success !== true) {
    if (response.status === 401 || response.status === 403) {
      redirectToAdminLogin();
      throw new Error("Your SuperAdmin session has expired. Sign in again.");
    }
    const error =
      record(responseBody) && record(responseBody.error)
        ? responseBody.error.message
        : record(responseBody) ? responseBody.message : null;
    throw new Error(
      typeof error === "string"
        ? error
        : "Could not confirm the campaign decision. Refresh before retrying.",
    );
  }
  return responseBody.data;
}

export async function recordCashRefund(id: string, note: string): Promise<void> {
  await request(`${encodeURIComponent(id)}/cash-refund`, { note });
}

export async function approveAdminCampaign(id: string): Promise<void> {
  const result = await request(`${encodeURIComponent(id)}/approve`, {
    advertisementId: id,
    isApproved: true,
  });
  if (!record(result) || result.id !== id || result.status !== "Approved")
    throw new Error(
      "Approval was not confirmed. Refresh this campaign before retrying.",
    );
}

export async function rejectAdminCampaign(
  id: string,
  reason: string,
): Promise<void> {
  const result = await request(`${encodeURIComponent(id)}/reject`, {
    rejectionReason: reason,
  });
  if (!record(result) || result.id !== id || result.status !== "Rejected")
    throw new Error(
      "Rejection was not confirmed. Refresh this campaign before retrying.",
    );
}

export async function getAdminCampaignCreative(
  id: string,
): Promise<{ videoUrl: string | null; imageUrl: string | null }> {
  const value = await request(`${encodeURIComponent(id)}/creative`);
  if (!record(value))
    throw new Error("The creative could not be loaded. Please try again.");
  const url = (input: unknown) => {
    if (typeof input !== "string" || !input) return null;
    const link = new URL(input);
    return link.protocol === "https:" ? link.href : null;
  };
  return { videoUrl: url(value.videoUrl), imageUrl: url(value.imageUrl) };
}

export async function getCampaignRefunds(
  id: string,
): Promise<CampaignRefundSummary> {
  const value = await request(`${encodeURIComponent(id)}/refunds`);
  if (
    !record(value) ||
    value.advertisementId !== id ||
    typeof value.advertisementStatus !== "string" ||
    !Array.isArray(value.refunds)
  )
    throw new Error(
      "Refund status could not be read. Refresh before retrying.",
    );
  return {
    advertisementId: id,
    advertisementStatus: value.advertisementStatus,
    refunds: value.refunds.map((entry: unknown) => {
      if (
        !record(entry) ||
        typeof entry.paymentRecordId !== "string" ||
        (entry.refundId !== null && typeof entry.refundId !== "string") ||
        typeof entry.amount !== "number" ||
        !Number.isFinite(entry.amount) ||
        entry.amount <= 0 ||
        typeof entry.currency !== "string" ||
        (entry.paymentMethod != null &&
          typeof entry.paymentMethod !== "string") ||
        (entry.error !== null && typeof entry.error !== "string") ||
        (entry.status !== "NotRequested" &&
          entry.status !== "Pending" &&
          entry.status !== "Processed" &&
          entry.status !== "Failed" &&
          entry.status !== "Unknown")
      )
        throw new Error(
          "Refund details could not be read. Refresh before retrying.",
        );
      return {
        paymentRecordId: entry.paymentRecordId,
        refundId: entry.refundId,
        amount: entry.amount,
        currency: entry.currency,
        paymentMethod:
          typeof entry.paymentMethod === "string" ? entry.paymentMethod : "",
        status: entry.status,
        error: entry.error,
      };
    }),
  };
}
