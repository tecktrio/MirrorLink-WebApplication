import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Cookies from "js-cookie";
import PublicAccountActions from "../../components/PublicAccountActions";
import ScreenPilotLogo from "../../components/ScreenPilotLogo";
import { HeroVideo, PublicMobileMenu } from "../landingpage/LandingPage";
import "../landingpage/LandingPage.css";
import "../landingpage/ApplicationsPage.css";

const CONTACT_EMAIL = "hello@bigburry.com";

export default function Contactpage() {
  const controlPanelPath = Cookies.get("login_key") ? "/setup" : "/login";
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Contact | ScreenPilot by Bigburry";
    return () => { document.title = previousTitle; };
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="sp-applications-page">
      <HeroVideo />
      <header className="sp-applications-header">
        <div className="sp-applications-wrap">
          <PublicMobileMenu includeHome />
          <Link className="sp-applications-home" to="/" aria-label="ScreenPilot home">
            <ScreenPilotLogo className="sp-applications-logo" />
          </Link>
          <div className="ml-public-nav-actions">
            <nav className="ml-public-nav-links" aria-label="Primary">
              <Link to="/applications">Applications</Link>
              <Link to="/about">About</Link>
              <Link to="/contact" aria-current="page">Contact</Link>
              <Link to="/privacy-policy">Privacy Policy</Link>
            </nav>
            <PublicAccountActions className="sp-applications-account" />
          </div>
        </div>
      </header>

      <main className="sp-applications-wrap sp-applications-main">
        <div className="sp-applications-hero">
          <div className="sp-applications-eyebrow">CONTACT</div>
          <h1 className="text-balance">Get in touch with ScreenPilot.</h1>
          <p className="sp-applications-intro text-pretty">
            Questions about multi-site deployments, custom hardware setups, or account support? Write to our team directly.
          </p>
        </div>

        <div className="sp-applications-sections">
          <section className="sp-applications-section" aria-labelledby="contact-channels-heading">
            <div className="sp-applications-section-head">
              <h2 id="contact-channels-heading" className="text-balance">Direct Contact</h2>
              <p className="text-pretty">
                Reach Bigburry Hypersystems LLP by email for sales, onboarding, and technical support.
              </p>
            </div>
            <div className="sp-applications-examples">
              <article className="sp-application-entry">
                <div className="sp-applications-section-meta">
                  <span className="sp-applications-badge">01</span>
                  <span className="sp-applications-tag">EMAIL</span>
                </div>
                <h3 className="text-balance">{CONTACT_EMAIL}</h3>
                <p className="text-pretty">
                  Send us your site count, screen setup, or support request and our team will respond promptly.
                </p>
                <div className="sp-applications-actions" style={{ marginTop: "auto", paddingTop: "12px" }}>
                  <a className="sp-applications-cta" href={`mailto:${CONTACT_EMAIL}`}>
                    Email {CONTACT_EMAIL}
                  </a>
                  <button type="button" className="sp-applications-back" style={{ marginTop: 0 }} onClick={copyEmail}>
                    {copied ? "Email copied" : "Copy email"}
                  </button>
                </div>
                <p role="status" className="text-xs" style={{ marginTop: "6px" }}>
                  {copied ? `${CONTACT_EMAIL} copied to clipboard.` : ""}
                </p>
              </article>

              <article className="sp-application-entry">
                <div className="sp-applications-section-meta">
                  <span className="sp-applications-badge">02</span>
                  <span className="sp-applications-tag">COMPANY</span>
                </div>
                <h3 className="text-balance">Bigburry Hypersystems LLP</h3>
                <p className="text-pretty">
                  Builders of ScreenPilot — cloud wireless display management for TVs, kiosks, QR menus, and queue token screens.
                </p>
                <div className="sp-applications-actions" style={{ marginTop: "auto", paddingTop: "12px" }}>
                  <Link className="sp-applications-back" style={{ marginTop: 0 }} to="/about">
                    About ScreenPilot
                  </Link>
                  <Link className="sp-applications-cta" to={controlPanelPath}>
                    Open control panel
                  </Link>
                </div>
              </article>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
