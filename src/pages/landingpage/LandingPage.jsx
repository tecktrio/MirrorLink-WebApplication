import { LoadingMedia } from '../../components/Skeleton'
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Cookies from "js-cookie";
import "./LandingPage.css";
import { capabilities } from "./capabilities";
import "./PricingPlan.css";
import PublicAccountActions from "../../components/PublicAccountActions";
import ThemeToggle from "../../components/ThemeToggle";
import ScreenPilotLogo from "../../components/ScreenPilotLogo";
import { GET_FREESTREAMER_CATEGORIES } from "../../serverRequests/ServerRequests";

const demoScreenUrl = "https://screen.bigburry.com?mirror_name=demo";
const liveScreenUrl = "https://screen.bigburry.com?mirror_id=6b015e6b4a848008d26ee739";
const viewerUrl = (process.env.REACT_APP_VIEWER_URL || "https://screen.bigburry.com").replace(/\/+$/, "");

const clientStories = [
  {
    id: "finland-pizzeria",
    tag: "PIZZERIA · FINLAND",
    name: "Pizzeria in Finland",
    location: "Finland",
    image: "/client-story-restaurant-1.jpg",
    imageAlt: "Pizzeria in Finland with wall-mounted digital display showing loyalty promos and pizza offers",
    quote:
      "At our pizzeria in Finland, we use ScreenPilot's time slot feature to automatically show time-sensitive contents—like lunch offers, happy-hour slices, and evening loyalty promos—across every display in the shop.",
    author: "Mikko Virtanen",
    role: "Owner, Pizzeria Partner",
    metric: "Time-slot scheduled displays",
  },
  {
    id: "saffron-table-lounge",
    tag: "DINING & LOUNGE",
    name: "Saffron Table Lounge",
    location: "Mumbai",
    image: "/client-story-restaurant-2.jpg",
    imageAlt: "Saffron Table Lounge dining room with widescreen display showing chef tasting promos",
    quote:
      "We schedule evening tasting menus and wine pairings automatically by time of day. Guests notice the screens the moment they walk in.",
    author: "Meera Kapoor",
    role: "Operations Lead, Saffron Table",
    metric: "6 dining & bar screens",
  },
];

// Keep the image slot transparent and stable while each lazy image loads.
function StoryImage({ src, alt }) {
  const [result, setResult] = useState({ src: null, status: "pending" });
  const status = !src ? "error" : result.src === src ? result.status : "pending";
  return (
    <>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={status === "loaded" ? undefined : "ml-story-image-unready"}
        onLoad={() => setResult({ src, status: "loaded" })}
        onError={() => setResult({ src, status: "error" })}
      />
      {status === "pending" && (
        <span className="ml-story-image-status" role="status" aria-label="Loading image">
          <span className="ml-story-image-spinner" aria-hidden="true" />
        </span>
      )}
      {status === "error" && (
        <span className="ml-story-image-status" role="status">Image unavailable</span>
      )}
    </>
  );
}

function Arrow({ diagonal = false }) {
  if (diagonal) {
    return (
      <span aria-hidden="true" className="ml-arrow inline-flex items-center justify-center">
        <svg className="size-4 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 17L17 7M7 7h10v10" />
        </svg>
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="ml-arrow inline-flex items-center justify-center">
      <svg className="size-4 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14M12 5l7 7-7 7" />
      </svg>
    </span>
  );
}

export function HeroVideo() {
  const [loadVideo, setLoadVideo] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    let timer;
    const schedule = () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      if (reducedMotion.matches) {
        setPlaying(false);
        setLoadVideo(false);
      } else {
        // Paint the foreground before requesting the decorative video.
        frame = window.requestAnimationFrame(() => {
          timer = window.setTimeout(() => setLoadVideo(true), 180);
        });
      }
    };
    schedule();
    reducedMotion.addEventListener?.("change", schedule);
    return () => {
      reducedMotion.removeEventListener?.("change", schedule);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="ml-hero-screen" style={{ backgroundImage: "url(/hero.jpg)" }} aria-hidden="true">
      {loadVideo && (
        <video
          className={playing ? "ml-hero-video--playing" : undefined}
          src="/hero.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          onPlaying={() => setPlaying(true)}
          onError={() => setPlaying(false)}
        />
      )}
    </div>
  );
}

