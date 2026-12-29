import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import Cookies from "js-cookie";
import "../landingpage/LandingPage.css";
import "../landingpage/ApplicationsPage.css";
import "./PrivacyPolicyPage.css";
import PublicAccountActions from "../../components/PublicAccountActions";
import ScreenPilotLogo from "../../components/ScreenPilotLogo";
import { HeroVideo, PublicMobileMenu } from "../landingpage/LandingPage";

const viewerUrl = (process.env.REACT_APP_VIEWER_URL || "https://screen.bigburry.com").replace(/\/+$/, "");

const sections = [
  {
    title: "1. Overview",
    body: [
      "ScreenPilot (operated by Bigburry Hypersystems LLP) provides cloud-based wireless display management across the ScreenPilot web control panel, the ScreenPilot mobile application (Android package com.bigburry.screenpilot and iOS app), and the ScreenPilot display viewer (screen.bigburry.com).",
      "This Privacy Policy explains what information we collect, how we use it, when it is shared, and the choices you have regarding your data.",
    ],
  },
  {
    title: "2. Information We Collect",
    bullets: [
      {
        label: "Account & Authentication Data",
        text: "When you register or sign in, we collect your name, email address, and encrypted password credentials, as well as one-time verification or password-reset codes.",
      },
      {
        label: "Workspace & Display Content",
        text: "We store the sites, screens (mirrors), uploaded images, videos, custom menus, schedules, timeslots, and QR folder configurations you create or upload to manage your displays.",
      },
      {
        label: "Mobile App Permissions (Android & iOS)",
        text: "The ScreenPilot mobile app requests Camera access solely to scan QR codes for pairing displays, and Photo Library / Media access solely when you choose photos or videos to upload to your screens. We do not access your camera or media library in the background.",
      },
      {
        label: "Subscription & Payment Information",
        text: "Paid plans are processed through our hosted checkout at payments.bigburry.com. We receive subscription status, plan tier, and transaction reference metadata, and do not store your full credit card or banking details on ScreenPilot servers.",
      },
      {
        label: "Technical & Usage Logs",
        text: "Our servers automatically record standard request metadata such as IP address, browser or device type, timestamps, and API diagnostics to keep display syncing reliable and secure.",
      },
    ],
  },
  {
    title: "3. How We Use Information",
    bullets: [
      {
        label: "Provide the Service",
        text: "Authenticate your account, pair and sync your displays in real time, and deliver your uploaded media, menus, and schedules to connected viewers.",
      },
      {
        label: "Account Security & Verification",
        text: "Send email verification codes, password reset emails, and protect accounts against unauthorized access.",
      },
      {
        label: "Billing & Plan Management",
        text: "Verify active subscriptions, manage site and mirror limits, and support plan upgrades or cancellations.",
      },
      {
        label: "Reliability & Support",
        text: "Monitor service health, troubleshoot playback or upload issues, and respond to support requests.",
      },
    ],
  },
  {
    title: "4. Cookies & Local Storage",
    body: [
      "The web application uses essential cookies (such as login_key) and browser storage to keep you signed in and remember your session state. The mobile application stores authentication tokens in encrypted device storage (Secure Storage / Keychain / Keystore).",
    ],
  },
  {
    title: "5. Data Sharing & Third Parties",
    body: [
      "We do not sell your personal data. We share information only as needed to operate ScreenPilot:",
    ],
    bullets: [
      {
        label: "Infrastructure & Media Delivery",
        text: "Cloud hosting, database, and media storage providers that process data on our behalf under strict confidentiality and security obligations.",
      },
      {
        label: "Payment Processing",
        text: "BigBurry Payments (payments.bigburry.com) processes subscription payments when you upgrade to a paid plan.",
      },
      {
        label: "Legal Compliance",
        text: "When required by applicable law, legal process, or to protect the rights, property, and safety of ScreenPilot, our users, or the public.",
      },
    ],
  },
  {
    title: "6. Data Retention & Deletion",
    body: [
      "We retain your account and display content for as long as your account is active or as needed to provide the service. You can delete uploaded media, menus, screens, and sites directly from the control panel at any time.",
      "To request full deletion of your account and associated data, contact us through bigburry.com or our support channels, and we will process your request promptly unless retention is required by law.",
    ],
  },
  {
    title: "7. Security",
    body: [
      "All communication between the ScreenPilot web app, mobile app, display viewer, and API servers is encrypted in transit using HTTPS/TLS. We apply access controls and token-based authentication to protect your workspace.",
    ],
  },
  {
    title: "8. Children's Privacy",
    body: [
      "ScreenPilot is a business and display-management platform and is not directed to children under 13 (or the applicable age of digital consent in your jurisdiction). We do not knowingly collect personal information from children.",
    ],
  },
  {
    title: "9. Changes to This Policy",
    body: [
      "We may update this Privacy Policy from time to time. When we do, we will revise the \"Last updated\" date at the top of this page.",
    ],
  },
  {
    title: "10. Contact Us",
    body: [
      "If you have questions about this Privacy Policy or your data, please reach out to Bigburry Hypersystems LLP via https://bigburry.com.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  const controlPanelPath = Cookies.get("login_key") ? "/setup" : "/login";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="ml-landing ml-privacy-shell">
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
              <Link to="/contact">Contact</Link>
              <Link to="/privacy-policy" aria-current="page">Privacy Policy</Link>
            </nav>
            <PublicAccountActions className="sp-applications-account" />
          </div>
        </div>
      </header>

      <main className="ml-privacy-main">
        <div className="ml-privacy-hero">
          <div className="sp-applications-eyebrow">LEGAL &amp; PRIVACY</div>
          <h1 className="text-balance">Privacy Policy</h1>
          <p className="ml-privacy-meta text-pretty">
            Effective date: December 6, 2026 · ScreenPilot by Bigburry Hypersystems LLP
          </p>
        </div>

        <article className="ml-privacy-card">
          {sections.map((section) => (
            <section className="ml-privacy-section" key={section.title}>
              <h2>{section.title}</h2>
              {section.body?.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
              {section.bullets && (
                <ul>
                  {section.bullets.map((item) => (
                    <li key={item.label}>
                      <strong>{item.label}:</strong> {item.text}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>
      </main>

      <footer className="ml-footer">
        <Link className="ml-brand" to="/" aria-label="ScreenPilot home">
          <ScreenPilotLogo className="sp-applications-logo" />
        </Link>
        <span>Wireless display management.</span>
        <div>
          <Link to={controlPanelPath}>Control panel</Link>
          <a href={viewerUrl} target="_blank" rel="noreferrer">
            Viewer
          </a>
          <Link to="/privacy-policy">Privacy Policy</Link>
          <span>© {new Date().getFullYear()} ScreenPilot</span>
          <a
            className="ml-footer-credit"
            href="https://bigburry.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            Made by Bigburry Hypersystems LLP
          </a>
        </div>
      </footer>
    </div>
  );
}
