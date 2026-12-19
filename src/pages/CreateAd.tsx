import { useEffect, useRef, useState, type FormEvent } from "react";
import { PortalSidebar } from "../components/PortalSidebar";
import { VideoPreview } from "../components/VideoPreview";
import {
  createAdvertisement,
  getRegistrationDraft,
  saveRegistrationDraft,
  uploadAdvertisementVideo,
  uploadAdvertisementImage,
} from "../lib/advertisementApi";
import { payForCampaign } from "../lib/campaignPaymentApi";
import { TermsConsentModal } from "../components/TermsConsentModal";
import { dailyPlaysStep, isValidDailyPlays, tomorrowInIndia } from "../lib/campaign";
import { getDashboardDraftUrl, getDemoEmail, getSavedProfile } from "../lib/portal";
import { getClientAccess } from "../lib/clientAccess";
import { AdminCampaignPayment } from "../components/AdminCampaignPayment";
import { getClientProfile } from "../lib/clientAccountApi";

type PendingCampaign = {
  id: string;
  fileName: string;
  fileSize: number;
  lastModified: number;
  videoUploaded?: boolean;
  bannerName?: string;
  bannerSize?: number;
  bannerLastModified?: number;
};

type AdDetails = {
  name: string;
};

type CampaignPlan = {
  assignedCabs: string;
  playsPerDay: string;
  durationDays: string;
};

type ReviewDetails = {
  name: string;
  brand: string;
  description: string;
  targetArea: string;
};

const initialDetails: AdDetails = {
  name: "",
};

const initialPlan: CampaignPlan = {
  assignedCabs: "10",
  playsPerDay: "1000",
  durationDays: "7",
};

const initialReviewDetails: ReviewDetails = {
  name: "",
  brand: "",
  description: "",
  targetArea: "",
};

const playRate = 0.3;
const numberFormat = new Intl.NumberFormat("en-IN");
const moneyFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function getCreateAdDefaults() {
  try {
    const profile = getSavedProfile();
    return {
      brand: profile?.businessName ?? "",
      targetArea: profile?.area ?? "",
    };
  } catch {
    return { brand: "", targetArea: "" };
  }
}

function getCreateAdSavedProfile() {
  try {
    return getSavedProfile();
  } catch {
    return null;
  }
}