function FreeStreamerChannel({ viewer_url: url, name }) {
  const escapeAttribute = (value) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const embed = `<iframe src="${escapeAttribute(url)}" title="${escapeAttribute(name)} live background" allow="autoplay" tabindex="-1" style="width:100%;height:100%;border:0;pointer-events:none"></iframe>`;
  const [copyStatus, setCopyStatus] = useState("");

  async function copyEmbed() {
    try {
      await navigator.clipboard.writeText(embed);
      setCopyStatus("Embed code copied.");
    } catch {
      setCopyStatus("Select the code below to copy it manually.");
    }
  }

  return (
    <article className="ml-freestreamer-channel">
      <h3>{name}</h3>
      <a className="ml-text-link" href={url} target="_blank" rel="noreferrer" aria-label={`Open ${name} viewer`}>
        Open viewer <Arrow diagonal />
      </a>
      <div className="ml-freestreamer-embed">
        <span className="ml-freestreamer-embed-label">Embed code</span>
        <textarea
          aria-label={`${name} embed code`}
          value={embed}
          rows={4}
          readOnly
          onFocus={(event) => event.target.select()}
        />
        <button className="ml-button ml-button-light" type="button" onClick={copyEmbed}>Copy embed code</button>
        <p role="status">{copyStatus}</p>
      </div>
    </article>
  );
}

function FreeStreamer() {
  const [channels, setChannels] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    GET_FREESTREAMER_CATEGORIES(controller.signal).then(setChannels).catch(() => {
      if (!controller.signal.aborted) setLoadFailed(true);
    });
    return () => controller.abort();
  }, []);

  return (
    <section className="ml-freestreamer" id="freestreamer" aria-labelledby="freestreamer-heading">
      <div className="ml-section-head">
        <h2 id="freestreamer-heading">FreeStreamer</h2>
        <p>Use a free live channel as a muted website background. Open a channel in the ScreenPilot Viewer or embed it on your site. No account required.</p>
      </div>
      {channels?.length ? (
        <div className="ml-freestreamer-grid">
          {channels.map((channel) => <FreeStreamerChannel key={channel.slug} {...channel} />)}
        </div>
      ) : (
        <p role="status">
          {loadFailed ? "Channels could not be loaded." : channels ? "No public channels are available yet." : "Loading channels…"}
        </p>
      )}
    </section>
  );
}

function LandingNavLinks({ className = "ml-public-nav-links", includeHome = false }) {
  const { pathname } = useLocation();
  const current = path => pathname === path || (path === "/privacy-policy" && pathname === "/privacy") ? "page" : undefined;
  return (
    <nav className={className} aria-label="Primary">
      {includeHome && <Link to="/" aria-current={current("/")}>Home</Link>}
      <Link to="/applications" aria-current={current("/applications")}>Applications</Link>
      <Link to="/about" aria-current={current("/about")}>About</Link>
      <Link to="/contact" aria-current={current("/contact")}>Contact</Link>
      <Link to="/privacy-policy" aria-current={current("/privacy-policy")}>Privacy Policy</Link>
    </nav>
  );
}

