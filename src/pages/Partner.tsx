import { useState, type FormEvent } from "react";

const enquiryApiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? "https://localhost:7100"
)
  .trim()
  .replace(/\/$/, "");

function fileMessage(file: File | null) {
  if (!file) return "";
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name))
    return "Choose a PDF, JPG or PNG file.";
  if (file.size > 5 * 1024 * 1024) return "The file must be 5 MB or smaller.";
  return "";
}

export function Partner() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [licence, setLicence] = useState<File | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity() || busy) return;
    const values = new FormData(form);
    const value = (name: string) => String(values.get(name) ?? "").trim();
    const attachmentError = fileMessage(licence);
    if (attachmentError) {
      setError(attachmentError);
      setStatus("");
      return;
    }

    const fullName = value("fullName");
    const city = value("city");
    const partnerType = "Driver / Cab owner";
    const vehicleRegistration = value("vehicleRegistration");
    const message = [
      `Driver partner enquiry\nCity: ${city}\nPartner type: ${partnerType}\nVehicle registration: ${vehicleRegistration || "Not provided"}`,
      value("message"),
      licence ? `Licence file selected: ${licence.name} (not uploaded)` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    setBusy(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch(`${enquiryApiBaseUrl}/api/inquiries`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: fullName,
          business: partnerType,
          email: "",
          phone: value("mobile"),
          goal: "Driver / Cab owner partnership",
          message,
          format: "Driver Partner",
        }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const body =
          typeof result === "object" && result !== null
            ? (result as Record<string, unknown>)
            : null;
        throw new Error(
          body && typeof body.message === "string"
            ? body.message
            : `The enquiry could not be submitted (HTTP ${response.status}).`,
        );
      }
      if (
        typeof result !== "object" ||
        result === null ||
        !("status" in result) ||
        !["accepted", "saved_notification_failed", "simulated"].includes(
          String(result.status),
        )
      ) {
        throw new Error(
          "The server did not confirm the enquiry status. Please contact the team before trying again.",
        );
      }
      form.reset();
      setLicence(null);
      setStatus(
        result.status === "accepted"
          ? "Enquiry sent successfully. Our team will be in touch."
          : result.status === "simulated"
            ? "Your enquiry was saved in test mode. No message was sent."
            : "Your enquiry was saved, but its notification could not be confirmed. Please do not submit it again.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The enquiry could not be sent.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="partner-page-content wrap">
      <section className="partner-intro" aria-labelledby="partner-heading">
        <p className="eyebrow">FOR CAB DRIVERS &amp; OWNERS</p>
        <h1 id="partner-heading">Become an AdRover Driver Partner</h1>
        <span className="partner-accent" aria-hidden="true" />
        <p className="partner-lead">
          Interested in in-cab advertising? Send us an enquiry and our team will
          get in touch.
        </p>
        <div className="partner-illustration" role="img" aria-label="A cab on the road in Hyderabad">
          <svg viewBox="0 0 520 340" aria-hidden="true">
            <rect width="520" height="340" rx="24" fill="#e6f0df" />
            <circle cx="420" cy="72" r="34" fill="#ffd21c" />
            <path d="M0 235 95 120l75 79 70-105 105 141H0Z" fill="#bed7bd" />
            <path d="M0 260 134 147l109 113H0Zm268 0 105-124 147 132v72H268Z" fill="#9cbea0" />
            <path d="M0 274h520v66H0Z" fill="#087a45" />
            <path d="M0 310h520v30H0Z" fill="#101814" />
            <path d="M190 226h174l52 47H155l21-35a17 17 0 0 1 14-12Z" fill="#fff" />
            <path d="m226 207 22-38h76l34 57H212Z" fill="#ffd21c" />
            <path d="m255 179-21 34h54v-34Zm42 0v34h51l-20-34Z" fill="#20372a" />
            <rect x="226" y="193" width="74" height="16" rx="5" fill="#ffd21c" />
            <text x="235" y="205" fill="#101814" fontSize="10" fontWeight="700">ADROVER CAB</text>
            <path d="M172 258h225l20 19H155Z" fill="#f2bd19" />
            <circle cx="213" cy="276" r="23" fill="#101814" />
            <circle cx="213" cy="276" r="10" fill="#dce3d4" />
            <circle cx="366" cy="276" r="23" fill="#101814" />
            <circle cx="366" cy="276" r="10" fill="#dce3d4" />
            <path d="M38 255v-45m0 14-16 13m16-13 18 10" stroke="#087a45" strokeWidth="7" strokeLinecap="round" />
            <path d="M78 260v-70m0 23-22 19m22-19 20 14" stroke="#087a45" strokeWidth="8" strokeLinecap="round" />
            <path d="M35 220c2-20 8-29 17-35m25 0c-1-12 5-23 13-30" fill="none" stroke="#087a45" strokeWidth="6" strokeLinecap="round" />
            <text x="26" y="48" fill="#101814" fontSize="18" fontWeight="700">HYDERABAD</text>
            <text x="27" y="73" fill="#536758" fontSize="12">Good journeys start together.</text>
          </svg>
        </div>
        <div className="partner-benefit-list">
          <span>Flexible partnership</span>
          <span>Local support</span>
          <span>Join Hyderabad’s moving network</span>
        </div>
      </section>

      <section className="partner-form-card" aria-labelledby="driver-enquiry-heading">
        <div className="partner-form-heading">
          <p className="eyebrow">LET’S GET YOU ON THE ROAD</p>
          <h2 id="driver-enquiry-heading">Driver Enquiry</h2>
          <p>Share a few details and our team will contact you.</p>
        </div>
        <form className="partner-form" onSubmit={submit}>
          <div className="fields">
            <div className="field">
              <label htmlFor="partner-full-name">Full name *</label>
              <input id="partner-full-name" name="fullName" autoComplete="name" maxLength={100} placeholder="Enter your full name" required />
            </div>
            <div className="field">
              <label htmlFor="partner-mobile">Mobile number *</label>
              <input id="partner-mobile" name="mobile" type="tel" autoComplete="tel" inputMode="tel" pattern="[+0-9() -]{7,20}" maxLength={20} placeholder="Enter your mobile number" required />
            </div>
            <div className="field">
              <label htmlFor="partner-city">City *</label>
              <select id="partner-city" name="city" defaultValue="Hyderabad" required>
                <option>Hyderabad</option>
                <option>Secunderabad</option>
                <option>Other</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="partner-registration">Vehicle registration number</label>
              <input id="partner-registration" name="vehicleRegistration" autoComplete="off" maxLength={20} placeholder="e.g., TG 09 AB 1234" />
            </div>
            <div className="field partner-field-full">
              <label htmlFor="partner-licence">Upload driving license</label>
              <input
                className="partner-file-input"
                id="partner-licence"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={(event) => {
                  setLicence(event.target.files?.[0] ?? null);
                  setError("");
                }}
              />
              <label className="partner-upload-label" htmlFor="partner-licence">
                <span className="partner-upload-icon" aria-hidden="true">↑</span>
                <span><strong>{licence ? licence.name : "Choose file"}</strong><small>PDF, JPG or PNG · Max 5 MB</small></span>
              </label>
              <p className="fine partner-upload-note">
                The current enquiry service does not accept file uploads. If you
                select a file, our team will request it separately.
              </p>
            </div>
            <div className="field partner-field-full">
              <label htmlFor="partner-message">Message (optional)</label>
              <textarea id="partner-message" name="message" maxLength={2000} placeholder="Write your message here..." />
            </div>
          </div>
          <label className="partner-consent">
            <input name="consent" type="checkbox" required />
            <span>I agree to be contacted by AdRover.</span>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          {status && <p className="status" role="status" aria-live="polite">{status}</p>}
          <button className="button yellow partner-submit" type="submit" disabled={busy}>
            {busy ? "Sending enquiry..." : "Send Enquiry"}
            {!busy && <span aria-hidden="true">→</span>}
          </button>
        </form>
      </section>
    </div>
  );
}
