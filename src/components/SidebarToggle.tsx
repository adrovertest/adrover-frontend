import { useEffect, useState } from "react";

const storageKey = "adrover-sidebar-collapsed";
const rootClass = "sidebar-collapsed";

function readCollapsed() {
  try {
    return localStorage.getItem(storageKey) === "1";
  } catch {
    return false;
  }
}

export function SidebarToggle() {
  const [collapsed, setCollapsed] = useState(readCollapsed);

  useEffect(() => {
    document.documentElement.classList.toggle(rootClass, collapsed);
    try {
      localStorage.setItem(storageKey, collapsed ? "1" : "0");
    } catch {
      // Storage may be unavailable (private mode); the toggle still works for this page.
    }
  }, [collapsed]);

  const label = collapsed ? "Expand navigation" : "Collapse navigation";
  return (
    <button
      type="button"
      className="sidebar-toggle"
      aria-label={label}
      aria-expanded={!collapsed}
      title={label}
      onClick={() => setCollapsed((value) => !value)}
    >
      <span aria-hidden="true">{collapsed ? "»" : "«"}</span>
    </button>
  );
}
