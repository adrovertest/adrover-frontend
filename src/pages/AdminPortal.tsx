import { useCallback, useState, type FormEvent } from "react";
import {
  getAdminClients,
  getAdminEnquiries,
  getAdminDashboardSummary,
  getAdminClientsFromApi,
  getAdminEnquiriesFromApi,
} from "../lib/admin";
import { CreateDriver } from "../components/CreateDriver";
import { EditDriver } from "../components/EditDriver";
import {
  approveDriver,
  getAllDriverPayouts,
  getDriverPayoutHistory,
  listDrivers,
  listInactiveDrivers,
  rejectDriver,
  saveDriverPaymentDetails,
  type InactiveDriver,
} from "../lib/driverAdminApi";
import type { CabDriver } from "../lib/admin";
import { approveAdvertisement, getAllAdvertisements } from "../lib/portal";
import type { Advertisement } from "../lib/advertisements";
import { moneyFormat, numberFormat } from "../lib/campaign";
import { ViewAd } from "./ViewAd";
import { AdminCharts } from "../components/AdminCharts";
import { EnquiryFollowUp } from "../components/EnquiryFollowUp";
import { useClientResource } from "../lib/useClientResource";
import {
  UnfinishedRegistrations,
  ClientRegistrationFollowUp,
} from "../components/RegistrationFollowUps";
import { PaginatedList } from "../components/PaginatedList";
import { CampaignRejection } from "../components/CampaignRejection";
import { CampaignApproval } from "../components/CampaignApproval";
import { AdminCampaignCreative } from "../components/AdminCampaignCreative";
import { CreateAccount, OpenClientAccount } from "../components/AdminCreate";
import { SidebarToggle } from "../components/SidebarToggle";
import { NavIcon } from "../components/NavIcon";
import { hasAdminCampaignApi } from "../lib/adminCampaignApi";
import type { ClientCampaign } from "../lib/campaignModel";

const sections = [
  ["dashboard", "Overview", "dashboard"],
  ["clients", "Clients", "users"],
  ["unfinished-registrations", "Unfinished registrations", "clipboard"],
  ["enquiries", "Enquiries", "mail"],
  ["cabs", "Cabs & drivers", "car"],
  ["approvals", "Ad approvals", "check"],
] as const;

const emptyCabs: CabDriver[] = [];

type DriverPaymentRow = {
  driverId: string;
  driver: string;
  car: string;
  transactionId: string;
  amount: number;
  status: string;
  reference: string | null;
  periodStart: string;
  periodEnd: string;
  paidAt: string | null;
};

const monthOptions = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function adminLink(section: string, id?: string) {
  const params = new URLSearchParams({ section });
  if (id) params.set("id", id);
  return `admin.html?${params}`;
}

function loadData() {
  try {
    return {
      data: {
        clients: getAdminClients(),
        enquiries: getAdminEnquiries(),
        ads: getAllAdvertisements(),
      },
      error: "",
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : "Admin data could not be loaded.",
    };
  }
}

