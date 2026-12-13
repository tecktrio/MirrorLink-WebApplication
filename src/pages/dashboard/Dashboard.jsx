import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { CookieContext } from "../../Contexts/CookieContext";
import { CHECK_PLAN } from "../../serverRequests/ServerRequests";
import PublicAccountActions from "../../components/PublicAccountActions";
import "./Dashboard.css";
import ConsoleIcon from "../../components/ConsoleIcon";

const sections = [
  ["/setup", "Home"], ["/manage_sites", "Sites"], ["/manage_contents", "Contents"],
  ["/qr-codes", "QR", "QR Codes"], ["/tokens", "Tokens"], ["/subscription", "Plan", "Subscription"],
];

const innerPages = {
  "/addsite": ["/manage_sites", "Add site"],
  "/manage_mirrors": ["/manage_sites", "Screens"],
  "/addmirror": ["/manage_sites", "Add screen"],
  "/selectmirror": ["/manage_sites", "Select screen"],
  "/contentlist": ["/manage_sites", "Screen timeline"],
  "/addcontent": ["/manage_contents", "Upload content"],
  "/selectcontent": ["/manage_contents", "Select content"],
  "/updatecontent": ["/manage_contents", "Update content"],
  "/manage_menus": ["/manage_contents", "Menus"],
  "/custom-menu": ["/manage_contents", "Menu editor"],
};

function Breadcrumb({ items }) {
  return (
    <nav className="ml-console-breadcrumb" aria-label="Breadcrumb">
      <ol>
        {items.map(({ label, to }) => (
          <li key={to || label}>
            {to ? <Link to={to}>{label}</Link> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function Dashboard() {
  const { getCookie, removeCookie } = useContext(CookieContext);
  const { pathname, search } = useLocation();
  const [openSiteName, setOpenSiteName] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const sidebar = useRef(null);

  const closeMenu = () => {
    if (sidebar.current?.open) sidebar.current.close();
  };

  useEffect(() => {
    closeMenu();
  }, [pathname, search]);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 900px)");
    const handleResize = event => { if (!event.matches) closeMenu(); };
    mobile.addEventListener("change", handleResize);
    return () => mobile.removeEventListener("change", handleResize);
  }, []);

  const basePath = `/${pathname.split("/")[1]}`.toLowerCase();
  const publicPage = ["/", "/pricing", "/privacy-policy", "/privacy"].includes(basePath);
  const billingPage = basePath === "/subscription";
  const loginKey = publicPage ? undefined : getCookie("login_key");
  const [accountPlan, setAccountPlan] = useState(null);

  useEffect(() => {
    if (!loginKey) return;
    let current = true;
    CHECK_PLAN(loginKey)
      .then(({ plan, subscription }) => {
        if (current) setAccountPlan({ loginKey, name: plan?.name || subscription?.plan_name || "Plan unavailable" });
      })
      .catch(() => {
        if (current) setAccountPlan({ loginKey, name: "Plan unavailable" });
      });
    return () => { current = false; };
  }, [loginKey, billingPage]);

  if (publicPage) return <Outlet />;

  const siteDetail = basePath === "/setup" && openSiteName;
  const qrDetail = basePath === "/qr-codes" && pathname.replace(/\/$/, "").toLowerCase() !== basePath;
  const timelineScreen = basePath === "/addcontent" && new URLSearchParams(search).get("screen");
  const [rootPath, pageLabel] = siteDetail
    ? ["/manage_sites", openSiteName]
    : timelineScreen
      ? ["/manage_sites", "Upload content"]
      : innerPages[basePath] || [basePath];
  const rootSection = sections.find(([to]) => to === rootPath);
  const breadcrumbs = rootSection ? [{
    label: rootSection[2] || rootSection[1],
    to: pageLabel ? rootPath : undefined,
  }] : [];
  if (timelineScreen) {
    breadcrumbs.push({ label: "Screen timeline", to: `/contentlist?screen=${encodeURIComponent(timelineScreen)}` });
  }
  if (basePath === "/custom-menu") breadcrumbs.push({ label: "Menus", to: "/manage_menus" });
  if (pageLabel) breadcrumbs.push({ label: pageLabel });

  const renderSidebar = mobile => (
    <div className="ml-console-sidebar-body">
      <div className="ml-console-sidebar-header">
        <Link to="/setup" className="ml-console-brand" onClick={closeMenu}>
          <img src="/logo.png" alt="ScreenPilot" />
        </Link>
        {mobile && (
          <button type="button" className="ml-console-menu-button" aria-label="Close menu" onClick={closeMenu}>
            <ConsoleIcon name="Close" />
          </button>
        )}
      </div>
      <nav className="ml-console-nav" aria-label="Control panel">
        {sections.map(([to, name, full]) => (
          <Link
            key={to}
            to={to}
            aria-current={to === rootPath ? (pageLabel || qrDetail ? "location" : "page") : undefined}
            onClick={() => {
              closeMenu();
              if (name === "Home") {
                removeCookie("site_id");
                setOpenSiteName("");
              }
            }}
          >
            <ConsoleIcon name={name} />
            <span>{full || name}</span>
          </Link>
        ))}
      </nav>
      <PublicAccountActions className="ml-console-account" accountDetails={
        accountPlan?.loginKey === loginKey && accountPlan?.name ? (
          <Link to="/subscription" className="ml-console-account-plan" onClick={closeMenu}>
            {accountPlan.name}
          </Link>
        ) : null
      } />
    </div>
  );

  return (
    <div className="ml-console ml-console-with-sidebar">
      <aside className="ml-console-sidebar ml-console-desktop-sidebar">
        {renderSidebar(false)}
      </aside>
      <dialog ref={sidebar} id="control-panel-sidebar" className="ml-console-sidebar ml-console-mobile-drawer"
        aria-label="Control panel menu" onClose={() => setMenuOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) closeMenu(); }}>
        {renderSidebar(true)}
      </dialog>
      <div className="min-w-0">
        <main className="ml-console-main">
          <div className="ml-console-page-top">
            <button type="button" className="ml-console-menu-button ml-console-open-menu" aria-label="Open menu"
              aria-haspopup="dialog" aria-controls="control-panel-sidebar" aria-expanded={menuOpen}
              onClick={() => {
                sidebar.current.showModal();
                setMenuOpen(true);
              }}>
              <ConsoleIcon name="Menu" />
            </button>
            {!qrDetail && breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
          </div>
          <Outlet context={setOpenSiteName} />
        </main>
        <footer className="ml-console-footer"><span>ScreenPilot · Wireless display management</span><Link to="/subscription">Subscription details</Link><Link to="/privacy-policy">Privacy Policy</Link><a className="ml-footer-credit" href="https://bigburry.com" target="_blank" rel="noopener noreferrer">Made by Bigburry Hypersystems LLP</a></footer>
      </div>
    </div>
  );
}
