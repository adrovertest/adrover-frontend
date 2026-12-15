const pageNames = new Set([
  "index", "faq", "pricing", "register", "partner", "contact", "login", "dashboard",
  "profile", "create-ad", "advertisements", "view-ad", "payments",
  "admin-login", "admin", "driver-login", "driver",
]);

export function currentPageFilename(defaultPage: string): string {
  const url = new URL(window.location.href);
  const segments = url.pathname.split("/").filter(Boolean);
  const last = segments.at(-1) ?? "";
  if (last.endsWith(".html")) {
    const name = last.slice(0, -5);
    if (!pageNames.has(name)) return last;
    if (!document.querySelector("base")) {
      const base = document.createElement("base");
      base.href = new URL("./", url).href;
      document.head.prepend(base);
    }
    const prefix = url.pathname.slice(0, -last.length);
    url.pathname = name === "index" ? prefix : `${prefix}${name}/`;
    window.history.replaceState(window.history.state, "", url);
    return last;
  }
  if (pageNames.has(last) && last !== "index") return `${last}.html`;
  return defaultPage;
}

export function currentPageFragment(fragment: string): string {
  return `${window.location.pathname}${window.location.search}${fragment}`;
}
