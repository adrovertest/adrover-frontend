import { useCallback, useRef, useState, type FormEvent } from "react";
import type { ClientCampaign } from "../lib/campaignModel";
import {
  getCampaignRefunds,
  recordCashRefund,
  rejectAdminCampaign,
} from "../lib/adminCampaignApi";
import { useClientResource } from "../lib/useClientResource";
import { moneyFormat } from "../lib/campaign";

export function CampaignRejection({
  ad,
  onChanged,
}: {
  ad: ClientCampaign;
  onChanged: () => void;
}) {
  const load = useCallback(() => getCampaignRefunds(ad.id), [ad.id]);
  const { data, loading, error: loadError, refresh } = useClientResource(load);
  const [reason, setReason] = useState(ad.rejectionReason ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cashNote, setCashNote] = useState("");
  const [cashConfirmed, setCashConfirmed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const rejected =
    ad.status === "Rejected" || data?.advertisementStatus === "Rejected";
  const canRetry = data?.refunds.some(
    (refund) =>
      refund.paymentMethod !== "Cash" &&
      !refund.refundId &&
      (refund.status === "Unknown" ||
        refund.status === "Failed" ||
        refund.status === "NotRequested"),
  );
  const canReject =
    ad.status === "Pending approval" || ad.status === "Approved";
  const cashPending = data?.refunds.some(
    (refund) => refund.paymentMethod === "Cash" && refund.status !== "Processed",
  );
  // Unpaid campaigns have nothing to refund, so a refund-status load failure must not block them.
  const blockedByLoad = Boolean(loadError) && ad.paidAmount > 0;

  async function submitCashRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !cashConfirmed || !cashNote.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await recordCashRefund(ad.id, cashNote.trim());
      setCashNote("");
      setCashConfirmed(false);
      setNotice("Manual cash refund recorded. You can now reject the campaign.");
      refresh();
      onChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not record the cash refund.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!confirmed || !reason.trim()) {
      setError("Enter a rejection reason and confirm the automatic refund.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await rejectAdminCampaign(ad.id, reason.trim());
      setNotice(
        "Advertisement rejected. Check each refund status below; pending refunds are not yet completed.",
      );
      setConfirmed(false);
      dialogRef.current?.close();
      refresh();
      onChanged();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The outcome is unconfirmed. Refresh before retrying.",
      );
      refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="dashboard-panel admin-section admin-campaign-rejection"
      aria-label="Rejection and refund"
    >
      <div className="dashboard-panel-heading">
        <div>
          <h2>{rejected ? "Rejection & refund status" : "Reject campaign"}</h2>
          <p>
            Razorpay payments are refunded through Razorpay. Cash must be
            returned and recorded before rejection.
          </p>
        </div>
      </div>
      <p>
        Unpaid campaigns have no refund. Campaigns that have started or have
        external schedules cannot be rejected here.
      </p>
      <p>Recorded paid amount: {moneyFormat.format(ad.paidAmount)}</p>
      {loading && <p role="status">Loading refund status...</p>}
      {loadError && (
        <p className="error" role="alert">
          {loadError}
        </p>
      )}
      {data && data.refunds.length === 0 && (
        <p>
          No captured payment is recorded. Any payment captured after rejection
          will also be submitted for refund.
        </p>
      )}
      {data?.refunds.map((refund) => (
        <article key={refund.paymentRecordId}>
          <p>
            <strong>
              {refund.currency} {refund.amount.toFixed(2)} - {refund.status}
            </strong>
          </p>
          {refund.refundId && <p>Razorpay refund ID: {refund.refundId}</p>}
          {refund.status === "Pending" && (
            <p>Razorpay accepted the refund; processing is not complete.</p>
          )}
          {refund.status === "Processed" && refund.paymentMethod === "Cash" && (
            <p>A SuperAdmin recorded that the cash was returned manually.</p>
          )}
          {refund.status === "Processed" && refund.paymentMethod !== "Cash" && (
            <p>
              Razorpay reports this refund as processed. Bank credit timing may
              vary.
            </p>
          )}
          {refund.status === "Unknown" && (
            <p>
              Do not create a separate refund. Refresh or retry this original
              rejection safely.
            </p>
          )}
          {refund.error && (
            <p className="error" role="alert">
              {refund.error}
            </p>
          )}
        </article>
      ))}
      {cashPending && (
        <form onSubmit={submitCashRefund}>
          <p>Rejection is blocked until the cash is returned outside Adrover and recorded here.</p>
          <div className="field">
            <label htmlFor="cash-refund-note">Refund reference or note</label>
            <input id="cash-refund-note" required maxLength={500} value={cashNote} onChange={(event) => setCashNote(event.target.value)} />
          </div>
          <label>
            <input type="checkbox" required checked={cashConfirmed} onChange={(event) => setCashConfirmed(event.target.checked)} />
            I confirm the full cash payment has already been returned.
          </label>
          <button className="button ghost small" type="submit" disabled={busy || !cashConfirmed}>Record cash refund</button>
        </form>
      )}
      <button
        className="button ghost small"
        type="button"
        disabled={busy || loading}
        onClick={() => {
          refresh();
          onChanged();
        }}
      >
        Refresh refund status
      </button>
      {((canReject && !rejected) || (rejected && canRetry)) && (
        <button
          type="button"
          className="button small admin-reject-button"
          disabled={busy || loading || blockedByLoad || Boolean(cashPending)}
          onClick={() => dialogRef.current?.showModal()}
        >
          {rejected ? "Retry original refund" : "Reject campaign"}
        </button>
      )}
      {ad.rejectionReason && <p>Reason: {ad.rejectionReason}</p>}
      {notice && <p role="status">{notice}</p>}
      {error && !dialogRef.current?.open && <p className="error" role="alert">{error}</p>}
      <dialog
        ref={dialogRef}
        className="admin-rejection-dialog"
        aria-labelledby="rejection-dialog-title"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        onClose={() => {
          setConfirmed(false);
          setError("");
        }}
      >
        <h2 id="rejection-dialog-title">
          {rejected ? "Retry original refund" : "Reject campaign"}
        </h2>
        <p>
          {ad.name}: captured online payments will be submitted for a full
          Razorpay refund. Cash refunds must already have been returned and
          recorded. Online refund processing is not immediate.
        </p>
        <form onSubmit={submit}>
          <fieldset disabled={busy || loading || blockedByLoad}>
            <div className="field">
              <label htmlFor="rejection-reason">Rejection reason</label>
              <textarea
                id="rejection-reason"
                required
                maxLength={1000}
                value={reason}
                readOnly={rejected}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
            <label className="admin-confirm">
              <input
                type="checkbox"
                required
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              <span>
                I confirm rejection and the required refund of every captured
                campaign payment.
              </span>
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="admin-rejection-actions">
              <button
                type="submit"
                className="button small admin-reject-button"
                disabled={rejected && !canRetry}
              >
                {busy
                  ? "Processing..."
                  : rejected
                    ? "Retry original refund"
                    : "Reject & refund"}
              </button>
            </div>
          </fieldset>
          <button
            type="button"
            className="button ghost small admin-rejection-cancel"
            disabled={busy}
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
        </form>
        {blockedByLoad && (
          <p className="error" role="alert">
            {loadError} Close this dialog and refresh the refund status.
          </p>
        )}
      </dialog>
    </section>
  );
}
