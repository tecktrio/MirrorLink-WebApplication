import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { CookieContext } from "../../Contexts/CookieContext";
import { CHECK_PLAN, GET_AVAILABLE_SITES } from "../../serverRequests/ServerRequests";
import AddSiteModal from "../../components/AddSiteModal/AddSiteModal";
import SitePicker from "./SitePicker";
import { preferredSite, readPreferredSite, rememberPreferredSite } from "./sitePreference";
import PublicAccountActions from "../../components/PublicAccountActions";
import ThemeToggle from "../../components/ThemeToggle";
import { ThemeContext } from "../../Contexts/ThemeContext";
import "./Dashboard.css";
import ConsoleIcon from "../../components/ConsoleIcon";
import { SkeletonRows } from "../../components/Skeleton";

const sections = [
  ["/setup", "Home", "Site overview"],
  ["/broadcasters", "Screen", "Broadcasters"],
  ["/tokens", "Tokens"],
  ["/qr-codes", "QR", "QR Codes"],
  ["/manage_contents", "Contents"],
  ["/subscription", "Plan", "Subscription"],
];

const parentSections = {
  "/manage_sites": "/setup",
  "/addsite": "/setup",
  "/manage_mirrors": "/broadcasters",
  "/addmirror": "/broadcasters",
  "/selectmirror": "/broadcasters",
  "/contentlist": "/broadcasters",
  "/addcontent": "/manage_contents",
  "/selectcontent": "/manage_contents",
  "/updatecontent": "/manage_contents",
  "/manage_menus": "/manage_contents",
  "/custom-menu": "/manage_contents",
};

