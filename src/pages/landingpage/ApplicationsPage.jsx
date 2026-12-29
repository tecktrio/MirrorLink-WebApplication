import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Cookies from "js-cookie";
import PublicAccountActions from "../../components/PublicAccountActions";
import ScreenPilotLogo from "../../components/ScreenPilotLogo";
import { capabilities } from "./capabilities";
import { HeroVideo, PublicMobileMenu } from "./LandingPage";
import "./LandingPage.css";
import "./ApplicationsPage.css";

export default function ApplicationsPage() {
  const { hash } = useLocation();
  const controlPanelPath = Cookies.get("login_key") ? "/setup" : "/login";

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Applications of Capabilities | ScreenPilot by Bigburry";
    return () => { document.title = previousTitle; };
  }, []);

  useEffect(() => {
    const id = hash.slice(1);
    const target = capabilities.some((item) => item.id === id)
      ? document.getElementById(id)
      : document.getElementById("screenpilot-applications-heading");
    if (!target) return;
    target.focus({ preventScroll: true });
    if (target.id === id) target.scrollIntoView({ block: "start", behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [hash]);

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
              <Link to="/applications" aria-current="page">Applications</Link>
              <Link to="/about">About</Link>
              <Link to="/contact">Contact</Link>
              <Link to="/privacy-policy">Privacy Policy</Link>
            </nav>
            <PublicAccountActions className="sp-applications-account" />
          </div>
        </div>
      </header>
      <main className="sp-applications-wrap sp-applications-main">
        <div className="sp-applications-hero">
          <div className="sp-applications-eyebrow">CAPABILITIES</div>
          <h1 id="screenpilot-applications-heading" tabIndex={-1} className="text-balance">
            Applications of Capabilities
          </h1>
          <p className="sp-applications-intro text-pretty">
            See how teams use ScreenPilot to manage displays, share content by QR code, and show queue numbers.
          </p>
          <nav className="sp-applications-nav" aria-label="Jump to a capability">
            {capabilities.map((item) => (
              <Link to={`#${item.id}`} key={item.id} aria-current={hash === `#${item.id}` ? "location" : undefined}>
                <span className="sp-applications-nav-num">{item.number}</span>
                <span>{item.title}</span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="sp-applications-sections">
          {capabilities.map((item) => (
            <section className="sp-applications-section" id={item.id} tabIndex={-1} aria-labelledby={`${item.id}-title`} key={item.id}>
              <div className="sp-applications-section-head">
                <div className="sp-applications-section-meta">
                  <span className="sp-applications-badge">{item.number}</span>
                  <span className="sp-applications-tag">{item.tag}</span>
                </div>
                <h2 id={`${item.id}-title`} className="text-balance">{item.title}</h2>
                <p className="text-pretty">{item.text}</p>
              </div>
              <div className="sp-applications-examples" aria-label={`Applications for ${item.title}`}>
                {item.examples.map(({ title, description, example }) => (
                  <article className="sp-application-entry" key={title}>
                    <h3 className="text-balance">{title}</h3>
                    <p className="text-pretty">{description}</p>
                    <div className="sp-application-example">
                      <strong>Example</strong>
                      <p className="text-pretty">{example}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="sp-applications-actions">
          <Link className="sp-applications-back" to="/">Back to home</Link>
          <Link className="sp-applications-cta" to={controlPanelPath}>Open control panel</Link>
        </div>
      </main>
    </div>
  );
}
