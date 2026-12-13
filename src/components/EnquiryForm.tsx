import { useState, type FormEvent } from "react";
import { campaignDescription, readCampaign } from "../lib/campaign";
import { saveDemoEnquiry } from "../lib/portal";

const enquiryApiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? "https://localhost:7100"
)
  .trim()
  .replace(/\/$/, "");
const enquiryApiPath = "/api/inquiries";

type EnquiryRequest = {
  name: string;
  business: string;
  email: string;
  phone: string;
  goal: string;
  message: string;
  format: string;
};

async function sendEnquiry(payload: EnquiryRequest) {
  let response: Response;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  try {
    response = await fetch(`${enquiryApiBaseUrl}${enquiryApiPath}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Could not confirm your enquiry. It may have been saved; contact the team before submitting again.");
  }

  if (response.ok) {
    let result: unknown;
    try { result = await response.json(); }
    catch { throw new Error("Could not confirm your enquiry. It may have been saved; contact the team before submitting again."); }
    if (typeof result === "object" && result !== null && "status" in result) {
      if (result.status === "accepted") return "Enquiry sent successfully.";
      if (result.status === "saved_notification_failed") return "Your enquiry was saved, but the email notification could not be confirmed. Please do not submit it again.";
      if (result.status === "simulated") return "Your enquiry was saved in test mode. No email was sent.";
    }
    throw new Error("The server did not confirm the enquiry status. Please contact the team before trying again.");
  }

  if (response.status >= 500) {
    throw new Error("Could not confirm your enquiry. It may have been saved; contact the team before submitting again.");
  }
  let message = "Please check your enquiry and try again.";
  try {
    const result: unknown = await response.json();
    if (typeof result === "object" && result !== null) {
      if ("message" in result && typeof result.message === "string" && result.message.trim()) message = result.message;
      else if ("errors" in result && typeof result.errors === "object" && result.errors !== null) {
        const errors = Object.values(result.errors).flat();
        const first = errors.find((error): error is string => typeof error === "string");
        if (first) message = first;
      }
    }
  } catch {
    message = `The enquiry could not be submitted (HTTP ${response.status}).`;
  }
  throw new Error(message);
}

export function EnquiryForm() {
  const [incoming] = useState(() => readCampaign(window.location.search));
  const estimate = incoming?.ok ? incoming.estimate : null;
  const format = estimate?.type ?? "Cabs";
  const estimateMessage = estimate
    ? `Campaign estimate: ${campaignDescription(estimate, false)}`
    : "";
  const messageLimit = 2000 - (estimateMessage ? estimateMessage.length + 2 : 0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const name = value("name");
    const business = value("business");
    if (!name || !business) {
      setStatus("Please provide a name and business name, not just spaces.");
      return;
    }
    setError("");
    setStatus("");
    const message = [estimateMessage, value("message")].filter(Boolean).join("\n\n");
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (
      submitter instanceof HTMLButtonElement &&
      submitter.value === "admin-demo"
    ) {
      try {
        saveDemoEnquiry({
          id: crypto.randomUUID(),
          name,
          business,
          email: value("email"),
          phone: value("phone"),
          goal: value("goal"),
          message,
          createdAt: new Date().toISOString(),
        });
        setStatus(
          "Enquiry saved in this browser for the website admin. Nothing has been sent to Adrover.",
        );
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? saveError.message
            : "The enquiry could not be saved.",
        );
        setStatus("");
      }
      return;
    }

    setIsSending(true);
    try {
      const confirmation = await sendEnquiry({
        name,
        business,
        email: value("email"),
        phone: value("phone"),
        goal: value("goal"),
        message,
        format,
      });
      form.reset();
      setStatus(confirmation);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "The enquiry could not be sent.",
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <form className="enquiry-form" id="enquiry-form" onSubmit={saveDraft}>
      <div className="eyebrow">Prepare your campaign enquiry</div>
      <h2>Start with the essentials.</h2>
      <p className="fine">Send your enquiry to the Adrover team.</p>
      <div id="incoming-campaign" className="summary-box" hidden={!estimate}>
        {estimate &&
          `Your estimate: ${campaignDescription(estimate, false)} This estimate will be included in your enquiry; it is not a quote.`}
      </div>
      <p
        id="incoming-error"
        className="error"
        role="alert"
        hidden={!incoming || incoming.ok}
      >
        {incoming &&
          !incoming.ok &&
          `The campaign link could not be used: ${incoming.error} You can still prepare a new enquiry below.`}
      </p>
      <div className="fields">
        <div className="field">
          <label htmlFor="contact-name">Your name *</label>
          <input
            id="contact-name"
            name="name"
            required
            maxLength={100}
            autoComplete="name"
            placeholder="Your full name"
          />
        </div>
        <div className="field">
          <label htmlFor="business-name">Business name *</label>
          <input
            id="business-name"
            name="business"
            required
            maxLength={150}
            autoComplete="organization"
            placeholder="Your business or brand"
          />
        </div>
        <div className="field">
          <label htmlFor="work-email">Work email *</label>
          <input
            id="work-email"
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="Your email address"
          />
        </div>
        <div className="field">
          <label htmlFor="contact-phone">Phone / WhatsApp (optional)</label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            maxLength={35}
            autoComplete="tel"
            placeholder="contact number"
          />
        </div>
        <div className="field">
          <label htmlFor="campaign-goal">Campaign objective *</label>
          <select id="campaign-goal" name="goal" required defaultValue="">
            <option value="">Choose an objective</option>
            <option>Introduce my business</option>
            <option>Launch a product or service</option>
            <option>Promote an offer or event</option>
            <option>Discuss a campaign idea</option>
          </select>
        </div>
        <div className="field full">
          <label htmlFor="campaign-message">Anything we should know?</label>
          <textarea
            id="campaign-message"
            name="message"
            maxLength={messageLimit}
            placeholder="Preferred dates, areas, budget or your creative idea."
          />
        </div>
      </div>
      <button className="button" type="submit" disabled={isSending}>
        {isSending ? "Sending..." : "Submit enquiry"}
      </button>

      <p className="error" role="alert">
        {error}
      </p>
      <p
        className="status"
        id="enquiry-status"
        role="status"
        aria-live="polite"
      >
        {status}
      </p>
    </form>
  );
}
