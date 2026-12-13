import React, { useContext, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { CookieContext } from "../../Contexts/CookieContext";
import { CHECK_PLAN } from "../../serverRequests/ServerRequests";
import PublicAccountActions from "../../components/PublicAccountActions";
import "./Dashboard.css";
import ConsoleIcon from "../../components/ConsoleIcon";

const sections = [
  ["/setup", "Home"], ["/manage_sites", "Sites"], ["/manage_contents", "Contents"],
  ["/qr-codes", "QR", "QR Codes"], ["/subscription", "Plan", "Subscription"],
];

export default function Dashboard() {
  const { getCookie, removeCookie } = useContext(CookieContext);
  const { pathname } = useLocation();
  const [planActive, setPlanActive] = useState(null);

  useEffect(() => {
    const loginKey = getCookie("login_key");
    if (!loginKey) return;
    CHECK_PLAN(loginKey).then((result) => setPlanActive(Boolean(result.plan_active))).catch(() => setPlanActive(null));
  }, [getCookie]);

  if (pathname === "/" || pathname === "/pricing" || pathname === "/privacy-policy" || pathname === "/privacy") return <Outlet />;

  return (
    <div className="ml-console">
      <header className="ml-console-header">
        <div className="ml-console-header-inner">
          <Link to="/setup" className="ml-console-brand">
            <img src="/logo.png" alt="ScreenPilot" className="h-10 sm:h-12 w-auto max-w-[220px] sm:max-w-[260px] object-contain" />
          </Link>
          <nav className="ml-console-nav" aria-label="Control panel">
            {sections.map(([to, name, full]) => <NavLink key={to} to={to} onClick={() => { if (name === "Home") removeCookie("site_id"); }}>
              <ConsoleIcon name={name} /><span>{name}</span>{full && <strong>{full}</strong>}
            </NavLink>)}
          </nav>
          <PublicAccountActions className="ml-console-account" />
        </div>
      </header>
      {planActive === false && (
        <div className="ml-explore-banner"><span>ⓘ <b>Explore mode</b> · <span className="sp-wide">Your setup is saved, but mirrors stay offline until you subscribe.</span><span className="sp-small">Mirrors offline until subscribed.</span></span><Link to="/pricing">View plan <b>→</b></Link></div>
      )}
      <main className="ml-console-main"><Outlet /></main>
      <footer className="ml-console-footer"><span>ScreenPilot · Wireless display management</span><Link to="/subscription">Subscription details</Link><Link to="/privacy-policy">Privacy Policy</Link><a className="ml-footer-credit" href="https://bigburry.com" target="_blank" rel="noopener noreferrer">Made by Bigburry Hypersystems LLP</a></footer>
    </div>
  );
}