export function PublicMobileMenu({ includeHome = false, showThemeToggle = false }) {
  const dialogRef = useRef(null);
  const buttonRef = useRef(null);
  const [open, setOpen] = useState(false);
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 961px)");
    const closeOnDesktop = () => { if (desktop.matches) dialogRef.current?.close(); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  return (
    <>
      <button className="ml-mobile-menu-trigger" type="button" ref={buttonRef}
        aria-label="Open navigation menu" aria-expanded={open} aria-controls="ml-mobile-navigation"
        onClick={() => { dialogRef.current?.showModal(); setOpen(true); }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <dialog id="ml-mobile-navigation" className="ml-mobile-menu" ref={dialogRef} aria-labelledby="ml-mobile-navigation-title"
        onClose={() => { setOpen(false); buttonRef.current?.focus(); }}
        onClick={(event) => { if (event.target === event.currentTarget || event.target.closest("a, .ml-account-signout")) close(); }}>
        <div className="ml-mobile-menu-inner">
          <div className="ml-mobile-menu-heading">
            <span id="ml-mobile-navigation-title">ScreenPilot</span>
            <button className="ml-mobile-menu-close" type="button" onClick={close} aria-label="Close navigation menu">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <LandingNavLinks className="ml-mobile-menu-links" includeHome={includeHome} />
          {showThemeToggle && <div className="ml-mobile-menu-theme"><ThemeToggle /></div>}
          <PublicAccountActions className="ml-mobile-menu-account" />
        </div>
      </dialog>
    </>
  );
}

export default function LandingPage() {
  const controlPanelPath = Cookies.get("login_key") ? "/setup" : "/login";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(demoScreenUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="ml-landing ml-landing--home">
      <HeroVideo />
      <header className="ml-nav ml-landing-header">
        <PublicMobileMenu />
        <a className="ml-brand" href="#top" aria-label="ScreenPilot by Bigburry home">
          <svg className="ml-landing-logo" viewBox="100 160 610 480" aria-hidden="true">
            <defs>
              <filter id="ml-landing-logo-white" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -.2126 -.7152 -.0722 0 1" />
              </filter>
            </defs>
            <image href="/logo.png" width="768" height="768" filter="url(#ml-landing-logo-white)" />
          </svg>
          <span>ScreenPilot</span>
        </a>
        <div className="ml-public-nav-actions">
          <LandingNavLinks />
          <PublicAccountActions className="ml-nav-cta" />
        </div>
      </header>

      <main id="top">
        <section className="ml-hero">
          <div className="ml-hero-copy">
            <h1 className="text-balance">Screens everywhere.<br /><span className="ml-hero-accent">One control panel.</span></h1>
            <p className="ml-hero-description text-pretty">Manage digital signage across locations, share multilingual menus by QR code, and show live queue numbers from one control panel.</p>
            <div className="ml-hero-actions">
              <Link className="ml-button ml-button-dark" to={controlPanelPath}>Open control panel <Arrow /></Link>
              <a className="ml-button ml-button-light" href={demoScreenUrl} target="_blank" rel="noreferrer">
                <div className="ml-hero-btn-col">
                  <span className="ml-hero-btn-title">Try on your screen</span>
                  <span className="ml-hero-btn-free">₹0 per month</span>
                </div>
                <Arrow diagonal />
              </a>
            </div>
          </div>
        </section>

        <section className="ml-proof" aria-label="ScreenPilot benefits">
          <span>MADE FOR REAL-WORLD SPACES</span><i aria-hidden="true" /> <span>MANAGE CONTENT FROM ONE PLACE</span><i aria-hidden="true" /> <span>PLAY IT WIRELESSLY</span>
        </section>

        {/* Interactive Multi-Screen Landscape Simulation */}
        <section className="ml-simulation-section" id="simulation" aria-label="Live Display Network Simulation">
          <div className="ml-sim-header">
            <h2 className="text-balance">One update. Every screen.</h2>
            <p className="text-pretty">See the same live broadcast on a large TV, a counter display, and a phone.</p>
          </div>

          {/* Device Mockups Stage (All in Landscape) */}
          <div className="ml-sim-stage">
            {/* 1. Large TV Mockup (Landscape 16:9, e.g. 75" Display) */}
            <div className="ml-mockup ml-mockup-large-tv">
              <div className="ml-mock-bezel">
                <div className="ml-mock-screen">
                  <LoadingMedia as="iframe"
                    src={liveScreenUrl}
                    title="Large TV Live Display"
                    className="w-full h-full border-0 pointer-events-none"
                    allow="autoplay; fullscreen; encrypted-media"
                    loading="eager"
                  />
                </div>
              </div>
              {/* Premium TV Stand for Large TV */}
              <div className="ml-tv-mount">
                <div className="ml-tv-neck" />
                <div className="ml-tv-base" />
              </div>
              <div className="ml-mock-caption">
                <strong>Large TV</strong>
                <span>Video Wall</span>
              </div>
            </div>

            {/* 2. Small TV / Secondary Display (Landscape 16:9, e.g. 32" Display) */}
            <div className="ml-mockup ml-mockup-small-tv">
              <div className="ml-mock-bezel">
                <div className="ml-mock-screen">
                  <LoadingMedia as="iframe"
                    src={liveScreenUrl}
                    title="Small TV Live Display"
                    className="w-full h-full border-0 pointer-events-none"
                    allow="autoplay; fullscreen; encrypted-media"
                    loading="lazy"
                  />
                </div>
              </div>
              {/* Premium TV Stand for Small TV */}
              <div className="ml-tv-mount ml-tv-mount-sm">
                <div className="ml-tv-neck ml-tv-neck-sm" />
                <div className="ml-tv-base ml-tv-base-sm" />
              </div>
              <div className="ml-mock-caption">
                <strong>Small TV</strong>
                <span>Counter / Booth</span>
              </div>
            </div>

            {/* 3. Mobile Device in Landscape with Desktop/Desk Cradle Stand */}
            <div className="ml-mockup ml-mockup-mobile">
              <div className="ml-mock-bezel ml-mock-mobile-bezel">
                <div className="ml-mobile-camera-notch" />
                <div className="ml-mock-screen">
                  <LoadingMedia as="iframe"
                    src={liveScreenUrl}
                    title="Mobile Live Display"
                    className="w-full h-full border-0 pointer-events-none"
                    allow="autoplay; fullscreen; encrypted-media"
                    loading="lazy"
                  />
                </div>
              </div>
              {/* Desktop Cradle / Kickstand for Mobile in Landscape */}
              <div className="ml-mobile-stand">
                <div className="ml-mobile-cradle-neck" />
                <div className="ml-mobile-cradle-base" />
              </div>
              <div className="ml-mock-caption">
                <strong>Mobile</strong>
                <span>Handheld</span>
              </div>
            </div>
          </div>

          {/* Actions: Copy Link & Try It Now */}
          <div className="ml-sim-actions-container">
            <button
              type="button"
              onClick={handleCopy}
              className="ml-demo-copy-btn"
              aria-label="Copy screen link"
            >
              <span>{copied ? "Link copied" : "Copy Link"}</span>
              <span className="ml-copy-icon">{copied ? "✓" : "⎘"}</span>
            </button>
            <a
              href={demoScreenUrl}
              target="_blank"
              rel="noreferrer"
              className="ml-demo-launch-btn"
            >
              <div className="ml-launch-text-col">
                <span className="ml-launch-title">Try it now</span>
                <span className="ml-launch-free">₹0 per month</span>
              </div>
              <Arrow diagonal />
            </a>
          </div>
        </section>

        <section className="ml-applications" id="applications" aria-labelledby="capabilities-heading">
          <div className="ml-section-head">
            <h2 id="capabilities-heading">Capabilities</h2>
            <p className="text-pretty">Broadcast media across locations, share multilingual QR folders, and display live queue numbers.</p>
          </div>
          <div className="ml-app-grid">
            {capabilities.map((item) => (
              <article className="ml-app-card" key={item.number}>
                <div className="ml-card-top">
                  <span className="ml-card-number">{item.number}</span>
                  <span className="ml-card-icon">{item.icon}</span>
                </div>
                <div className="ml-card-tag">{item.tag}</div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <Link
                  className="ml-capability-link"
                  to={`/applications#${item.id}`}
                  aria-label={`Applications for ${item.title}`}
                >
                  Applications <Arrow />
                </Link>
              </article>
            ))}
          </div>
          <FreeStreamer />
        </section>

        <section className="ml-stories" id="client-stories" aria-label="Client stories">
          <div className="ml-section-head ml-stories-head">
            <div>
              <h2>Trusted in real restaurants.</h2>
              <p className="ml-stories-sub">See how restaurants use ScreenPilot to update menus and specials.</p>
            </div>
          </div>
          <div className="ml-stories-grid">
            {clientStories.map((story) => (
              <article className="ml-story-card" key={story.id}>
                <div className="ml-story-media">
                  <StoryImage src={story.image} alt={story.imageAlt} />
                  <span className="ml-story-tag">{story.tag}</span>
                </div>
                <div className="ml-story-body">
                  <div className="ml-story-meta">
                    <h3>{story.name}</h3>
                    <span className="ml-story-metric">{story.metric}</span>
                  </div>
                  <blockquote className="ml-story-quote">“{story.quote}”</blockquote>
                  <div className="ml-story-author">
                    <strong>{story.author}</strong>
                    <span>{story.role} · {story.location}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="ml-plan" id="pricing">
          <div className="ml-plan-intro">
            <h2>Plans for every screen setup.</h2>
            <p>Start at ₹0 per month for one site and one screen. Standard supports two screens. Business supports unlimited sites and screens.</p>
          </div>
          <div className="ml-plan-label">
            <Link className="ml-button ml-button-dark" to="/pricing">
              <span>View subscription plans</span>
              <Arrow />
            </Link>
          </div>
        </section>

        <section className="ml-how" id="how-it-works">
          <div className="ml-how-left">
            <h2>From control<br />to screen.</h2>
            <p>Organize your displays, choose what to show, and let ScreenPilot take care of the connection.</p>
            <Link className="ml-button ml-button-light" to={controlPanelPath}>Get started <Arrow /></Link>
          </div>
          <div className="ml-steps">
            <div className="ml-step">
              <span className="ml-step-number">01</span>
              <div className="ml-step-content">
                <h3>Set up your screens</h3>
                <p>Copy the screen link and open it in a browser on your display.</p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="ml-step-copy-link-btn"
                  aria-label="Copy screen link"
                >
                  <span className="ml-copy-icon">{copied ? "✓" : "⎘"}</span>
                  <span>{copied ? "Link copied" : "Copy screen link"}</span>
                </button>
              </div>
              <span className="ml-step-icon" aria-hidden="true">
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <rect x="7" y="7" width="10" height="10" fill="currentColor" fillOpacity="0.25" />
                </svg>
              </span>
            </div>
            <div className="ml-step">
              <span className="ml-step-number">02</span>
              <div className="ml-step-content">
                <h3>Choose what to show</h3>
                <p>Schedule menus, videos, and announcements on your displays, or use a dedicated token screen for queue numbers.</p>
              </div>
              <span className="ml-step-icon" aria-hidden="true">
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <line x1="7" y1="8" x2="17" y2="8" />
                  <line x1="7" y1="12" x2="17" y2="12" />
                  <line x1="7" y1="16" x2="17" y2="16" />
                </svg>
              </span>
            </div>
            <div className="ml-step">
              <span className="ml-step-number">03</span>
              <div className="ml-step-content">
                <h3>Keep everything current</h3>
                <p>Publish changes from the control panel to your screens.</p>
              </div>
              <span className="ml-step-icon" aria-hidden="true">
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </span>
            </div>
          </div>
        </section>

        <section className="ml-final-cta">
          <div className="ml-final-cta-copy">
            <h2>Let's get your screens<br />connected.</h2>
            <p className="text-pretty">Open the control panel to manage your displays, or try a live screen right now.</p>
          </div>
          <div className="ml-final-actions"><Link className="ml-button ml-button-dark" to={controlPanelPath}>Go to control panel <Arrow /></Link><a className="ml-text-link" href={demoScreenUrl} target="_blank" rel="noreferrer">Try on your screen <Arrow diagonal /></a></div>
        </section>
      </main>

      <footer className="ml-footer"><a className="ml-brand" href="#top" aria-label="ScreenPilot home"><ScreenPilotLogo className="h-9 sm:h-10 w-auto" /></a><span>Wireless display management.</span><div><Link to={controlPanelPath}>Control panel</Link><a href={viewerUrl} target="_blank" rel="noreferrer">Viewer</a><a href="#freestreamer">FreeStreamer</a><Link to="/privacy-policy">Privacy Policy</Link><span>© {new Date().getFullYear()} ScreenPilot</span><a className="ml-footer-credit" href="https://bigburry.com" target="_blank" rel="noopener noreferrer">Made by Bigburry Hypersystems LLP</a></div></footer>
    </div>
  );
}
