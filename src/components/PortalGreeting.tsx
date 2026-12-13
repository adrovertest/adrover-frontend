import { useEffect, useState } from "react";
import { getClientAccess } from "../lib/clientAccess";
import { getDemoEmail, getSavedProfile } from "../lib/portal";

type Portal = "admin" | "advertiser" | "driver";
type Period = "morning" | "afternoon" | "evening";

const driverNameKey = "adrover-greeting-name";
const nameEvent = "adrover:greeting-name";

export function publishGreetingName(name: string) {
  sessionStorage.setItem(driverNameKey, name);
  window.dispatchEvent(new Event(nameEvent));
}

function periodFor(date: Date): Period {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

function firstName(value: string | null | undefined) {
  const base = (value ?? "").split("@")[0].trim();
  const word = base.split(/[\s._-]+/).find(Boolean) ?? "";
  return word ? word[0].toUpperCase() + word.slice(1) : "";
}

function readSessionEmail(key: string) {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? "null");
    return value && typeof value === "object" && "email" in value &&
      typeof value.email === "string"
      ? value.email
      : "";
  } catch {
    return "";
  }
}

function resolveName(portal: Portal) {
  try {
    if (portal === "driver") return firstName(sessionStorage.getItem(driverNameKey));
    if (portal === "admin") return firstName(readSessionEmail("adrover-demo-admin-session"));
    const access = getClientAccess();
    if (access?.fullName) return firstName(access.fullName);
    const email = getDemoEmail();
    return firstName(getSavedProfile(email)?.accountName || email);
  } catch {
    return "";
  }
}

export function PortalGreeting({ portal }: { portal: Portal }) {
  const [period, setPeriod] = useState(() => periodFor(new Date()));
  const [name, setName] = useState(() => resolveName(portal));

  useEffect(() => {
    const timer = window.setInterval(() => setPeriod(periodFor(new Date())), 60_000);
    const refresh = () => setName(resolveName(portal));
    window.addEventListener(nameEvent, refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(nameEvent, refresh);
    };
  }, [portal]);

  return (
    <div className={`portal-greeting portal-greeting--${period}`}>
      <span className="portal-greeting-sky" aria-hidden="true">
        {period === "evening" ? (
          <>
            <span className="portal-greeting-moon" />
            <span className="portal-greeting-star" />
            <span className="portal-greeting-star" />
            <span className="portal-greeting-star" />
          </>
        ) : (
          <span className="portal-greeting-sun" />
        )}
      </span>
      <span className="portal-greeting-text">
        Good {period}
        {name ? <>, <strong>{name}</strong></> : null}!
      </span>
    </div>
  );
}
