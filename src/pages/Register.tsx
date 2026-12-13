import { useEffect } from "react";
import { AdvertiserRegistration } from "../components/AdvertiserRegistration";
import { getDashboardDraftUrl, isDemoSessionActive } from "../lib/portal";
import { getClientToken } from "../lib/clientAuth";

export function Register() {
  const draftId = new URLSearchParams(window.location.search).get("draft");
  useEffect(() => {
    if (draftId) {
      window.location.replace(getDashboardDraftUrl(draftId));
      return;
    }
    if (getClientToken() || isDemoSessionActive()) {
      window.location.replace("create-ad.html");
    }
  }, [draftId]);

  if (draftId || getClientToken() || isDemoSessionActive())
    return <p className="wrap" role="status">Opening your campaign workspace...</p>;

  return (
    <>
      <section className="campaign-heading wrap registration-heading">
        <h1>Register your ad</h1>
        <p>Build your creative, advertiser profile and approval request.</p>
      </section>
      <AdvertiserRegistration onBack={() => window.location.assign("pricing.html")} />
    </>
  );
}
