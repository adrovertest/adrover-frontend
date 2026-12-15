import { useLayoutEffect, type ReactNode } from "react";
import { endDemoSession } from "../lib/portal";
import { endAdminSession } from "../lib/admin";
import { currentPageFragment } from "../lib/pageRoutes";
import { AdPageEntrance } from "./AdPageEntrance";
import { HomeAssistant } from "./HomeAssistant";
import { BrandLogo } from "./BrandLogo";
import "./NavigationLogo.css";
import { ClientAccessNotice } from "./ClientAccessNotice";
import { getClientAccess } from "../lib/clientAccess";
import { PortalGreeting } from "./PortalGreeting";

const navigation = [
  ["index.html", "Home"],
  ["pricing.html", "Pricing"],
  ["register/", "Register"],
  ["partner/", "Partner with Us"],
  ["contact.html", "Contact us"],
  ["login.html", "Log in"],
  ["driver-login.html", "Driver login"],
] as const;

function Logo() {
  return <BrandLogo href="index.html" ariaLabel="AdRover home" />;
}

export function Layout({
  currentPage,
  children,
}: {
  currentPage: string;
  children: ReactNode;
}) {
  useLayoutEffect(() => {
    // The initial fragment lookup can run before React mounts the section.
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ behavior: "instant" });
  }, []);

  const isLanding = currentPage === "index.html";
  const isAdmin = currentPage === "admin.html";
  const isDriver = currentPage === "driver.html";
  const isPortal =
    isAdmin ||
    isDriver ||
    [
      "dashboard.html",
      "advertisements.html",
      "view-ad.html",
      "payments.html",
      "profile.html",
      "create-ad.html",
    ].includes(currentPage);
  const clientAccess = !isAdmin && !isDriver && isPortal ? getClientAccess() : null;
  const links = navigation.map(([href, label]) => (
    <a
      key={href}
      className={
        href === "login.html" || href === "driver-login.html"
          ? "button ghost small nav-login-button"
          : undefined
      }
      href={href}
      aria-current={
        currentPage === href ||
        (currentPage === "register.html" && href === "register/") ||
        (currentPage === "partner.html" && href === "partner/")
          ? "page"
          : undefined
      }
    >
      {label}
    </a>
  ));
  return (
    <>
      <AdPageEntrance />
      <a className="skip" href={currentPageFragment("#main")}>
        Skip to content
      </a>
      {isPortal ? (
        <header className="portal-topbar wrap">
          <a
            className="logo nav-image-logo"
            href="index.html"
            aria-label="AdRover home"
          >
            <img
              src="assets/adrover-nav-logo.png"
              alt=""
              width="1873"
              height="550"
            />
          </a>
          <PortalGreeting
            portal={isAdmin ? "admin" : isDriver ? "driver" : "advertiser"}
          />
          <div className="portal-topbar-info">
            <span className="portal-topbar-badge">
              <span aria-hidden="true" />
              {isAdmin
                ? "Website admin"
                : isDriver
                  ? "Driver portal"
                  : "Advertiser portal"}
            </span>
            <a className="portal-home-link" href="index.html">
              <span aria-hidden="true">←</span> Back to homepage
            </a>
            {!clientAccess && <a
              className="portal-exit"
              href={
                isAdmin
                  ? "admin-login.html?signedOut=1"
                  : isDriver
                    ? "driver-login.html?signedOut=1"
                    : "login.html?signedOut=1"
              }
              onClick={
                isAdmin
                  ? endAdminSession
                  : isDriver
                    ? () => localStorage.removeItem("adrover-driver-token")
                    : endDemoSession
              }
            >
              Sign out
            </a>}
          </div>
        </header>
      ) : (
        <header className="nav wrap">
          <a
            className="logo nav-image-logo"
            href="index.html"
            aria-label="AdRover home"
          >
            <img
              src="assets/adrover-nav-logo.png"
              alt=""
              width="1873"
              height="550"
            />
          </a>
          <nav className="links" aria-label="Main navigation">
            {links}
          </nav>
          <a className="button yellow small" href="pricing.html#planner">
            Plan your campaign
          </a>
          <details className="mobile-menu">
            <summary aria-label="Open navigation">Menu &#9776;</summary>
            <nav
              aria-label="Mobile navigation"
              onClick={(event) => {
                if (
                  event.target instanceof Element &&
                  event.target.closest("a")
                ) {
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open");
                }
              }}
            >
              {links}
            </nav>
          </details>
        </header>
      )}
      {clientAccess && <ClientAccessNotice />}
      <main id="main">{children}</main>
      {!isPortal && currentPage !== "admin-login.html" && <HomeAssistant />}
      <footer className={isLanding ? "landing-footer" : undefined}>
        <div className="wrap">
          <div
            className={`footer-main${isLanding ? " landing-footer-grid" : ""}`}
          >
            <div>
              <Logo />
              {isLanding && (
                <h2 className="footer-tagline">Take Your Brand Everywhere.</h2>
              )}
              <p>
                {isLanding ? (
                  <>
                    Explore smart in-cab screen advertising for Hyderabad
                    businesses. Connect your brand with passengers on their
                    daily journeys.
                  </>
                ) : (
                  <>
                    Brands Move People.
                    <br />
                    Digital screens inside cabs and buses. Hyderabad, first.
                  </>
                )}
              </p>
            </div>
            <nav className="footer-links" aria-label="Footer navigation">
              {isLanding && (
                <h2 className="footer-column-heading">Quick links</h2>
              )}
              <a href="login.html">Login</a>
              <a
                href="faq.html"
                aria-current={currentPage === "faq.html" ? "page" : undefined}
              >
                FAQ
              </a>
              <a href={isLanding ? currentPageFragment("#upload") : "index.html#upload"}>
                How it works
              </a>
              <a href="contact.html">Contact us</a>
            </nav>
            {isLanding && (
              <section
                className="footer-operations"
                aria-labelledby="operations-heading"
              >
                <h2 className="footer-column-heading" id="operations-heading">
                  Hyderabad operations HQ
                </h2>
                <address>
                  <div>
                    <span>Email</span>
                    <a href="mailto:admin@adrover.in">admin@adrover.in</a>
                  </div>
                  <div>
                    <span>Phone</span>
                    <a href="tel:+914048592100">+91 40 4859 2100</a>
                  </div>
                  <div>
                    <span>Address</span>
                    <p>
                      Plot 48, Cyber Hills, Madhapur, Hyderabad – 500081,
                      Telangana, India
                    </p>
                  </div>
                </address>
                <p className="footer-reference-note">
                  Contact details from the supplied reference; confirmation
                  pending.
                </p>
              </section>
            )}
          </div>
          <div className="footer-bottom">
            <span>&copy; 2026 Adrover. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