export function CreateAd() {
  const [showTerms, setShowTerms] = useState(false);
  const termsResolverRef = useRef<((agreed: boolean) => void) | null>(null);
  const clientAccess = getClientAccess();
  const [brand, setBrand] = useState(() => clientAccess ? "" : getCreateAdDefaults().brand);
  const [targetArea, setTargetArea] = useState(() => clientAccess ? "" : getCreateAdDefaults().targetArea);
  const [details, setDetails] = useState(initialDetails);
  const [plan, setPlan] = useState(initialPlan);
  const [banner, setBanner] = useState<File | null>(null);
  const [bannerError, setBannerError] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [pendingCampaign, setPendingCampaign] =
    useState<PendingCampaign | null>(null);
  const [completedCampaignId, setCompletedCampaignId] = useState("");
  const [adminCampaignDetails, setAdminCampaignDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [reviewStartDate, setReviewStartDate] = useState("");
  const [reviewConsent, setReviewConsent] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewDetails, setReviewDetails] = useState(initialReviewDetails);
  const [routeHash, setRouteHash] = useState(
    typeof window === "undefined" ? "" : window.location.hash.toLowerCase(),
  );
  const pendingKey = `adrover-pending-video:${getDemoEmail()}`;
  const adminCampaignKey = `adrover-admin-campaign:${getDemoEmail()}`;
  const savedProfile = getCreateAdSavedProfile();
  const assignedCabs = Number.parseInt(plan.assignedCabs, 10);
  const playsPerDay = Number.parseInt(plan.playsPerDay, 10);
  const durationDays = Number.parseInt(plan.durationDays, 10);
  const estimatedPlays =
    Number.isFinite(playsPerDay) && Number.isFinite(durationDays)
      ? playsPerDay * durationDays
      : 0;
  const estimatedAmount = estimatedPlays * playRate;

  useEffect(() => {
    if (!clientAccess) return;
    let active = true;
    getClientProfile().then((profile) => {
      if (!active) return;
      setBrand((value) => value || profile.businessName || "");
      setTargetArea((value) => value || profile.preferredServiceArea || "");
    }).catch(() => {
      if (active) setStatus("Client profile could not be loaded. Enter campaign details manually.");
    });
    return () => { active = false; };
  }, [clientAccess?.email]);

  useEffect(() => {
    if (clientAccess) {
      const savedId = sessionStorage.getItem(adminCampaignKey);
      if (savedId) {
        sessionStorage.removeItem(adminCampaignKey);
        window.location.replace(`view-ad.html?id=${encodeURIComponent(savedId)}`);
      }
      return;
    }
    try {
      const stored = sessionStorage.getItem(pendingKey);
      if (!stored) return;
      const value: unknown = JSON.parse(stored);
      if (
        typeof value !== "object" ||
        value === null ||
        !("id" in value) ||
        typeof value.id !== "string" ||
        !("fileName" in value) ||
        typeof value.fileName !== "string" ||
        !("fileSize" in value) ||
        typeof value.fileSize !== "number" ||
        !("lastModified" in value) ||
        typeof value.lastModified !== "number" ||
        ("videoUploaded" in value &&
          typeof value.videoUploaded !== "boolean") ||
        ("bannerName" in value &&
          (typeof value.bannerName !== "string" ||
            !("bannerSize" in value) ||
            typeof value.bannerSize !== "number" ||
            !("bannerLastModified" in value) ||
            typeof value.bannerLastModified !== "number"))
      ) {
        throw new Error(
          "The pending campaign details could not be read. Contact support before creating another campaign.",
        );
      }
      const restored: PendingCampaign = {
        id: value.id,
        fileName: value.fileName,
        fileSize: value.fileSize,
        lastModified: value.lastModified,
        videoUploaded: "videoUploaded" in value && value.videoUploaded === true,
        ...("bannerName" in value &&
        typeof value.bannerName === "string" &&
        "bannerSize" in value &&
        typeof value.bannerSize === "number" &&
        "bannerLastModified" in value &&
        typeof value.bannerLastModified === "number"
          ? {
              bannerName: value.bannerName,
              bannerSize: value.bannerSize,
              bannerLastModified: value.bannerLastModified,
            }
          : {}),
      };
      setPendingCampaign(restored);
      setStatus(
        `Your campaign is saved. Select ${restored.videoUploaded ? restored.bannerName : restored.fileName} to finish uploading.`,
      );
    } catch (failure) {
      setStorageError(true);
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to read pending campaign details. Contact support before creating another campaign.",
      );
    }
  }, [pendingKey, adminCampaignKey, clientAccess?.email]);

  useEffect(() => {
    if (!banner) {
      setBannerUrl("");
      return;
    }
    const url = URL.createObjectURL(banner);
    setBannerUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [banner]);

  useEffect(() => {
    const syncHash = () => setRouteHash(window.location.hash.toLowerCase());
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  function selectBanner(file?: File) {
    setBannerError("");
    if (!file) return;
    setBanner(null);
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setBannerError("Choose a PNG, JPEG or WebP banner image.");
      return;
    }
    if (!file.size || file.size > 5 * 1024 * 1024) {
      setBannerError("Choose a non-empty image of 5 MB or less.");
      return;
    }
    setBanner(file);
  }

  async function createCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (busy || completedCampaignId || storageError || !form.reportValidity())
      return;
    if (!pendingCampaign?.videoUploaded && !videoFile) {
      setError("Choose a valid video before submitting the campaign.");
      return;
    }
    if (!pendingCampaign?.bannerName && !banner) {
      setError("Choose a banner image before submitting the campaign.");
      return;
    }

    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const brand = String(data.get("brand") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    const targetArea = String(data.get("targetArea") ?? "").trim();
    const targetPlays = estimatedPlays;
    const approvalAmount = Number(estimatedAmount.toFixed(2));

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + Math.max(durationDays, 1) - 1);

    if (!pendingCampaign && (!name || !brand || !description || !targetArea)) {
      setError("Enter a name, brand, description and target area.");
      return;
    }
    if (
      !pendingCampaign &&
      (!Number.isInteger(assignedCabs) ||
        assignedCabs < 10 ||
        assignedCabs > 30 ||
        !isValidDailyPlays(plan.playsPerDay) ||
        !Number.isInteger(durationDays) ||
        durationDays < 7 ||
        !Number.isSafeInteger(targetPlays) ||
        targetPlays < 1 ||
        !Number.isFinite(approvalAmount) ||
        approvalAmount <= 0)
    ) {
      setError(
        "Enter a valid campaign plan: 10–30 cabs, plays per day in multiples of 1,000, and at least 7 days.",
      );
      return;
    }
    if (
      pendingCampaign &&
      !pendingCampaign.videoUploaded &&
      videoFile &&
      (pendingCampaign.fileName !== videoFile.name ||
        pendingCampaign.fileSize !== videoFile.size ||
        pendingCampaign.lastModified !== videoFile.lastModified)
    ) {
      setError(
        `Select the original video ${pendingCampaign.fileName} to retry this campaign.`,
      );
      return;
    }
    if (
      pendingCampaign?.bannerName &&
      (!banner ||
        banner.name !== pendingCampaign.bannerName ||
        banner.size !== pendingCampaign.bannerSize ||
        banner.lastModified !== pendingCampaign.bannerLastModified)
    ) {
      setError(
        `Select the original banner ${pendingCampaign.bannerName} to finish uploading.`,
      );
      return;
    }
    if (bannerError) {
      setError("Choose a valid banner or remove it before continuing.");
      return;
    }

    setBusy(true);
    setStatus("");
    setError("");
    let campaign = pendingCampaign;
    let campaignCreated = Boolean(campaign);
    try {
      if (!campaign) {
        if (!videoFile)
          throw new Error("Choose your video before submitting.");
        const created = await createAdvertisement({
          name,
          brand,
          description,
          targetArea,
          videoDurationSeconds:
            videoDuration && videoDuration > 0
              ? videoDuration
              : 30,
          startDate: start.toISOString(),
          endDate: end.toISOString(),
          targetPlays,
          assignedCabs,
          approvalAmount,
        });

        campaign = {
          id: created.id,
          fileName: videoFile.name,
          fileSize: videoFile.size,
          lastModified: videoFile.lastModified,
          ...(banner
            ? {
                bannerName: banner.name,
                bannerSize: banner.size,
                bannerLastModified: banner.lastModified,
              }
            : {}),
        };
        campaignCreated = true;
        setPendingCampaign(campaign);
      }

      sessionStorage.setItem(pendingKey, JSON.stringify(campaign));
      if (!campaign.videoUploaded) {
        if (!videoFile)
          throw new Error("Select your video to finish uploading.");
        await uploadAdvertisementVideo(campaign.id, videoFile);
        campaign = { ...campaign, videoUploaded: true };
        setPendingCampaign(campaign);
        sessionStorage.setItem(pendingKey, JSON.stringify(campaign));
      }
      if (campaign.bannerName) {
        if (!banner) throw new Error("Select your banner to finish uploading.");
        await uploadAdvertisementImage(campaign.id, banner);
      }
      setCompletedCampaignId(campaign.id);
      sessionStorage.removeItem(pendingKey);
      setPendingCampaign(null);
      setStatus(
        "Your campaign and creative are saved. You can follow its review in My advertisements.",
      );
    } catch (submissionError) {
      const message =
        submissionError instanceof Error
          ? submissionError.message
          : "The campaign could not be submitted.";
      setError(
        campaignCreated
          ? `${message} Your campaign is already saved. Retry the upload without creating another campaign.`
          : `${message} If the server may have received the request, confirm whether the campaign was created before trying again.`,
      );
      if (campaignCreated) {
        setStatus(
          "Your campaign is saved. Finish uploading its creative below.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const isReviewRoute = routeHash === "#review";
  const reviewAdvertiser =
    reviewDetails.brand ||
    [savedProfile?.accountName, savedProfile?.businessName]
      .filter(Boolean)
      .join(" · ");
  const reviewContact =
    [savedProfile?.email, savedProfile?.phone].filter(Boolean).join(" · ") ||
    reviewDetails.targetArea;
  const reviewPlanSummary = `${numberFormat.format(playsPerDay || 0)} plays per day × ${numberFormat.format(durationDays || 0)} days = ${numberFormat.format(estimatedPlays)} estimated 30-second plays; ${moneyFormat.format(estimatedAmount)} at ₹0.30 per play. Requested fleet: ${numberFormat.format(assignedCabs || 0)} cabs. Taxes and final placement details apply at checkout.`;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const minReviewStartDate = clientAccess
    ? tomorrowInIndia()
    : tomorrow.toISOString().split("T")[0];

  function openCreatePage() {
    window.location.hash = "";
    setRouteHash("");
  }

  async function continueToPayment() {
    if (!reviewStartDate) {
      setReviewError("Choose a requested campaign start date.");
      return;
    }
    if (!reviewConsent) {
      setReviewError("Agree to the campaign plan and payment terms to continue.");
      return;
    }

    const draftId = completedCampaignId || pendingCampaign?.id;
    if (!draftId) {
      setReviewError(
        "Create and upload the campaign files first, then continue to payment.",
      );
      return;
    }

    if (!videoFile) {
      setReviewError("Choose your video before continuing.");
      return;
    }

    if (!banner) {
      setReviewError("Choose your banner image before continuing.");
      return;
    }

    const requestedStartDate = new Date(reviewStartDate);
    requestedStartDate.setHours(0, 0, 0, 0);
    if (clientAccess ? reviewStartDate < minReviewStartDate : requestedStartDate < tomorrow) {
      setReviewError("Requested campaign start date must be from tomorrow onward.");
      return;
    }

    setBusy(true);
    try {
      await saveRegistrationDraft({
        id: draftId,
        name: reviewDetails.name || details.name.trim(),
        brand: reviewDetails.brand,
        targetArea: reviewDetails.targetArea,
        videoDurationSeconds:
          videoDuration && videoDuration > 0
            ? videoDuration
            : 30,
        days: plan.durationDays,
        dailyPlays: plan.playsPerDay,
        cabs: plan.assignedCabs,
        startDate: requestedStartDate.toISOString().split("T")[0],
        step: "payment",
        consent: reviewConsent,
      });
      await getRegistrationDraft(draftId);

      const agreed = await new Promise<boolean>((resolve) => {
        termsResolverRef.current = resolve;
        setShowTerms(true);
      });
      if (!agreed) {
        return;
      }

      const payment = await payForCampaign(
        draftId,
        Number(estimatedAmount.toFixed(2)),
      );

      setReviewError("");
      if (payment === "cancelled") {
        setReviewError(
          "Checkout closed. Check payment/continue when you are ready.",
        );
        return;
      }
      window.location.assign(getDashboardDraftUrl(draftId));
    } catch (failure) {
      setReviewError(
        failure instanceof Error
          ? failure.message
          : "We could not continue to payment. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function continueToReview() {
    const form = document.getElementById("ad-details-form") as HTMLFormElement | null;
    if (!form || !form.reportValidity()) return;

    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const brand = String(data.get("brand") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    const targetArea = String(data.get("targetArea") ?? "").trim();

    if (!name) {
      setError("Enter an advertisement name before continuing.");
      return;
    }
    if (!videoFile) {
      setError("Choose a valid video before continuing.");
      return;
    }
    if (!banner) {
      setError("Choose a banner image before continuing.");
      return;
    }
    if (bannerError) {
      setError("Choose a valid banner image before continuing.");
      return;
    }

    setBusy(true);
    setError("");
    if (clientAccess) {
      let campaignId = completedCampaignId;
      try {
        const startDate = String(data.get("startDate") ?? "");
        if (!startDate || startDate < minReviewStartDate)
          throw new Error("Choose a start date from tomorrow onward.");
        if (!Number.isInteger(assignedCabs) || ![10, 20, 30].includes(assignedCabs) ||
            !isValidDailyPlays(plan.playsPerDay) || !Number.isInteger(durationDays) ||
            durationDays < 7 || durationDays > 3650 || !Number.isSafeInteger(estimatedPlays))
          throw new Error("Enter a valid campaign plan.");
        const savedDetails = JSON.stringify({ name, brand, description, targetArea,
          startDate, assignedCabs, durationDays, playsPerDay });
        if (campaignId && adminCampaignDetails !== savedDetails)
          throw new Error("Campaign details are already saved. Restore them or continue from My advertisements.");
        if (!campaignId) {
          const end = new Date(`${startDate}T00:00:00Z`);
          end.setUTCDate(end.getUTCDate() + durationDays - 1);
          const created = await createAdvertisement({
            name, brand, description, targetArea,
            videoDurationSeconds: videoDuration && videoDuration > 0 ? videoDuration : 30,
            startDate: `${startDate}T00:00:00`,
            endDate: `${end.toISOString().slice(0, 10)}T00:00:00`,
            targetPlays: estimatedPlays, assignedCabs,
            approvalAmount: Number(estimatedAmount.toFixed(2)),
          });
          campaignId = created.id;
          setAdminCampaignDetails(savedDetails);
          setCompletedCampaignId(campaignId);
          sessionStorage.setItem(adminCampaignKey, campaignId);
        }
        await uploadAdvertisementVideo(campaignId, videoFile);
        await uploadAdvertisementImage(campaignId, banner);
        setReviewDetails({ name, brand, description, targetArea });
        setReviewStartDate(startDate);
        setStatus("Campaign and creative saved for this client.");
        window.location.hash = "review";
        setRouteHash("#review");
      } catch (failure) {
        const message = failure instanceof Error ? failure.message : "Could not save the campaign.";
        setError(campaignId
          ? `${message} The campaign is already saved. Retry the upload or open My advertisements to continue.`
          : `${message} Check My advertisements before retrying if the result is uncertain.`);
      } finally {
        setBusy(false);
      }
      return;
    }
    try {
      const createFreshDraft = async () => {
        const start = new Date(tomorrow);
        const end = new Date(start);
        end.setDate(end.getDate() + Math.max(durationDays, 1) - 1);
        const created = await createAdvertisement({
          name,
          brand,
          description,
          targetArea,
          videoDurationSeconds:
            videoDuration && videoDuration > 0
              ? videoDuration
              : 30,
          startDate: start.toISOString(),
          endDate: end.toISOString(),
          targetPlays: estimatedPlays,
          assignedCabs,
          approvalAmount: Number(estimatedAmount.toFixed(2)),
        });
        return created.id;
      };

      const saveDraftAndAssets = async (draftId: string) => {
        await saveRegistrationDraft({
          id: draftId,
          name,
          brand,
          targetArea,
          videoDurationSeconds:
            videoDuration && videoDuration > 0
              ? videoDuration
              : 30,
          days: plan.durationDays,
          dailyPlays: plan.playsPerDay,
          cabs: plan.assignedCabs,
          startDate: tomorrow.toISOString().split("T")[0],
          step: "review",
          consent: false,
        });
        await uploadAdvertisementVideo(draftId, videoFile);
        await uploadAdvertisementImage(draftId, banner);
        await getRegistrationDraft(draftId);
      };

      let draftId = completedCampaignId || pendingCampaign?.id || "";
      if (!draftId) draftId = await createFreshDraft();

      try {
        await saveDraftAndAssets(draftId);
      } catch (failure) {
        const message =
          failure instanceof Error ? failure.message.toLowerCase() : "";
        if (!message.includes("no longer an editable draft")) throw failure;
        draftId = await createFreshDraft();
        await saveDraftAndAssets(draftId);
      }

      setCompletedCampaignId(draftId);
      setPendingCampaign(null);
      setReviewDetails({ name, brand, description, targetArea });
      setStatus("Campaign details and creative are saved.");
      window.location.hash = "review";
      setRouteHash("#review");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "We could not save all campaign data. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (isReviewRoute) {
    return (
      <section className="wrap dashboard-page create-ad-page">
        <PortalSidebar currentPage="create" activeSection="create" />
        <div className="dashboard-content create-ad-content">
          <div className="dashboard-panel registration-panel registration-form">
            <div className="registration-step-heading">
              <span className="registration-step-kicker">04 / FINAL REVIEW</span>
              <h2>Review your registration</h2>
              <p>
                Make sure everything looks right before adding your ad to the
                review queue.
              </p>
            </div>
            <div className="registration-review">
              <div>
                <span>Advertisement</span>
                <strong>{reviewDetails.name || details.name.trim() || "-"}</strong>
              </div>
              <div>
                <span>Video</span>
                <strong>
                  {videoFile
                    ? `${videoFile.name}${videoDuration ? ` · ${videoDuration}s` : ""}`
                    : pendingCampaign?.fileName ?? "-"}
                </strong>
              </div>
              <div>
                <span>Banner</span>
                <strong>{banner?.name ?? pendingCampaign?.bannerName ?? "Not uploaded"}</strong>
              </div>
              <div>
                <span>Advertiser</span>
                <strong>{reviewAdvertiser || "-"}</strong>
              </div>
              <div>
                <span>Contact</span>
                <strong>{reviewContact || "-"}</strong>
              </div>
              <div>
                <span>Plan</span>
                <strong>{reviewPlanSummary}</strong>
              </div>
              <div>
                <span>Campaign description</span>
                <strong>{reviewDetails.description || "-"}</strong>
              </div>
              <div>
                <span>Preferred service area</span>
                <strong>{reviewDetails.targetArea || "-"}</strong>
              </div>
            </div>
            <div className="field full" style={{ marginTop: 16 }}>
              <label htmlFor="review-start-date">Requested campaign start date *</label>
              <input
                id="review-start-date"
                type="date"
                min={minReviewStartDate}
                value={reviewStartDate}
                disabled={Boolean(clientAccess)}
                onChange={(event) => {
                  setReviewStartDate(event.target.value);
                  if (reviewError) setReviewError("");
                }}
              />
              <small>
                The end date is calculated from your selected campaign days.
                Scheduling requires confirmation.
              </small>
            </div>
            <label className="registration-consent" htmlFor="review-consent">
              <input
                id="review-consent"
                type="checkbox"
                checked={reviewConsent}
                onChange={(event) => {
                  setReviewConsent(event.target.checked);
                  if (reviewError) setReviewError("");
                }}
              />
              <span>
                {clientAccess
                  ? "I confirm the client's campaign plan and payment terms. Scheduling and approval require confirmation."
                  : "I agree to the campaign plan and payment terms. My draft and files are already saved. Continuing does not charge me. Scheduling and approval require confirmation."}
              </span>
            </label>
            <p className="create-ad-error" role="alert">
              {reviewError}
            </p>
            {clientAccess && completedCampaignId && (
              <AdminCampaignPayment
                id={completedCampaignId}
                amount={Number(estimatedAmount.toFixed(2))}
                disabled={!reviewConsent}
                onRecorded={() => sessionStorage.removeItem(adminCampaignKey)}
              />
            )}
            <div className="registration-actions">
              <button className="button ghost" type="button" onClick={openCreatePage}>
                Back
              </button>
              {!clientAccess && <button
                className="button yellow"
                type="button"
                disabled={busy}
                onClick={() => {
                  void continueToPayment();
                }}
              >
                {busy ? "Saving details and uploads..." : "Check payment/continue"}
              </button>}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="wrap dashboard-page create-ad-page">
      <PortalSidebar currentPage="create" activeSection="create" />
      <div className="dashboard-content create-ad-content">
        <header className="dashboard-heading">
          <div>
            <span className="eyebrow">ADVERTISER PORTAL</span>
            <h1>Create a new advertisement</h1>
            <p>
              Enter your campaign details, preview the video and submit it for
              review.
            </p>
          </div>
          <div className="dashboard-heading-actions">
            <span className="dashboard-demo-pill">
              <span aria-hidden="true" />
              Campaign workspace
            </span>
            <a
              className="button ghost small"
              href="dashboard.html#advertisements"
            >
              Cancel
            </a>
          </div>
        </header>

        <div className="dashboard-sample-note" role="note">
          <strong>Campaign submission</strong>
          <span>
            Your campaign, video and optional banner are saved to your account.
            You can track review progress in My advertisements.
          </span>
        </div>

         <ol className="create-ad-steps" aria-label="Advertisement setup steps">
          <li className="create-ad-step-active">
            <span>1</span>
            Campaign details
          </li>
          <li>
            <span>2</span>
            Add and preview your creative
          </li>
          <li>
            <span>3</span>
            Set campaign terms
          </li>
        </ol>

        <div className="create-ad-layout">
          <form
            className="dashboard-panel create-ad-form"
            id="ad-details-form"
            onSubmit={(event) => {
              if (clientAccess) {
                event.preventDefault();
                void continueToReview();
              } else {
                void createCampaign(event);
              }
            }}
          >
            <div className="dashboard-panel-heading">
              <div>
                <h2>Campaign details</h2>
                <p>Tell us what you want to advertise and where.</p>
              </div>
              <span className="create-ad-step-number">01</span>
            </div>

            <div className="fields create-ad-fields">
              <div className="field full">
                <label htmlFor="ad-name">Advertisement name *</label>
                <input
                  autoComplete="off"
                  disabled={Boolean(pendingCampaign)}
                  id="ad-name"
                  maxLength={255}
                  name="name"
                  onChange={(event) =>
                    setDetails((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="For example, Summer launch campaign"
                  required
                  value={details.name}
                />
              </div>
              <div className="field full">
                <label htmlFor="ad-brand">Business / brand *</label>
                <input
                  autoComplete="organization"
                  value={brand}
                  onChange={(event) => setBrand(event.target.value)}
                  disabled={Boolean(pendingCampaign)}
                  id="ad-brand"
                  maxLength={255}
                  name="brand"
                  placeholder="Business or brand name"
                  required
                />
              </div>
              <div className="field full">
                <label htmlFor="ad-description">Campaign description *</label>
                <textarea
                  disabled={Boolean(pendingCampaign)}
                  id="ad-description"
                  maxLength={2000}
                  name="description"
                  placeholder="Describe the campaign for the review team"
                  required
                  rows={3}
                />
              </div>
              <div className="field full">
                <label htmlFor="target-area">Preferred service area *</label>
                <input
                  value={targetArea}
                  onChange={(event) => setTargetArea(event.target.value)}
                  disabled={Boolean(pendingCampaign)}
                  id="target-area"
                  maxLength={500}
                  name="targetArea"
                  placeholder="For example, Hyderabad citywide"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="start-date">Start date *</label>
                <input
                  disabled={Boolean(pendingCampaign)}
                  id="start-date"
                  name="startDate"
                  min={clientAccess ? minReviewStartDate : undefined}
                  required
                  type="date"
                />
              </div>
              <div className="field">
                <label htmlFor="assigned-cabs">Number of cabs *</label>
                <select
                  id="assigned-cabs"
                  name="assignedCabs"
                  disabled={Boolean(pendingCampaign)}
                  required
                  value={plan.assignedCabs}
                  onChange={(event) =>
                    setPlan((current) => ({
                      ...current,
                      assignedCabs: event.target.value,
                    }))
                  }
                >
                  {[10, 20, 30].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="plays-per-day">Plays per day (multiples of 1,000) *</label>
                <input
                  disabled={Boolean(pendingCampaign)}
                  id="plays-per-day"
                  min="1000"
                  name="playsPerDay"
                  required
                  step={dailyPlaysStep}
                  type="number"
                  value={plan.playsPerDay}
                  onChange={(event) =>
                    setPlan((current) => ({
                      ...current,
                      playsPerDay: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="duration-days">Campaign duration (days) *</label>
                <input
                  disabled={Boolean(pendingCampaign)}
                  id="duration-days"
                  min="7"
                  name="durationDays"
                  required
                  step="1"
                  type="number"
                  value={plan.durationDays}
                  onChange={(event) =>
                    setPlan((current) => ({
                      ...current,
                      durationDays: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="field full create-ad-estimate">
                <label>Estimated cost</label>
                <div className="create-ad-estimate-row">
                  <span>Number of cabs</span>
                  <strong>{numberFormat.format(assignedCabs || 0)}</strong>
                </div>
                <div className="create-ad-estimate-row">
                  <span>Plays per day</span>
                  <strong>{numberFormat.format(playsPerDay || 0)}</strong>
                </div>
                <div className="create-ad-estimate-row">
                  <span>Campaign duration</span>
                  <strong>{numberFormat.format(durationDays || 0)} days</strong>
                </div>
                <div className="create-ad-estimate-row">
                  <span>Total estimated plays</span>
                  <strong>{numberFormat.format(estimatedPlays)}</strong>
                </div>
                <div className="create-ad-estimate-total">
                  <span>Estimated total</span>
                  <strong>{moneyFormat.format(estimatedAmount)}</strong>
                </div>
              </div>
            </div>

            <p className="create-ad-fields-note">
              Your campaign is saved when you submit. Keep this page open until
              your selected files finish uploading.
            </p>
          </form>

          <section
            aria-labelledby="create-ad-video-heading"
            className="create-ad-creative-section create-ad-creative-aside"
          >
            <div className="create-ad-section-heading">
              <span className="create-ad-step-number">02</span>
              <div>
                <h2 id="create-ad-video-heading">Add and preview your creative</h2>
                <p>
                  Upload your ad banner and campaign video, then confirm how your
                  creative appears before submitting.
                </p>
              </div>
            </div>
            <div className="dashboard-panel create-ad-form">
              <div className="field full">
                <label htmlFor="ad-banner">Ad banner *</label>
                <input
                  accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                  disabled={
                    busy ||
                    Boolean(completedCampaignId) ||
                    Boolean(pendingCampaign && !pendingCampaign.bannerName)
                  }
                  id="ad-banner"
                  required={!pendingCampaign?.bannerName}
                  onChange={(event) => {
                    selectBanner(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                  type="file"
                />
                <small>
                  PNG, JPEG or WebP · up to 5 MB · saved with your campaign.
                </small>
                {banner && (
                  <p className="create-ad-banner-name">
                    Selected: {banner.name} ·{" "}
                    {(banner.size / 1024 / 1024).toFixed(1)} MB
                  </p>
                )}
                {!pendingCampaign && (banner || bannerError) && (
                  <button
                    className="text-link"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setBanner(null);
                      setBannerError("");
                    }}
                  >
                    Remove banner
                  </button>
                )}
                {bannerError && (
                  <p className="create-ad-error" role="alert">
                    {bannerError}
                  </p>
                )}
                {bannerUrl && (
                  <img
                    className="create-ad-banner-preview"
                    src={bannerUrl}
                    alt={`Banner preview for ${details.name || "your advertisement"}`}
                  />
                )}
              </div>
              <VideoPreview
                disabled={busy || Boolean(completedCampaignId)}
                onVideoChange={(file, durationSeconds) => {
                  setVideoFile(file);
                  setVideoDuration(durationSeconds ?? null);
                }}
              />
            </div>
          </section>
        </div>

        <section className="create-ad-review">
          <div>
            <span className="eyebrow">NEXT STEP</span>
            <h2>Submit campaign for review</h2>
            <p>
              Save your campaign and creative for review. No payment is
              collected at this step.
            </p>
            <p aria-live="polite" className="create-ad-status" role="status">
              {status}
            </p>
            <p aria-live="polite" className="create-ad-error" role="alert">
              {error}
            </p>
          </div>
          <div className="create-ad-review-actions">
            <button
              className="button yellow"
              type="button"
              disabled={busy}
              onClick={() => {
                void continueToReview();
              }}
            >
              {busy ? "Saving..." : "Continue"}
            </button>
          </div>
        </section>
      </div>
      <TermsConsentModal
        open={showTerms}
        onAgree={() => {
          setShowTerms(false);
          termsResolverRef.current?.(true);
          termsResolverRef.current = null;
        }}
        onDisagree={() => {
          setShowTerms(false);
          termsResolverRef.current?.(false);
          termsResolverRef.current = null;
        }}
      />
    </section>
  );
}