function ApprovalForm({
  ad,
  onApproved,
}: {
  ad: Advertisement;
  onApproved: () => void;
}) {
  const [plays, setPlays] = useState(String(ad.target));
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed) {
      setError("Confirm that you have reviewed the campaign before approval.");
      return;
    }
    try {
      approveAdvertisement(ad.id, plays, amount);
      onApproved();
    } catch (approvalError) {
      setError(
        approvalError instanceof Error
          ? approvalError.message
          : "The approval could not be saved.",
      );
    }
  }

  return (
    <section
      className="dashboard-panel admin-approval-panel"
      aria-labelledby="approval-heading"
    >
      <div className="dashboard-panel-heading">
        <div>
          <h2 id="approval-heading">Review & approve</h2>
          <p>Set the agreed delivery target and total campaign amount.</p>
        </div>
        <span className="campaign-status campaign-status-pending-approval">
          Pending approval
        </span>
      </div>
      <p className="fine">{ad.note}</p>
      <form onSubmit={submit}>
        <div className="fields">
          <div className="field">
            <label htmlFor="approval-plays">Assigned plays *</label>
            <input
              id="approval-plays"
              type="number"
              min="1"
              step="1"
              required
              value={plays}
              onChange={(event) => setPlays(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="approval-amount">
              Total campaign amount (INR) *
            </label>
            <input
              id="approval-amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="For example, 12500.00"
            />
          </div>
        </div>
        <label className="admin-confirm">
          <input
            type="checkbox"
            checked={confirmed}
            required
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          <span>
            I have reviewed the overview. This records approval only; no payment
            is collected and no campaign goes live.
          </span>
        </label>
        <p className="error" role="alert">
          {error}
        </p>
        <button className="button yellow small" type="submit">
          Approve ad
        </button>
      </form>
    </section>
  );
}

export function AdminPortal() {
  const [result, setResult] = useState(loadData);
  const params = new URLSearchParams(window.location.search);
  const section = params.get("section") ?? "dashboard";
  const id = params.get("id");
  const pickingPaymentDriver = section === "cabs" && params.get("pick") === "payment";
  const paymentDetailsRequested = section === "cab" && params.get("payment") === "1";
  const loadDashboardSummary = useCallback(
    () =>
      section === "dashboard"
        ? getAdminDashboardSummary()
        : Promise.resolve(null),
    [section],
  );
  const loadApiClients = useCallback(
    () =>
      section === "clients" ||
      section === "client" ||
      (hasAdminCampaignApi && (section === "ad" || section === "approvals"))
        ? getAdminClientsFromApi()
        : Promise.resolve(null),
    [section],
  );
  const {
    data: dashboardSummary,
    error: dashboardSummaryError,
    refresh: refreshDashboardSummary,
  } = useClientResource(loadDashboardSummary);
  const {
    data: apiClients,
    loading: clientsLoading,
    error: clientsError,
    refresh: refreshClients,
  } = useClientResource(loadApiClients);
  const loadApiEnquiries = useCallback(
    () =>
      section === "enquiries"
        ? getAdminEnquiriesFromApi()
        : Promise.resolve(null),
    [section],
  );
  const {
    data: apiEnquiries,
    loading: enquiriesLoading,
    error: enquiriesError,
    refresh: refreshEnquiries,
  } = useClientResource(loadApiEnquiries);
  const [search, setSearch] = useState("");
  const [serviceArea, setServiceArea] = useState("All service areas");
  const [availability, setAvailability] = useState("All availability");
  const [paymentMonth, setPaymentMonth] = useState("All months");
  const [paymentYear, setPaymentYear] = useState("All years");
  const [status, setStatus] = useState("");

  const [cabsTab, setCabsTab] = useState<"drivers" | "payments" | "approvals">(
    params.get("tab") === "payments"
      ? "payments"
      : params.get("tab") === "approvals"
        ? "approvals"
        : "drivers",
  );
  const [pickerTab, setPickerTab] = useState<"all" | "recent">("all");
  const [recentDrivers, setRecentDrivers] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem("adrover-recent-payment-drivers") ?? "[]");
      return Array.isArray(saved) ? saved.filter((value): value is string => typeof value === "string") : [];
    } catch {
      return [];
    }
  });
  const [cabPaymentNotice, setCabPaymentNotice] = useState("");
  const [cabPaymentError, setCabPaymentError] = useState("");
  const [cabPaymentBusy, setCabPaymentBusy] = useState(false);
  const [enquiryFilter, setEnquiryFilter] = useState<
    "All" | "Awaiting reply" | "Replied"
  >("All");
  const activeSection =
    section === "client"
      ? "clients"
      : section === "cab"
        ? "cabs"
        : section === "ad"
          ? "approvals"
          : section;
  const { data, error } = result;
  const loadCabs = useCallback(
    () => section === "cab" || section === "cabs"
      ? listDrivers()
      : Promise.resolve(null),
    [section],
  );
  const {
    data: liveCabs,
    error: cabsError,
    refresh: refreshCabs,
  } = useClientResource(loadCabs);
  const cabs = liveCabs ?? emptyCabs;
  const loadCabPayments = useCallback(
    () => section === "cabs" && cabsTab === "payments"
      ? getAllDriverPayouts()
      : Promise.resolve([]),
    [cabsTab, section],
  );
  const {
    data: payoutRecords,
    loading: cabPaymentsLoading,
    error: cabPaymentsError,
    refresh: refreshCabPayments,
  } = useClientResource(loadCabPayments);
  const loadInactiveDrivers = useCallback(
    () =>
      section === "cabs" && cabsTab === "approvals"
        ? listInactiveDrivers()
        : Promise.resolve([] as InactiveDriver[]),
    [cabsTab, section],
  );
  const {
    data: inactiveDrivers,
    loading: inactiveDriversLoading,
    error: inactiveDriversError,
    refresh: refreshInactiveDrivers,
  } = useClientResource(loadInactiveDrivers);
  const [approvalActionId, setApprovalActionId] = useState<string | null>(null);
  const [approvalError, setApprovalError] = useState("");
  const [previewLicense, setPreviewLicense] = useState<{
    name: string;
    url: string;
  } | null>(null);

  async function handleApproveDriver(id: string) {
    setApprovalActionId(id);
    setApprovalError("");
    try {
      await approveDriver(id);
      refreshInactiveDrivers();
      refreshCabs();
    } catch (err) {
      setApprovalError(
        err instanceof Error ? err.message : "Could not approve driver.",
      );
    } finally {
      setApprovalActionId(null);
    }
  }

  async function handleRejectDriver(id: string) {
    setApprovalActionId(id);
    setApprovalError("");
    try {
      await rejectDriver(id);
      refreshInactiveDrivers();
    } catch (err) {
      setApprovalError(
        err instanceof Error ? err.message : "Could not reject driver.",
      );
    } finally {
      setApprovalActionId(null);
    }
  }
  const driversById = new Map(cabs.map((driver) => [driver.id, driver]));
  const cabPayments: DriverPaymentRow[] = (payoutRecords ?? []).map((payout) => {
    const driver = driversById.get(payout.driverId);
    return {
      driverId: payout.driverId,
      driver: payout.driverName ?? driver?.driver ?? payout.driverId,
      car: payout.vehicleNumber ?? driver?.car ?? "—",
      transactionId: payout.transactionId,
      amount: payout.amount,
      status: payout.status,
      reference: payout.reference ?? payout.note,
      periodStart: payout.paymentMonth,
      periodEnd: payout.paymentMonth,
      paidAt: payout.scheduledAt === "-" ? null : payout.scheduledAt,
    };
  });
  const loadCabPayoutHistory = useCallback(async () => {
    if (section !== "cab" || !id) return [];
    return getDriverPayoutHistory(id);
  }, [id, section]);
  const {
    data: cabPayoutHistory,
    loading: cabPayoutHistoryLoading,
    error: cabPayoutHistoryError,
    refresh: refreshCabPayoutHistory,
  } = useClientResource(loadCabPayoutHistory);
  const query = search.trim().toLowerCase();
  const matches = (...values: string[]) =>
    values.join(" ").toLowerCase().includes(query);
  const enquiries = apiEnquiries ?? [];
  const enquiryReplyStatus = (entry: (typeof enquiries)[number]) =>
    entry.update?.status ?? entry.replyStatus ?? "Awaiting reply";
  const enquiryCounts = {
    All: enquiries.length,
    "Awaiting reply": enquiries.filter(
      (entry) => enquiryReplyStatus(entry) === "Awaiting reply",
    ).length,
    Replied: enquiries.filter(
      (entry) => enquiryReplyStatus(entry) === "Replied",
    ).length,
  };
  const filteredEnquiries = enquiries
    .filter(
      (entry) =>
        (enquiryFilter === "All" ||
          enquiryReplyStatus(entry) === enquiryFilter) &&
        matches(entry.name, entry.business, entry.email, entry.message),
    )
    .sort(
      (left, right) =>
        Number(enquiryReplyStatus(left) === "Replied") -
        Number(enquiryReplyStatus(right) === "Replied"),
    );
  const clients = apiClients ?? [];
  const filteredClients = clients.filter((entry) =>
    matches(entry.name, entry.email, entry.contact),
  );
  const filteredCabs = cabs.filter((cab) =>
    matches(cab.driver, cab.car, cab.phone, cab.email, cab.area, cab.screenId) &&
    (serviceArea === "All service areas" || cab.area === serviceArea) &&
    (availability === "All availability" || cab.status === availability),
  );
  const cabServiceAreas = Array.from(new Set(cabs.map((cab) => cab.area).filter(Boolean))).sort();
  const pickerCabs = cabs.filter((driver) =>
    matches(driver.id, driver.driver, driver.car, driver.phone) &&
    (serviceArea === "All service areas" || driver.area === serviceArea) &&
    (pickerTab === "all" || recentDrivers.includes(driver.id)),
  );

  const filteredCabPayments = (cabPayments ?? []).filter((entry) => {
    const paymentDate = new Date(entry.paidAt ?? entry.periodStart);
    const month = monthOptions[paymentDate.getMonth()] ?? "";
    const year = String(paymentDate.getFullYear());
    return (
      matches(
        entry.driver,
        entry.car,
        entry.transactionId,
        entry.status,
        entry.reference ?? "",
      ) &&
      (paymentMonth === "All months" || month === paymentMonth) &&
      (paymentYear === "All years" || year === paymentYear)
    );
  });
  const paymentYears = Array.from(
    new Set(
      (cabPayments ?? []).map((entry) => {
        const date = new Date(entry.paidAt ?? entry.periodStart);
        return Number.isFinite(date.getTime()) ? String(date.getFullYear()) : "";
      }).filter(Boolean),
    ),
  ).sort((left, right) => Number(right) - Number(left));
  const liveCampaigns = clients
    .flatMap((entry) => entry.ads)
    .filter(
      (entry): entry is ClientCampaign =>
        "paidAmount" in entry && typeof entry.paidAmount === "number",
    );
  const allAds: Advertisement[] = data?.ads ?? [];
  const liveAd = liveCampaigns.find((entry) => entry.id === id);
  const ad = liveAd ?? allAds.find((entry) => entry.id === id);
  const client = clients.find((entry) => entry.id === id);
  const cab = cabs.find((entry) => entry.id === id);
  const pendingCount = hasAdminCampaignApi
    ? apiClients
      ? liveCampaigns.filter((entry) => entry.status === "Pending approval")
          .length
      : dashboardSummary?.adsAwaitingApproval
    : allAds.filter((entry) => entry.status === "Pending approval").length;
  const title =
    section === "client"
      ? (client?.name ?? "Client not found")
      : section === "cab"
        ? (cab?.driver ?? "Cab driver not found")
        : (sections.find(([key]) => key === section)?.[1] ?? "Page not found");

  async function submitCabPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cab || cabPaymentBusy) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const monthName = String(values.get("month") ?? "").trim();
    const transactionId = String(values.get("transactionId") ?? "").trim();
    const paymentDate = String(values.get("paymentDate") ?? "").trim();
    const amountText = String(values.get("paymentAmount") ?? "").trim();
    const note = String(values.get("note") ?? "").trim();

    setCabPaymentNotice("");
    setCabPaymentError("");
    setCabPaymentBusy(true);
    try {
      const monthIndex = monthOptions.indexOf(
        monthName as (typeof monthOptions)[number],
      );
      if (monthIndex < 0) throw new Error("Choose a valid payment month.");
      if (!transactionId) throw new Error("Enter a transaction ID.");
      if (!paymentDate) throw new Error("Choose a valid payment date.");
      const amount = Number(amountText);
      if (!Number.isFinite(amount) || amount <= 0)
        throw new Error("Enter a valid payment amount.");
      if (!note) throw new Error("Enter a note.");

      const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(paymentDate);
      if (!dateParts) throw new Error("Choose a valid payment date.");
      const [, year, month, day] = dateParts;
      if (Number(month) !== monthIndex + 1)
        throw new Error("Payment month and payment date month must match.");
      const paymentMonth = `${year}-${month}`;
      const scheduledAt = `${year}-${month}-${day}`;

      await saveDriverPaymentDetails(cab.id, {
        paymentMonth,
        transactionId,
        amount,
        note,
        scheduledAt,
      });

      form.reset();
      setCabPaymentNotice("Payment details saved successfully.");
      refreshCabPayoutHistory();
    } catch (saveError) {
      setCabPaymentError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save payment details.",
      );
    } finally {
      setCabPaymentBusy(false);
    }
  }

  function adTable(
    ads: Advertisement[],
    emptyMessage = "No advertisements match this view.",
    initialPageSize = 10,
  ) {
    return (
      <PaginatedList
        rows={ads}
        label="Advertisements"
        filterKey={`${section}:${id ?? ""}:${query}`}
        initialPageSize={initialPageSize}
      >
        {(pageAds) => (
          <div className="dashboard-table-scroll">
            <table className="dashboard-table admin-table">
              <thead>
                <tr>
                  <th scope="col">Advertisement</th>
                  <th scope="col">Client / brand</th>
                  <th scope="col">Status</th>
                  <th scope="col">Play target</th>
                  <th scope="col">Total amount</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {pageAds.map((entry) => (
                  <tr key={entry.id}>
                    <th scope="row">
                      <strong>{entry.name}</strong>
                      <span>{entry.area}</span>
                    </th>
                    <td>{entry.brand}</td>
                    <td>
                      <span
                        className={`campaign-status campaign-status-${entry.status.toLowerCase().replaceAll(" ", "-")}`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td>{numberFormat.format(entry.target)}</td>
                    <td>
                      {"amount" in entry && typeof entry.amount === "number"
                        ? moneyFormat.format(entry.amount)
                        : entry.approval
                          ? moneyFormat.format(entry.approval.amount)
                          : "Not assigned"}
                    </td>
                    <td>
                      <a
                        className="button ghost small"
                        aria-label={`View ad ${entry.name}`}
                        href={adminLink("ad", entry.id)}
                      >
                        View details
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {ads.length === 0 && <p className="admin-empty">{emptyMessage}</p>}
          </div>
        )}
      </PaginatedList>
    );
  }

  return (
    <section className="wrap dashboard-page admin-page">
      <aside className="dashboard-sidebar" aria-label="Website admin">
        <div className="dashboard-sidebar-head">
          <span className="dashboard-sidebar-label">WEBSITE ADMIN</span>
          <SidebarToggle />
        </div>
        <nav className="dashboard-nav" aria-label="Admin navigation">
          {sections.map(([key, label, icon]) => (
            <a
              key={key}
              href={adminLink(key)}
              title={label}
              className={
                key === activeSection ? "dashboard-nav-active" : undefined
              }
              aria-current={key === activeSection ? "page" : undefined}
            >
              <span aria-hidden="true" className="dashboard-nav-icon">
                <NavIcon name={icon} />
              </span>
              <span className="dashboard-nav-text">{label}</span>
              {key === "approvals" && pendingCount !== undefined && (
                <span className="admin-nav-count">{pendingCount}</span>
              )}
            </a>
          ))}
        </nav>
        <div className="admin-sidebar-note">
          <strong>Operations workspace</strong>
          <p>Clients, fleet and campaign approvals in one place.</p>
        </div>
      </aside>
      <div className="dashboard-content">
        {section !== "ad" && (
          <header className="dashboard-heading">
            <div>
              <span className="eyebrow">{pickingPaymentDriver || paymentDetailsRequested ? "OPERATIONS / CABS & DRIVERS / PAYMENTS" : "ADROVER OPERATIONS"}</span>
              <h1>{pickingPaymentDriver || paymentDetailsRequested ? "Record driver payment" : title}</h1>
              <p>
                {pickingPaymentDriver || paymentDetailsRequested
                  ? "Records a payment already made. No money is transferred."
                  : section === "cabs"
                  ? "Manage your drivers, vehicles and payouts."
                  : section === "enquiries"
                    ? "Review and respond to customer enquiries."
                    : section === "clients"
                      ? "Manage client accounts and campaign access."
                      : "Manage your client journey, campaign reviews and fleet information."}
              </p>
            </div>
          </header>
        )}
        {status && (
          <p className="admin-success" role="status">
            {status}
          </p>
        )}
        {error && (
          <div className="dashboard-panel">
            <h1>Unable to load admin data</h1>
            <p className="error" role="alert">
              {error}
            </p>
            <button
              className="button ghost small"
              onClick={() => {
                setResult(loadData());
                refreshDashboardSummary();
              }}
            >
              Retry loading
            </button>
          </div>
        )}
        {data && (
          <>
            {section === "dashboard" && (
              <>
                <section className="dashboard-stats" aria-label="Admin summary">
                  {[
                    [
                      "Clients present",
                      dashboardSummary
                        ? numberFormat.format(dashboardSummary.clientsPresent)
                        : "—",
                      "clients",
                      "View clients",
                    ],
                    [
                      "Enquiries",
                      dashboardSummary
                        ? numberFormat.format(dashboardSummary.enquiries)
                        : "—",
                      "enquiries",
                      "View enquiries",
                    ],
                    [
                      "Cabs in directory",
                      dashboardSummary
                        ? numberFormat.format(dashboardSummary.cabsInDirectory)
                        : "—",
                      "cabs",
                      "View cabs",
                    ],
                    [
                      "Ads awaiting approval",
                      dashboardSummary
                        ? numberFormat.format(
                            dashboardSummary.adsAwaitingApproval,
                          )
                        : "—",
                      "approvals",
                      "Review ads",
                    ],
                  ].map(([label, count, destination, link]) => (
                    <article className="dashboard-stat" key={label}>
                      <span className="dashboard-stat-label">{label}</span>
                      <strong>{count}</strong>
                      <a
                        className="dashboard-profile-link"
                        href={adminLink(String(destination))}
                      >
                        {link} &rarr;
                      </a>
                    </article>
                  ))}
                </section>
                <section
                  className="admin-totals"
                  aria-label="Advertisement and revenue totals"
                >
                  <article className="dashboard-stat">
                    <span className="dashboard-stat-label">Total ads</span>
                    <strong>
                      {dashboardSummary
                        ? numberFormat.format(dashboardSummary.totalAds)
                        : "—"}
                    </strong>
                    <span className="dashboard-stat-foot">
                      All clients and campaign statuses
                    </span>
                  </article>
                  <article className="dashboard-stat">
                    <span className="dashboard-stat-label">Total ad plays</span>
                    <strong>
                      {dashboardSummary
                        ? numberFormat.format(dashboardSummary.totalAdPlays)
                        : "—"}
                    </strong>
                    <span className="dashboard-stat-foot">
                      Delivered plays across all advertisements
                    </span>
                  </article>
                  <article className="dashboard-stat">
                    <span className="dashboard-stat-label">
                      Total revenue till date
                    </span>
                    <strong>
                      {dashboardSummary
                        ? moneyFormat.format(
                            dashboardSummary.totalRevenueTillDate,
                          )
                        : "—"}
                    </strong>
                    <span className="dashboard-stat-foot">
                      Collected campaign payments minus refunds
                    </span>
                  </article>
                </section>
                {dashboardSummaryError && (
                  <p className="error" role="alert">
                    {dashboardSummaryError}{" "}
                    <button
                      className="button ghost small"
                      onClick={refreshDashboardSummary}
                    >
                      Retry summary
                    </button>
                  </p>
                )}
                <section className="dashboard-panel admin-section">
                  <AdminCharts />
                </section>
                <section className="dashboard-panel admin-section">
                  <h2>Admin accounts</h2>
                  <CreateAccount
                    role="SuperAdmin"
                    onCreated={() =>
                      setStatus(
                        "Admin account created. Share the initial password securely.",
                      )
                    }
                  />
                </section>
                <section className="dashboard-panel admin-section">
                  <h2>From enquiry to campaign</h2>
                  <ol className="admin-workflow">
                    <li>Review client requirements</li>
                    <li>Check campaign overview</li>
                    <li>Assign plays & amount</li>
                    <li>Approve for payment / scheduling</li>
                  </ol>
                </section>
              </>
            )}
            {["clients", "enquiries", "approvals"].includes(
              section,
            ) && (
              <div className="field admin-search">
                <label htmlFor="admin-search">
                  {section === "cabs" && cabsTab === "payments"
                    ? "Search driver payments"
                    : `Search ${title.toLowerCase()}`}
                </label>
                <input
                  id="admin-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={
                    section === "cabs" && cabsTab === "payments"
                      ? "Search driver, car, transaction or reference"
                      : "Search by name, brand or contact"
                  }
                />
              </div>
            )}
            {section === "clients" && (
              <section className="dashboard-panel" aria-label="Clients">
                <CreateAccount
                  role="Client"
                  onCreated={() => {
                    setStatus(
                      "Client account created. Share the initial password securely.",
                    );
                    setSearch("");
                    refreshClients();
                  }}
                />
                {clientsLoading && (
                  <p role="status">Loading clients from the backend...</p>
                )}
                {clientsError && (
                  <p className="error" role="alert">
                    {clientsError}{" "}
                    <button
                      className="button ghost small"
                      onClick={refreshClients}
                    >
                      Retry clients
                    </button>
                  </p>
                )}
                <PaginatedList
                  rows={filteredClients}
                  label="Clients"
                  filterKey={query}
                >
                  {(pageClients) => (
                    <div className="dashboard-table-scroll">
                      <table className="dashboard-table admin-table admin-clients-table">
                        <thead>
                          <tr>
                            {[
                              "Client / business",
                              "Contact name",
                              "Email",
                              "Phone",
                              "Advertisements",
                              "Details",
                            ].map((label) => (
                              <th scope="col" key={label}>
                                {label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pageClients.map((entry) => (
                            <tr key={entry.id}>
                              <th scope="row">
                                <strong>{entry.name}</strong>
                                <span>{entry.area}</span>
                              </th>
                              <td>{entry.contact}</td>
                              <td>{entry.email}</td>
                              <td>{entry.phone}</td>
                              <td>
                                {numberFormat.format(
                                  entry.reportedAdsCount ?? entry.ads.length,
                                )}
                              </td>
                              <td>
                                <a
                                  className="button ghost small"
                                  href={adminLink("client", entry.id)}
                                >
                                  View client
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </PaginatedList>
                {!clientsLoading &&
                  !clientsError &&
                  !clients.some((entry) =>
                    matches(entry.name, entry.email, entry.contact),
                  ) && (
                    <p className="admin-empty">No clients match your search.</p>
                  )}
              </section>
            )}
            {section === "client" &&
              (client ? (
                <>
                  <a className="text-link" href={adminLink("clients")}>
                    &larr; All clients
                  </a>
                  <section
                    className="dashboard-panel admin-section"
                    aria-labelledby="client-profile-heading"
                  >
                    <div className="dashboard-panel-heading">
                      <div>
                        <h2 id="client-profile-heading">Advertiser profile</h2>
                        <p>
                          {client.profileSaved
                            ? "Business and contact details from the advertiser's saved profile."
                            : "No saved advertiser profile. Available client information is shown below."}
                        </p>
                      </div>
                    </div>
                    <dl className="view-ad-meta">
                      {[
                        ["Account name", client.contact],
                        ["Business name", client.name],
                        ["Business email", client.email],
                        ["Phone number", client.phone],
                        ["Primary service area", client.area],
                        ["Advertiser type", client.advertiserType],
                        ["Sign-in email", client.signInEmail],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                  <section className="dashboard-panel admin-section">
                    <h2>Client advertisements</h2>
                    <OpenClientAccount clientId={client.id} />
                    {adTable(
                      client.ads,
                      (client.reportedAdsCount ?? client.ads.length) > 0
                        ? `The API reports ${numberFormat.format(client.reportedAdsCount ?? 0)} advertisements, but does not include their details here.`
                        : "No advertisements are associated with this client.",
                    )}
                  </section>
                  <section className="dashboard-panel admin-section">
                    <ClientRegistrationFollowUp
                      clientId={client.id}
                      email={client.email}
                      phone={client.phone}
                    />
                  </section>
                </>
              ) : clientsLoading ? (
                <p role="status">Loading client details...</p>
              ) : clientsError ? (
                <p className="error" role="alert">
                  {clientsError}
                </p>
              ) : (
                <p className="error" role="alert">
                  Select a client from the clients list.
                </p>
              ))}
            {section === "unfinished-registrations" && (
              <UnfinishedRegistrations />
            )}
            {section === "enquiries" && (
              <section
                className="dashboard-panel admin-enquiries"
                aria-label="Enquiry list"
              >
                {enquiriesLoading && (
                  <p role="status">Loading enquiries from the backend...</p>
                )}
                {enquiriesError && (
                  <p className="error" role="alert">
                    {enquiriesError}{" "}
                    <button
                      className="button ghost small"
                      onClick={refreshEnquiries}
                    >
                      Retry enquiries
                    </button>
                  </p>
                )}
                <div
                  className="enquiry-summary"
                  role="group"
                  aria-label="Filter enquiries by reply status"
                >
                  {(["All", "Awaiting reply", "Replied"] as const).map(
                    (filter) => (
                      <button
                        key={filter}
                        type="button"
                        className={`enquiry-summary-button ${filter === "Replied" ? "enquiry-summary-replied" : filter === "Awaiting reply" ? "enquiry-summary-awaiting" : ""}`}
                        aria-pressed={enquiryFilter === filter}
                        onClick={() => setEnquiryFilter(filter)}
                      >
                        <span>
                          {filter === "All" ? "Total enquiries" : filter}
                        </span>
                        <strong>
                          {numberFormat.format(enquiryCounts[filter])}
                        </strong>
                      </button>
                    ),
                  )}
                </div>
                <p className="fine">
                  Counts include all enquiries, independent of search. Select a
                  count to filter the list.
                </p>
                <p role="status" className="fine">
                  Showing {numberFormat.format(filteredEnquiries.length)} of{" "}
                  {numberFormat.format(enquiryCounts.All)} enquiries
                  {enquiryFilter !== "All" ? ` · ${enquiryFilter}` : ""}
                  {query ? ` · Search: ${search.trim()}` : ""}
                </p>
                {(enquiryFilter !== "All" || query) && (
                  <button
                    type="button"
                    className="button ghost small"
                    onClick={() => {
                      setEnquiryFilter("All");
                      setSearch("");
                    }}
                  >
                    Clear enquiry filters
                  </button>
                )}
                <p className="fine">
                  Internal statuses and notes are shared only within this
                  browser. Marking Replied does not send an email.
                </p>
                <PaginatedList
                  rows={filteredEnquiries}
                  label="Enquiries"
                  filterKey={`${query}:${enquiryFilter}`}
                >
                  {(pageEnquiries) => (
                    <div className="dashboard-table-scroll">
                      <table className="dashboard-table admin-table">
                        <thead>
                          <tr>
                            {[
                              "Business / name",
                              "Received",
                              "Email",
                              "Phone",
                              "Objective",
                              "Requirements",
                              "Reply status",
                              "Internal notes",
                            ].map((label) => (
                              <th scope="col" key={label}>
                                {label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pageEnquiries.map((entry) => (
                            <tr key={entry.id}>
                              <th scope="row">
                                <strong>{entry.business}</strong>
                                <span>{entry.name}</span>
                              </th>
                              <td>
                                {new Date(entry.createdAt).toLocaleDateString(
                                  "en-IN",
                                )}
                              </td>
                              <td>{entry.email}</td>
                              <td>{entry.phone || "Not provided"}</td>
                              <td>{entry.goal}</td>
                              <td className="admin-enquiry-message">
                                {entry.message ||
                                  "No additional requirements provided."}
                              </td>
                              <td>
                                <span
                                  className={`enquiry-reply-status ${(entry.update?.status ?? entry.replyStatus) === "Replied" ? "enquiry-replied" : "enquiry-awaiting"}`}
                                >
                                  {entry.update?.status ??
                                    entry.replyStatus ??
                                    "Awaiting reply"}
                                </span>
                              </td>
                              <td>
                                <EnquiryFollowUp
                                  id={entry.id}
                                  business={entry.business}
                                  update={entry.update}
                                  replyStatus={entry.replyStatus}
                                  onSaved={() => {
                                    setResult(loadData());
                                    refreshEnquiries();
                                  }}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </PaginatedList>
                {!enquiriesLoading &&
                  !enquiriesError &&
                  filteredEnquiries.length === 0 && (
                    <p className="admin-empty">
                      {enquiryCounts.All === 0
                        ? "No enquiries yet."
                        : enquiryFilter === "All"
                          ? "No enquiries match your search."
                          : "No enquiries match the selected reply status and search."}
                    </p>
                  )}
              </section>
            )}
            {section === "cabs" && !pickingPaymentDriver && (
              <section className="dashboard-panel">
                <div className="dashboard-panel-heading">
                  <div>
                    <h2>Cab & driver directory</h2>
                    <p>
                      Driver and vehicle records from the directory. This is not
                      live fleet telemetry.
                    </p>
                  </div>
                  {cabsTab === "drivers" ? (
                    <CreateDriver
                      onCreated={() => {
                        setSearch("");
                        setServiceArea("All service areas");
                        setAvailability("All availability");
                        setResult(loadData());
                        refreshCabs();
                      }}
                    />
                  ) : cabsTab === "payments" ? (
                    <a
                      className="button yellow small cabs-record-payment"
                      href={`${adminLink("cabs")}&pick=payment`}
                    >
                      + Record payment
                    </a>
                  ) : null}
                </div>
                <div
                  className="cabs-tabs"
                  role="tablist"
                  aria-label="Cabs and drivers tabs"
                >
                  <button
                    type="button"
                    role="tab"
                    className={`cabs-tab-button ${cabsTab === "drivers" ? "is-active" : ""}`}
                    aria-selected={cabsTab === "drivers"}
                    aria-pressed={cabsTab === "drivers"}
                    onClick={() => {
                      setCabsTab("drivers");
                      setSearch("");
                    }}
                  >
                    <span className="cabs-tab-title">Drivers</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className={`cabs-tab-button ${cabsTab === "payments" ? "is-active" : ""}`}
                    aria-selected={cabsTab === "payments"}
                    aria-pressed={cabsTab === "payments"}
                    onClick={() => {
                      setCabsTab("payments");
                      setSearch("");
                      setPaymentMonth("All months");
                      setPaymentYear("All years");
                      refreshCabPayments();
                    }}
                  >
                    <span className="cabs-tab-title">Payments</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className={`cabs-tab-button ${cabsTab === "approvals" ? "is-active" : ""}`}
                    aria-selected={cabsTab === "approvals"}
                    aria-pressed={cabsTab === "approvals"}
                    onClick={() => {
                      setCabsTab("approvals");
                      setSearch("");
                      setApprovalError("");
                      refreshInactiveDrivers();
                    }}
                  >
                    <span className="cabs-tab-title">Approvals</span>
                  </button>
                </div>
                {cabsTab === "drivers" && (
                  <>
                    <div className="cabs-toolbar">
                      <div className="field cabs-search-field">
                        <label htmlFor="cabs-search">Search cabs &amp; drivers</label>
                        <input
                          id="cabs-search"
                          type="search"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Search by driver, vehicle number or phone"
                        />
                      </div>
                      <div className="field cabs-filter-field">
                        <label htmlFor="cabs-area">Service area</label>
                        <select
                          id="cabs-area"
                          value={serviceArea}
                          onChange={(event) => setServiceArea(event.target.value)}
                        >
                          <option>All service areas</option>
                          {cabServiceAreas.map((area) => <option key={area}>{area}</option>)}
                        </select>
                      </div>
                      <div className="field cabs-filter-field">
                        <label htmlFor="cabs-availability">Availability</label>
                        <select
                          id="cabs-availability"
                          value={availability}
                          onChange={(event) => setAvailability(event.target.value)}
                        >
                          <option>All availability</option>
                          <option>Available</option>
                          <option>Assigned</option>
                          <option>Maintenance</option>
                        </select>
                      </div>
                    </div>
                    {cabsError && (
                      <p className="error" role="alert">
                        {cabsError}
                      </p>
                    )}
                    <PaginatedList
                      rows={filteredCabs}
                      label="Cabs and drivers"
                      filterKey={query}
                    >
                      {(pageCabs) => (
                        <div className="dashboard-table-scroll">
                          <table className="dashboard-table admin-table">
                            <thead>
                              <tr>
                                {[
                                  "Driver",
                                  "Car number / model",
                                  "Contact details",
                                  "Service area",
                                  "Screen ID",
                                  "Availability",
                                  "Details",
                                ].map((label) => (
                                  <th key={label} scope="col">
                                    {label}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {pageCabs.map((cab) => (
                                <tr key={cab.id}>
                                  <th scope="row">
                                    <strong>{cab.driver}</strong>
                                  </th>
                                  <td>
                                    <strong>{cab.car}</strong>
                                    <br />
                                    {cab.model}
                                  </td>
                                  <td>
                                    {cab.phone}
                                    <br />
                                    {cab.email}
                                  </td>
                                  <td>{cab.area}</td>
                                  <td>{cab.screenId || "Not assigned"}</td>
                                  <td>{cab.status}</td>
                                  <td>
                                    <a
                                      className="button ghost small"
                                      href={adminLink("cab", cab.id)}
                                      aria-label={`View details for ${cab.driver}`}
                                    >
                                      View details
                                    </a>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {liveCabs &&
                            !cabs.some((cab) =>
                              matches(
                                cab.driver,
                                cab.car,
                                cab.phone,
                                cab.email,
                                cab.area,
                                cab.screenId,
                              ),
                            ) && (
                              <p className="admin-empty">
                                No cabs match your search.
                              </p>
                            )}
                        </div>
                      )}
                    </PaginatedList>
                  </>
                )}
                {cabsTab === "payments" && (
                  <>
                    <div className="cabs-payment-toolbar">
                      <div className="field cabs-payment-search">
                        <label htmlFor="cabs-payment-search">Search driver payments</label>
                        <input
                          id="cabs-payment-search"
                          type="search"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Search driver, car, transaction or reference"
                        />
                      </div>
                      <div className="field cabs-payment-filter">
                        <label htmlFor="cabs-payment-month">Month</label>
                        <select id="cabs-payment-month" value={paymentMonth} onChange={(event) => setPaymentMonth(event.target.value)}>
                          <option>All months</option>
                          {monthOptions.map((month) => <option key={month}>{month}</option>)}
                        </select>
                      </div>
                      <div className="field cabs-payment-filter">
                        <label htmlFor="cabs-payment-year">Year</label>
                        <select id="cabs-payment-year" value={paymentYear} onChange={(event) => setPaymentYear(event.target.value)}>
                          <option>All years</option>
                          {paymentYears.map((year) => <option key={year}>{year}</option>)}
                        </select>
                      </div>
                    </div>
                    {cabsError && (
                      <p className="error" role="alert">
                        {cabsError}
                      </p>
                    )}
                    {cabPaymentsLoading && (
                      <p role="status">Loading driver payments...</p>
                    )}
                    {cabPaymentsError && (
                      <p className="error" role="alert">
                        {cabPaymentsError}
                      </p>
                    )}
                    {filteredCabPayments.length > 0 ? (
                      <PaginatedList
                        rows={filteredCabPayments}
                        label="Driver payments"
                        filterKey={`payments:${query}`}
                      >
                        {(pagePayments) => (
                          <div className="dashboard-table-scroll">
                            <table className="dashboard-table admin-table">
                              <thead>
                                <tr>
                                  {[
                                    "Driver name",
                                    "Cab name",
                                    "Month",
                                    "Transaction ID",
                                    "Payment date",
                                    "Payment amount",
                                    "Note",
                                  ].map((label) => (
                                    <th key={label} scope="col">
                                      {label}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {pagePayments.map((entry) => (
                                  <tr
                                    key={`${entry.driverId}-${entry.transactionId}-${entry.periodStart}`}
                                  >
                                    <th scope="row">{entry.driver}</th>
                                    <td>{entry.car}</td>
                                    <td>
                                      {new Date(
                                        entry.paidAt ?? entry.periodStart,
                                      ).toLocaleString("en-IN", {
                                        month: "short",
                                        year: "numeric",
                                      })}
                                    </td>
                                    <td>{entry.transactionId}</td>
                                    <td>
                                      {entry.paidAt
                                        ? new Date(entry.paidAt).toLocaleDateString(
                                            "en-IN",
                                          )
                                        : "—"}
                                    </td>
                                    <td>{moneyFormat.format(entry.amount)}</td>
                                    <td>{entry.reference || "—"}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </PaginatedList>
                    ) : (
                      !cabPaymentsLoading &&
                      !cabPaymentsError && (
                        <div className="dashboard-table-scroll">
                          <table className="dashboard-table admin-table">
                            <thead>
                              <tr>
                                {[
                                  "Driver name",
                                  "Cab name",
                                  "Month",
                                  "Transaction ID",
                                  "Payment date",
                                  "Payment amount",
                                  "Note",
                                ].map((label) => (
                                  <th key={label} scope="col">
                                    {label}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td colSpan={7} className="admin-empty">
                                  {query
                                    ? "No driver payments match your search."
                                    : "No payouts recorded for drivers."}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )
                    )}
                  </>
                )}
                {cabsTab === "approvals" && (
                  <>
                    {(inactiveDriversError || approvalError) && (
                      <p className="inline-feedback" role="alert">
                        {approvalError || inactiveDriversError}
                      </p>
                    )}
                    {inactiveDriversLoading ? (
                      <p className="muted-note">Loading pending approvals...</p>
                    ) : (
                      <div className="table-wrap">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Driver</th>
                              <th>Phone</th>
                              <th>Email</th>
                              <th>Vehicle</th>
                              <th>Service area</th>
                              <th>License image</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(inactiveDrivers ?? []).length > 0 ? (
                              (inactiveDrivers ?? []).map((driver) => {
                                const busy = approvalActionId === driver.id;
                                const rawFile = (
                                  driver.licenseImageName ||
                                  driver.licenseImageUrl ||
                                  ""
                                ).split("?")[0];
                                const extMatch = rawFile.match(/(\.[a-zA-Z0-9]+)$/);
                                const ext = extMatch ? extMatch[1] : "";
                                const licenseLabel = `${(driver.fullName || "driver").trim().toLowerCase().replace(/\s+/g, "_")}_license${ext}`;
                                return (
                                  <tr key={driver.id}>
                                    <td>{driver.fullName || "—"}</td>
                                    <td>{driver.phone || "—"}</td>
                                    <td>{driver.email || "—"}</td>
                                    <td>
                                      {driver.vehicleNumber
                                        ? driver.vehicleModel
                                          ? `${driver.vehicleNumber} (${driver.vehicleModel})`
                                          : driver.vehicleNumber
                                        : driver.vehicleModel || "—"}
                                    </td>
                                    <td>{driver.serviceArea || "—"}</td>
                                    <td>
                                      {driver.licenseImageUrl ? (
                                        <button
                                          type="button"
                                          className="text-link"
                                          onClick={() =>
                                            setPreviewLicense({
                                              name: licenseLabel,
                                              url: driver.licenseImageUrl,
                                            })
                                          }
                                        >
                                          {licenseLabel}
                                        </button>
                                      ) : (
                                        "—"
                                      )}
                                    </td>
                                    <td>
                                      <div className="table-actions">
                                        <button
                                          type="button"
                                          className="button yellow small"
                                          disabled={busy}
                                          onClick={() =>
                                            handleApproveDriver(driver.id)
                                          }
                                        >
                                          {busy ? "Working..." : "Approve"}
                                        </button>
                                        <button
                                          type="button"
                                          className="button secondary small"
                                          disabled={busy}
                                          onClick={() =>
                                            handleRejectDriver(driver.id)
                                          }
                                        >
                                          Reject
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={7} className="empty-table-cell">
                                  No pending driver approvals.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {previewLicense && (
                      <div
                        className="modal-backdrop"
                        role="dialog"
                        aria-modal="true"
                        aria-label={previewLicense.name}
                        onClick={() => setPreviewLicense(null)}
                      >
                        <div
                          className="modal-card"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="dashboard-panel-heading">
                            <h3>{previewLicense.name}</h3>
                            <button
                              type="button"
                              className="button secondary small"
                              onClick={() => setPreviewLicense(null)}
                            >
                              Close
                            </button>
                          </div>
                          <img
                            src={previewLicense.url}
                            alt={previewLicense.name}
                            style={{
                              maxWidth: "100%",
                              maxHeight: "70vh",
                              objectFit: "contain",
                              display: "block",
                              margin: "0 auto",
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
            {pickingPaymentDriver && (
              <section className="dashboard-panel payment-driver-picker" aria-label="Find a driver for payment">
                <a className="text-link" href={`${adminLink("cabs")}&tab=payments`}>
                  &larr; Back to payments
                </a>
                <ol className="payment-picker-steps" aria-label="Payment steps">
                  <li aria-current="step"><span>1</span> Find driver</li>
                  <li><span>2</span> Payment details</li>
                </ol>
                <div className="field payment-picker-search">
                  <label htmlFor="payment-driver-search">Find a driver</label>
                  <input
                    id="payment-driver-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Driver ID, vehicle number, mobile or name"
                  />
                  <p className="fine">Enter a name, driver ID, vehicle number or mobile, or browse below.</p>
                </div>
                <div className="cabs-tabs" role="group" aria-label="Driver list">
                  <button type="button" className={`cabs-tab-button ${pickerTab === "all" ? "is-active" : ""}`} aria-pressed={pickerTab === "all"} onClick={() => setPickerTab("all")}>All drivers</button>
                  <button type="button" className={`cabs-tab-button ${pickerTab === "recent" ? "is-active" : ""}`} aria-pressed={pickerTab === "recent"} onClick={() => setPickerTab("recent")}>Recently viewed</button>
                </div>
                <div className="payment-picker-filters">
                  <div className="field">
                    <label htmlFor="payment-driver-area">Service area</label>
                    <select id="payment-driver-area" value={serviceArea} onChange={(event) => setServiceArea(event.target.value)}>
                      <option>All service areas</option>
                      {cabServiceAreas.map((area) => <option key={area}>{area}</option>)}
                    </select>
                  </div>
                  <button type="button" className="text-link payment-picker-clear" onClick={() => { setSearch(""); setServiceArea("All service areas"); }}>Clear filters</button>
                </div>
                {cabsError && <p className="error" role="alert">{cabsError}</p>}
                {!liveCabs && !cabsError && <p role="status">Loading drivers...</p>}
                {liveCabs && (
                  <PaginatedList rows={pickerCabs} label="Drivers" filterKey={`${query}:${serviceArea}:${pickerTab}`}>
                    {(pageDrivers) => (
                      <div className="dashboard-table-scroll">
                        <table className="dashboard-table admin-table payment-picker-table">
                          <thead><tr><th scope="col">Driver</th><th scope="col">Vehicle</th><th scope="col">Service area</th><th scope="col">Action</th></tr></thead>
                          <tbody>
                            {pageDrivers.map((driver) => (
                              <tr key={driver.id}>
                                <th scope="row"><strong>{driver.driver}</strong></th>
                                <td>{driver.car || "No vehicle assigned"}</td>
                                <td>{driver.area || "—"}</td>
                                <td>
                                  <a
                                    className="button ghost small"
                                    href={`${adminLink("cab", driver.id)}&payment=1`}
                                    aria-label={`Select ${driver.driver} for payment`}
                                    onClick={() => {
                                      const recent = [driver.id, ...recentDrivers.filter((entry) => entry !== driver.id)].slice(0, 10);
                                      try { sessionStorage.setItem("adrover-recent-payment-drivers", JSON.stringify(recent)); } catch { /* Storage is optional. */ }
                                      setRecentDrivers(recent);
                                    }}
                                  >Select</a>
                                </td>
                              </tr>
                            ))}
                            {pageDrivers.length === 0 && <tr><td colSpan={4}>No drivers found.</td></tr>}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </PaginatedList>
                )}
              </section>
            )}
            {section === "cab" && (
              <>
                <a className="text-link" href={paymentDetailsRequested ? `${adminLink("cabs")}&pick=payment` : adminLink("cabs")}>
                  {paymentDetailsRequested ? "← Choose another driver" : "← All cabs & drivers"}
                </a>
                {cab ? (
                  <section
                    className="dashboard-panel admin-section"
                    aria-label="Cab driver details"
                  >
                    {paymentDetailsRequested ? (
                      <>
                        <ol className="payment-picker-steps" aria-label="Payment steps">
                          <li><span>1</span> Find driver</li>
                          <li aria-current="step"><span>2</span> Payment details</li>
                        </ol>
                        <p>Selected driver: <strong>{cab.driver}</strong> · {cab.car}</p>
                      </>
                    ) : (
                      <>
                        <div className="dashboard-panel-heading">
                          <div>
                            <h2>Driver & vehicle details</h2>
                            <p>Driver and vehicle details from the directory.</p>
                          </div>
                          <span className="dashboard-panel-tag">{cab.status}</span>
                        </div>
                    <dl className="view-ad-meta">
                      {[
                        ["Driver name", cab.driver],
                        ["Cab ID", cab.id],
                        ["Car number", cab.car],
                        ["Vehicle model", cab.model],
                        ["Phone number", cab.phone],
                        ["Email address", cab.email],
                        ["Service area", cab.area],
                        ["Screen ID", cab.screenId || "Not assigned"],
                        ["Availability", cab.status],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <EditDriver
                      key={cab.id + cab.screenId + cab.status}
                      driver={cab}
                      onSaved={() => {
                        setResult(loadData());
                        refreshCabs();
                      }}
                    />
                      </>
                    )}
                    <section
                      id="cab-payment-details"
                      className="dashboard-panel admin-section"
                      aria-label="Driver payment details"
                    >
                      {paymentDetailsRequested && (
                        <>
                      <h3>Driver payment details</h3>
                      <form onSubmit={submitCabPayment}>
                        <fieldset disabled={cabPaymentBusy}>
                          <div className="fields">
                          <div className="field">
                            <label htmlFor="cab-payment-month">Month *</label>
                            <select id="cab-payment-month" name="month" required>
                              <option value="">Select month</option>
                              {monthOptions.map((month) => (
                                <option key={month} value={month}>
                                  {month}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="field">
                            <label htmlFor="cab-transaction-id">
                              Transaction ID *
                            </label>
                            <input
                              id="cab-transaction-id"
                              name="transactionId"
                              type="text"
                              maxLength={100}
                              required
                            />
                          </div>
                          <div className="field">
                            <label htmlFor="cab-payment-date">Payment date *</label>
                            <input
                              id="cab-payment-date"
                              name="paymentDate"
                              type="date"
                              required
                            />
                          </div>
                          <div className="field">
                            <label htmlFor="cab-payment-amount">
                              Payment amount *
                            </label>
                            <input
                              id="cab-payment-amount"
                              name="paymentAmount"
                              type="text"
                              required
                            />
                          </div>
                          <div className="field">
                            <label htmlFor="cab-payment-note">Note *</label>
                            <textarea
                              id="cab-payment-note"
                              name="note"
                              maxLength={2000}
                              required
                            />
                          </div>
                            </div>
                            <button className="button yellow small" type="submit">
                              {cabPaymentBusy ? "Saving..." : "Save payment details"}
                            </button>
                          </fieldset>
                        </form>
                        {cabPaymentError && (
                          <p className="error" role="alert">
                            {cabPaymentError}
                          </p>
                        )}
                        {cabPaymentNotice && <p role="status">{cabPaymentNotice}</p>}
                        </>
                      )}
                        <h4>Previous payment details</h4>
                        {cabPayoutHistoryLoading && (
                          <p role="status">Loading previous payment details...</p>
                        )}
                        {cabPayoutHistoryError && (
                          <p className="error" role="alert">
                            {cabPayoutHistoryError}
                          </p>
                        )}
                        {!cabPayoutHistoryLoading && !cabPayoutHistoryError && cabPayoutHistory?.length === 0 && (
                          <p className="admin-empty">No previous payments found.</p>
                        )}
                        {!cabPayoutHistoryLoading && !cabPayoutHistoryError && !!cabPayoutHistory?.length && (
                          <div className="dashboard-table-scroll">
                            <table className="dashboard-table admin-table">
                              <thead>
                                <tr>
                                  {[
                                    "Driver name",
                                    "Cab name",
                                    "Month",
                                    "Transaction ID",
                                    "Payment date",
                                    "Payment amount",
                                    "Note",
                                  ].map((label) => (
                                    <th key={label} scope="col">
                                      {label}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                  {(cabPayoutHistory ?? []).map((entry) => {
                                    const monthText = /^\d{4}-\d{2}$/.test(entry.paymentMonth)
                                      ? new Date(`${entry.paymentMonth}-01`).toLocaleString(
                                          "en-IN",
                                          { month: "short", year: "numeric" },
                                        )
                                      : entry.paymentMonth;
                                    const paymentDate = Number.isFinite(
                                      Date.parse(entry.scheduledAt),
                                    )
                                      ? new Date(entry.scheduledAt).toLocaleDateString(
                                          "en-IN",
                                        )
                                      : entry.scheduledAt;
                                    return (
                                      <tr
                                        key={`${cab.id}-${entry.transactionId}-${entry.paymentMonth}`}
                                      >
                                        <th scope="row">{cab.driver}</th>
                                        <td>{cab.car}</td>
                                        <td>{monthText}</td>
                                        <td>{entry.transactionId}</td>
                                        <td>{paymentDate}</td>
                                        <td>{moneyFormat.format(entry.amount)}</td>
                                        <td>{entry.note || "—"}</td>
                                      </tr>
                                    );
                                  })}
                              </tbody>
                            </table>
                          </div>
                        )}
                    </section>
                  </section>
                ) : cabsError ? (
                  <p className="error" role="alert">
                    {cabsError}
                  </p>
                ) : !liveCabs ? (
                  <p role="status">Loading driver details...</p>
                ) : (
                  <p className="error" role="alert">
                    This cab driver was not found. Select a record from the cab
                    directory.
                  </p>
                )}
              </>
            )}
            {section === "approvals" && (
              <section className="dashboard-panel">
                {hasAdminCampaignApi && (
                  <>
                    <h2>Campaigns for review</h2>
                    <p className="fine">
                      Open a campaign to review its details, approve it, or
                      reject it with a reason.
                    </p>
                    {clientsLoading && (
                      <p role="status">Loading campaigns...</p>
                    )}
                    {clientsError && (
                      <p className="error" role="alert">
                        {clientsError}{" "}
                        <button
                          type="button"
                          className="button ghost small"
                          onClick={refreshClients}
                        >
                          Retry campaigns
                        </button>
                      </p>
                    )}
                    {adTable(
                      liveCampaigns.filter(
                        (entry) =>
                          (entry.status === "Pending approval" ||
                            entry.status === "Approved" ||
                            entry.status === "Rejected") &&
                          matches(entry.name, entry.brand, entry.status),
                      ),
                    )}
                  </>
                )}
              </section>
            )}
            {section === "ad" &&
              (ad ? (
                <>
                  <a
                    href={
                      liveAd
                        ? adminLink("approvals")
                        : adminLink(
                            "client",
                            clients.find((entry) =>
                              entry.ads.some((item) => item.id === ad.id),
                            )?.id,
                          )
                    }
                    className="text-link"
                  >
                    &larr; {liveAd ? "Back to approvals" : "Client details"}
                  </a>
                  {!liveAd && <ViewAd admin advertisement={ad} />}
                  {liveAd && (
                    <>
                      <section className="dashboard-panel admin-section admin-campaign-details">
                        <span className="eyebrow">CAMPAIGN DETAILS</span>
                        <h2>{liveAd.name}</h2>
                        <span
                          className={`campaign-status campaign-status-${liveAd.status.toLowerCase().replaceAll(" ", "-")}`}
                        >
                          {liveAd.status}
                        </span>
                        <dl className="admin-campaign-summary">
                          <div>
                            <dt>Brand</dt>
                            <dd>{liveAd.brand}</dd>
                          </div>
                          <div>
                            <dt>Service area</dt>
                            <dd>{liveAd.area}</dd>
                          </div>
                          <div>
                            <dt>Advertiser</dt>
                            <dd>
                              {clients.find((entry) =>
                                entry.ads.some((item) => item.id === liveAd.id),
                              )?.name ?? liveAd.brand}
                            </dd>
                          </div>
                          <div>
                            <dt>Submitted</dt>
                            <dd>{liveAd.submitted}</dd>
                          </div>
                          <div>
                            <dt>Campaign period</dt>
                            <dd>{liveAd.dates}</dd>
                          </div>
                          <div>
                            <dt>Requested cabs</dt>
                            <dd>{numberFormat.format(liveAd.cabs)}</dd>
                          </div>
                          <div>
                            <dt>Requested plays</dt>
                            <dd>{numberFormat.format(liveAd.target)}</dd>
                          </div>
                          <div>
                            <dt>Delivered plays</dt>
                            <dd>{numberFormat.format(liveAd.plays)}</dd>
                          </div>
                          <div>
                            <dt>Campaign amount</dt>
                            <dd>{moneyFormat.format(liveAd.amount)}</dd>
                          </div>
                          <div>
                            <dt>Amount paid</dt>
                            <dd>{moneyFormat.format(liveAd.paidAmount)}</dd>
                          </div>
                          <div>
                            <dt>Creative</dt>
                            <dd>
                              {liveAd.hasVideo
                                ? "Video uploaded"
                                : "Video missing"}{" "}
                              ·{" "}
                              {liveAd.hasBanner
                                ? "Banner uploaded"
                                : "Banner missing"}
                            </dd>
                          </div>
                        </dl>
                        <div className="admin-campaign-description">
                          <strong>Campaign description</strong>
                          <p>{liveAd.note}</p>
                          {(liveAd.hasVideo || liveAd.hasBanner) && (
                            <AdminCampaignCreative id={liveAd.id} />
                          )}
                        </div>
                      </section>
                      <div className="admin-campaign-actions">
                      {liveAd.status === "Pending approval" && (
                        <CampaignApproval
                          key={liveAd.id}
                          ad={liveAd}
                          onApproved={() => {
                            setStatus(
                              "Campaign approved. Awaiting payment/scheduling; no charges collected.",
                            );
                            refreshClients();
                          }}
                        />
                      )}
                      {(liveAd.status === "Pending approval" ||
                        liveAd.status === "Approved" ||
                        liveAd.status === "Rejected") && (
                        <CampaignRejection
                          key={liveAd.id}
                          ad={liveAd}
                          onChanged={refreshClients}
                        />
                      )}
                      </div>
                    </>
                  )}
                  {!liveAd && ad.status === "Pending approval" && (
                    <ApprovalForm
                      key={ad.id}
                      ad={ad}
                      onApproved={() => {
                        setResult(loadData());
                        setStatus(
                          "Ad approved. Awaiting payment/scheduling; no charges collected.",
                        );
                      }}
                    />
                  )}
                </>
              ) : clientsLoading && hasAdminCampaignApi ? (
                <p role="status">Loading advertisement...</p>
              ) : clientsError && hasAdminCampaignApi ? (
                <p className="error" role="alert">
                  {clientsError}
                </p>
              ) : (
                <section className="dashboard-panel">
                  <h1>Advertisement not found</h1>
                  <a href={adminLink("approvals")}>Back to approvals</a>
                </section>
              ))}
            {![
              "dashboard",
              "clients",
              "client",
              "enquiries",
              "cabs",
              "cab",
              "approvals",
              "ad",
            ].includes(section) && (
              <a className="button ghost small" href="admin.html">
                Return to admin overview
              </a>
            )}
          </>
        )}
      </div>
    </section>
  );
}
