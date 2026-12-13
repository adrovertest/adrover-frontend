import { endDemoSession } from "../lib/portal";
import { getClientAccess } from "../lib/clientAccess";
import { SidebarToggle } from "./SidebarToggle";
import { NavIcon } from "./NavIcon";

type PortalPage =
  "dashboard" | "advertisements" | "payments" | "profile" | "create";

const items = [
  { section: "#overview", label: "Dashboard", icon: "dashboard" },
  {
    href: "advertisements.html",
    label: "My advertisements",
    icon: "megaphone",
    page: "advertisements",
  },
  {
    href: "payments.html",
    label: "Payments & history",
    icon: "wallet",
    page: "payments",
  },
  { href: "profile.html", label: "Profile", icon: "user", page: "profile" },
] as const;

export function PortalSidebar({
  currentPage,
  activeSection,
  onNavigate,
}: {
  currentPage: PortalPage;
  activeSection: string;
  onNavigate?: (section: string) => void;
}) {
  return (
    <aside className="dashboard-sidebar" aria-label="Advertiser portal">
      <div className="dashboard-sidebar-head">
        <span className="dashboard-sidebar-label">ADVERTISER PORTAL</span>
        <SidebarToggle />
      </div>
      <nav className="dashboard-nav" aria-label="Dashboard navigation">
        {items.map((item) => {
          const href =
            "section" in item
              ? currentPage === "dashboard"
                ? item.section
                : `dashboard.html${item.section}`
              : item.href;
          const isActive =
            ("page" in item && item.page === currentPage) ||
            (currentPage === "dashboard" &&
              "section" in item &&
              item.section === activeSection);
          return (
            <a
              aria-current={isActive ? "page" : undefined}
              className={isActive ? "dashboard-nav-active" : undefined}
              href={href}
              key={item.label}
              title={item.label}
              onClick={() => {
                if (currentPage === "dashboard" && "section" in item)
                  onNavigate?.(item.section);
              }}
            >
              <span aria-hidden="true" className="dashboard-nav-icon">
                <NavIcon name={item.icon} />
              </span>
              <span className="dashboard-nav-text">{item.label}</span>
            </a>
          );
        })}
      </nav>
      <div className="dashboard-account">
        <span aria-hidden="true" className="dashboard-avatar">
          DA
        </span>
        <span>
          <strong>Advertiser</strong>
          <small>Campaign workspace</small>
        </span>
      </div>
      {!getClientAccess() && <a
        className="dashboard-logout"
        href="login.html?signedOut=1"
        onClick={endDemoSession}
      >
        <span aria-hidden="true" className="dashboard-nav-icon">
          <NavIcon name="logout" />
        </span>
        <span className="dashboard-nav-text">Sign out</span>
      </a>}
    </aside>
  );
}
