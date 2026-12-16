import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { CookieContext } from "../../Contexts/CookieContext";
import { CHECK_PLAN, GET_AVAILABLE_SITES } from "../../serverRequests/ServerRequests";
import AddSiteModal from "../../components/AddSiteModal/AddSiteModal";
import SitePicker from "./SitePicker";
import PublicAccountActions from "../../components/PublicAccountActions";
import ThemeToggle from "../../components/ThemeToggle";
import "./Dashboard.css";
import ConsoleIcon from "../../components/ConsoleIcon";

const sections = [
  ["/setup", "Home", "Site overview"],
  ["/broadcasters", "Screen", "Broadcasters"], ["/tokens", "Tokens"], ["/qr-codes", "QR", "QR Codes"],
];
const accountSections = [
  ["/manage_contents", "Contents"], ["/subscription", "Plan", "Subscription"],
];

const innerPages = {
  "/manage_sites": ["/setup", "Sites"],
  "/addsite": ["/setup", "Add site"],
  "/manage_mirrors": ["/broadcasters", "Screens"],
  "/addmirror": ["/broadcasters", "Add screen"],
  "/selectmirror": ["/broadcasters", "Select screen"],
  "/contentlist": ["/broadcasters", "Screen timeline"],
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
  const { getCookie, removeCookie, setCookie } = useContext(CookieContext);
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [openSiteName, setOpenSiteName] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sitePickerStep, setSitePickerStep] = useState(null);
  const sidebar = useRef(null);

  const closeMenu = () => {
    if (sidebar.current?.open) sidebar.current.close();
  };

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 900px)");
    const handleResize = event => { if (!event.matches) closeMenu(); };
    mobile.addEventListener("change", handleResize);
    return () => mobile.removeEventListener("change", handleResize);
  }, []);

  const basePath = `/${pathname.split("/")[1]}`.toLowerCase();
  const publicPage = ["/", "/pricing", "/privacy-policy", "/privacy"].includes(basePath);
  const siteId = getCookie("site_id");
  const billingPage = basePath === "/subscription";
  const loginKey = publicPage ? undefined : getCookie("login_key");
  useEffect(() => {
    closeMenu();
    setSitePickerStep(loginKey && !siteId && basePath === "/setup" ? "select" : null);
  }, [basePath, loginKey, pathname, search, siteId]);

  const [accountPlan, setAccountPlan] = useState(null);
  const [selectedSite, setSelectedSite] = useState(null);
  const selectedSiteName = openSiteName || (selectedSite?.id === siteId ? selectedSite?.name : "");

  useEffect(() => {
    if (!loginKey || !siteId) return;
    if (openSiteName) {
      if (selectedSite?.id !== siteId || selectedSite.name !== openSiteName) {
        setSelectedSite({ id: siteId, name: openSiteName });
      }
      return;
    }
    if (selectedSite?.id === siteId) return;

    let current = true;
    GET_AVAILABLE_SITES(loginKey).then(({ data }) => {
      const site = data?.find(entry => String(entry._id) === siteId);
      if (current) setSelectedSite({ id: siteId, name: site?.site_name || "" });
    }).catch(() => {});
    return () => { current = false; };
  }, [loginKey, openSiteName, selectedSite, siteId]);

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
  if (loginKey && !siteId && basePath !== "/setup") return <Navigate to="/setup" replace />;

  const siteDetail = basePath === "/setup" && openSiteName;
  const qrDetail = basePath === "/qr-codes" && pathname.replace(/\/$/, "").toLowerCase() !== basePath;
  const timelineScreen = basePath === "/addcontent" && new URLSearchParams(search).get("screen");
  const [rootPath, pageLabel] = siteDetail
    ? ["/setup", openSiteName]
    : timelineScreen
      ? ["/broadcasters", "Upload content"]
      : innerPages[basePath] || [basePath];
  const rootSection = [...sections, ...accountSections].find(([to]) => to === rootPath);
  const breadcrumbs = rootSection && !siteDetail ? [{
    label: !siteId && rootPath === "/setup" ? "Select a site" : rootSection[2] || rootSection[1],
    to: pageLabel ? rootPath : undefined,
  }] : [];
  if (timelineScreen) {
    breadcrumbs.push({ label: "Screen timeline", to: `/contentlist?screen=${encodeURIComponent(timelineScreen)}` });
  }
  if (basePath === "/custom-menu") breadcrumbs.push({ label: "Menus", to: "/manage_menus" });
  if (pageLabel) breadcrumbs.push({ label: pageLabel });

  const renderLinks = links => links.map(([to, icon, label]) => (
    <Link key={to} to={to} onClick={event => {
      closeMenu();
      if (to === "/setup" && loginKey && !siteId) {
        event.preventDefault();
        setSitePickerStep("select");
      }
    }}
      aria-current={to === rootPath ? (pageLabel || qrDetail ? "location" : "page") : undefined}>
      <ConsoleIcon name={icon} />
      <span>{label || icon}</span>
    </Link>
  ));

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
      <button type="button" className="ml-console-switch-site" aria-haspopup="dialog" disabled={!loginKey} onClick={() => {
        closeMenu();
        setSitePickerStep("select");
      }}>
        <ConsoleIcon name="Sites" />
        {siteId && selectedSiteName ? (
          <span className="ml-console-site-label">
            <strong title={selectedSiteName}>{selectedSiteName}</strong>
            <small>Switch site</small>
          </span>
        ) : <span>{siteId ? "Switch site" : "Select a site"}</span>}
      </button>
      <nav className="ml-console-nav" aria-label="Control panel">
        {renderLinks(sections)}
      </nav>
      <div className="ml-console-sidebar-footer">
        <nav className="ml-console-nav" aria-label="Account and library">
          {renderLinks(accountSections)}
        </nav>
        <ThemeToggle showLabel />
        <PublicAccountActions className="ml-console-account" accountDetails={
          accountPlan?.loginKey === loginKey && accountPlan?.name ? (
            <Link to="/subscription" className="ml-console-account-plan" onClick={closeMenu}>
              {accountPlan.name}
            </Link>
          ) : null
        } />
      </div>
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
      {sitePickerStep === "select" && (
        <SitePicker loginKey={loginKey} selectedId={siteId}
          onClose={() => setSitePickerStep(null)} onAdd={() => setSitePickerStep("add")}
          onSelect={site => {
            const id = String(site._id);
            if (siteId !== id) {
              removeCookie("mirror_id");
              setOpenSiteName("");
            }
            setCookie("site_id", id);
            setSelectedSite({ id, name: site.site_name });
            setSitePickerStep(null);
            navigate("/setup", { state: { selectedSiteId: id } });
          }} />
      )}
      {sitePickerStep === "add" && (
        <AddSiteModal isOpen onClose={() => setSitePickerStep("select")} />
      )}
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
