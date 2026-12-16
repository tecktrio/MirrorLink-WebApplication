import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import PublicAccountActions from "../../components/PublicAccountActions";
import ThemeToggle from "../../components/ThemeToggle";
import { capabilities } from "./capabilities";
import "./ApplicationsPage.css";

export default function ApplicationsPage() {
  const { hash } = useLocation();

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
      <header className="sp-applications-header">
        <div className="sp-applications-wrap">
          <Link className="sp-applications-home" to="/" aria-label="ScreenPilot home">ScreenPilot</Link>
          <div className="ml-public-nav-actions">
            <ThemeToggle />
            <PublicAccountActions className="sp-applications-account" />
          </div>
        </div>
      </header>
      <main className="sp-applications-wrap sp-applications-main">
        <h1 id="screenpilot-applications-heading" tabIndex={-1}>Applications of Capabilities</h1>
        <p className="sp-applications-intro">See how teams use ScreenPilot to manage displays, share content by QR code, and show queue numbers.</p>
        <nav className="sp-applications-nav" aria-label="Jump to a capability">
          {capabilities.map((item) => (
            <Link to={`#${item.id}`} key={item.id} aria-current={hash === `#${item.id}` ? "location" : undefined}>
              {item.title}
            </Link>
          ))}
        </nav>
        <div className="sp-applications-sections">
          {capabilities.map((item) => (
            <section className="sp-applications-section" id={item.id} tabIndex={-1} aria-labelledby={`${item.id}-title`} key={item.id}>
              <h2 id={`${item.id}-title`}>{item.title}</h2>
              <p>{item.text}</p>
              <div className="sp-applications-examples" aria-label={`Applications for ${item.title}`}>
                {item.examples.map(({ title, description, example }) => (
                  <article className="sp-application-entry" key={title}>
                    <h3>{title}</h3>
                    <p>{description}</p>
                    <p className="sp-application-example"><strong>Example:</strong> {example}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
        <Link className="sp-applications-back" to="/">Back to home</Link>
      </main>
    </div>
  );
}
