import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import Cookies from "js-cookie";
import PublicAccountActions from "../../components/PublicAccountActions";
import ScreenPilotLogo from "../../components/ScreenPilotLogo";
import { HeroVideo, PublicMobileMenu } from "../landingpage/LandingPage";
import "../landingpage/LandingPage.css";
import "../landingpage/ApplicationsPage.css";

const PILLARS = [
  {
    number: "01",
    tag: "BROADCASTING",
    title: "Live HLS Display Network",
    description:
      "Upload images and videos once, schedule timeslots per screen, and publish reliable HLS streams to TVs and kiosks anywhere.",
  },
  {
    number: "02",
    tag: "QR FOLDERS",
    title: "Instant Mobile Access",
    description:
      "Group multilingual menus, event programmes, and product guides into QR Content Folders that guests open directly on their phones.",
  },
  {
    number: "03",
    tag: "QUEUE TOKENS",
    title: "Live Token Screens",
    description:
      "Display real-time queue numbers for clinics, restaurants, and service counters without announcing personal names.",
  },
];

export default function Aboutpage() {
  const controlPanelPath = Cookies.get("login_key") ? "/setup" : "/login";

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "About | ScreenPilot by Bigburry";
    return () => { document.title = previousTitle; };
  }, []);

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
              <Link to="/about" aria-current="page">About</Link>
              <Link to="/contact">Contact</Link>
              <Link to="/privacy-policy">Privacy Policy</Link>
            </nav>
            <PublicAccountActions className="sp-applications-account" />
          </div>
        </div>
      </header>

      <main className="sp-applications-wrap sp-applications-main sp-about-main">
        <div className="sp-about-centered">
          <div className="sp-applications-eyebrow">ABOUT SCREENPILOT</div>
          <h1 className="text-balance">One platform for every physical screen.</h1>
          <p className="sp-applications-intro text-pretty">
            ScreenPilot by Bigburry Hypersystems LLP is a cloud digital-signage and wireless display platform built for restaurants, retail stores, clinics, events, and workplaces.
          </p>

          <div className="sp-about-pillars">
            {PILLARS.map((item) => (
              <section className="sp-about-pillar" key={item.number}>
                <div className="sp-about-pillar-meta">
                  <span>{item.number}</span>
                  <span>{item.tag}</span>
                </div>
                <h2 className="text-balance">{item.title}</h2>
                <p className="text-pretty">{item.description}</p>
              </section>
            ))}
          </div>

          <div className="sp-applications-actions sp-about-actions">
            <Link className="sp-applications-back" to="/applications">Explore applications</Link>
            <Link className="sp-applications-back" to="/contact">Contact us</Link>
            <Link className="sp-applications-back" to="/privacy-policy">Privacy Policy</Link>
            <Link className="sp-applications-cta" to={controlPanelPath}>Open control panel</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