export default function Dashboard() {
  const { getCookie, removeCookie, setCookie } = useContext(CookieContext);
  const { theme } = useContext(ThemeContext);
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sitePickerStep, setSitePickerStep] = useState(null);
  const sidebar = useRef(null);
  const [pageActions, setPageActions] = useState(null);
  const [pageTabs, setPageTabs] = useState(null);
  const [mobileLayout, setMobileLayout] = useState(() => window.matchMedia("(max-width: 900px)").matches);

  const closeMenu = () => {
    if (sidebar.current?.open) sidebar.current.close();
  };

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 900px)");
    const handleResize = event => {
      setMobileLayout(event.matches);
      if (!event.matches) closeMenu();
    };
    mobile.addEventListener("change", handleResize);
    return () => mobile.removeEventListener("change", handleResize);
  }, []);

  const basePath = `/${pathname.split("/")[1]}`.toLowerCase();
  const publicPage = ["/", "/pricing", "/privacy-policy", "/privacy", "/contact", "/about"].includes(basePath);
  const siteId = getCookie("site_id") || "";
  const accountName = getCookie("username");
  const billingPage = basePath === "/subscription";
  const loginKey = publicPage ? undefined : getCookie("login_key");
  const [accountPlan, setAccountPlan] = useState(null);
  const [selectedSite, setSelectedSite] = useState(null);
  const [siteLoadError, setSiteLoadError] = useState(false);
  const [siteLoadAttempt, setSiteLoadAttempt] = useState(0);
  const siteReady = selectedSite?.loginKey === loginKey && selectedSite?.id === siteId;
  const selectedSiteName = siteReady ? selectedSite.name : "";

  // Match Safari's browser edge tint to the currently rendered console canvas.
  // Public routes retain the existing public theme color.
  useEffect(() => {
    if (publicPage) return;
    const meta = document.querySelector('meta[name="theme-color"]');
    const consoleShell = document.querySelector('.ml-console-with-sidebar');
    if (!meta || !consoleShell) return;
    meta.setAttribute('content', getComputedStyle(consoleShell).backgroundColor);
    return () => {
      meta.setAttribute('content', theme === 'dark' ? '#0d1b2a' : '#ffffff');
    };
  }, [publicPage, theme]);

  useEffect(() => {
    closeMenu();
  }, [pathname, search]);

  useEffect(() => {
    if (loginKey && siteReady && !siteId && basePath === "/setup") {
      setSitePickerStep("select");
    }
  }, [basePath, loginKey, siteId, siteReady]);

  useEffect(() => {
    if (!loginKey || siteReady) return;
    let current = true;
    setSiteLoadError(false);
    GET_AVAILABLE_SITES(loginKey).then(({ data }) => {
      if (!current) return;
      if (!Array.isArray(data)) throw new Error("Invalid site list");

      const site = preferredSite(data, siteId, readPreferredSite(accountName));
      const id = site ? String(site._id) : "";
      if (id !== siteId) {
        removeCookie("mirror_id");
        if (id) setCookie("site_id", id);
        else removeCookie("site_id");
      }
      setSelectedSite({ loginKey, id, name: site?.site_name || "" });
    }).catch(() => {
      if (current) setSiteLoadError(true);
    });
    return () => { current = false; };
  }, [accountName, loginKey, removeCookie, setCookie, siteId, siteReady, siteLoadAttempt]);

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
  if (loginKey && siteReady && !siteId && basePath !== "/setup") return <Navigate to="/setup" replace />;

  const nestedSection = ["/qr-codes", "/tokens"].includes(basePath) &&
    pathname.replace(/\/$/, "").toLowerCase() !== basePath;
  const timelineUpload = basePath === "/addcontent" && new URLSearchParams(search).get("screen");
  const rootPath = timelineUpload ? "/broadcasters" : parentSections[basePath] || basePath;
  const nestedPage = rootPath !== basePath || nestedSection;

  const renderLinks = links => links.map(([to, icon, label]) => (
    <Link key={to} to={to} onClick={event => {
      closeMenu();
      if (to === "/setup" && loginKey && siteReady && !siteId) {
        event.preventDefault();
        setSitePickerStep("select");
      }
    }}
      aria-current={to === rootPath ? (nestedPage ? "location" : "page") : undefined}>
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
      <button type="button" className="ml-console-switch-site" aria-haspopup="dialog" disabled={!loginKey || !siteReady} onClick={() => {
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
        <span className="ml-console-switch-icon"><ConsoleIcon name="Switch" /></span>
      </button>
      <nav className="ml-console-nav" aria-label="Control panel">
        {renderLinks(sections)}
      </nav>
      <div className="ml-console-sidebar-footer">
        <ThemeToggle />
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
            }
            setCookie("site_id", id);
            rememberPreferredSite(accountName, id);
            setSelectedSite({ loginKey, id, name: site.site_name });
            setSitePickerStep(null);
            navigate("/setup");
          }} />
      )}
      {sitePickerStep === "add" && (
        <AddSiteModal isOpen
          onSiteAdded={() => {
            setSitePickerStep(null);
            setSelectedSite(null);
          }}
          onClose={() => setSitePickerStep(step => step === "add" ? "select" : step)} />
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
            <div className="ml-console-page-tabs" ref={setPageTabs} />
            <div className="ml-console-page-actions" ref={setPageActions} />
          </div>
          {loginKey && !siteReady ? (
            siteLoadError ? (
              <div role="alert" className="space-y-2 text-sm">
                <p>Could not load your sites.</p>
                <button type="button" className="underline" onClick={() => setSiteLoadAttempt(attempt => attempt + 1)}>Retry</button>
              </div>
            ) : <SkeletonRows label="Loading sites" />
          ) : <Outlet key={siteId} context={{ pageActions, pageTabs: mobileLayout ? null : pageTabs }} />}
        </main>
        <footer className="ml-console-footer"><span>ScreenPilot · Wireless display management</span><Link to="/subscription">Subscription details</Link><Link to="/privacy-policy">Privacy Policy</Link><a className="ml-footer-credit" href="https://bigburry.com" target="_blank" rel="noopener noreferrer">Made by Bigburry Hypersystems LLP</a></footer>
      </div>
    </div>
  );
}
