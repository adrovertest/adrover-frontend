import { useRef, useState, type FormEvent } from "react";
import type { ClientCampaign } from "../lib/campaignModel";
import { approveAdminCampaign } from "../lib/adminCampaignApi";
import { moneyFormat, numberFormat } from "../lib/campaign";

export function CampaignApproval({
  ad,
  onApproved,
}: {
  ad: ClientCampaign;
  onApproved: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!confirmed) {
      setError("Confirm that you have reviewed the campaign before approval.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await approveAdminCampaign(ad.id);
      dialogRef.current?.close();
      onApproved();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The campaign approval could not be confirmed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="dashboard-panel admin-section admin-campaign-approval"
      aria-labelledby="campaign-approval-heading"
    >
      <div className="dashboard-panel-heading">
        <div>
          <h2 id="campaign-approval-heading">Approve campaign</h2>
          <p>Review the requested delivery and amount before approving.</p>
        </div>
        <span className="campaign-status campaign-status-pending-approval">
          Pending approval
        </span>
      </div>
      <dl className="admin-campaign-summary">
        <div>
          <dt>Requested plays</dt>
          <dd>{numberFormat.format(ad.target)}</dd>
        </div>
        <div>
          <dt>Campaign amount</dt>
          <dd>{moneyFormat.format(ad.amount)}</dd>
        </div>
      </dl>
      <button
        className="button yellow small"
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        Approve campaign
      </button>
      <dialog
        ref={dialogRef}
        className="admin-rejection-dialog"
        aria-labelledby="approval-dialog-title"
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        onClose={() => {
          setConfirmed(false);
          setError("");
        }}
      >
        <h2 id="approval-dialog-title">Approve campaign</h2>
        <p>
          {ad.name}: {numberFormat.format(ad.target)} plays for{" "}
          {moneyFormat.format(ad.amount)}.
        </p>
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <label className="admin-confirm">
              <input
                type="checkbox"
                checked={confirmed}
                required
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              <span>
                I have reviewed this campaign. Approval does not collect
                payment or start the campaign.
              </span>
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="admin-rejection-actions">
              <button className="button yellow small" type="submit">
                {busy ? "Approving..." : "Confirm approval"}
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
      </dialog>
    </section>
  );
}
