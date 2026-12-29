import Skeleton from '../../components/Skeleton'
import { fetchWithLoading } from '../../serverRequests/requestLoading';
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { SERVER_URL, GET_PLAN_DETAILS, GET_SUBSCRIPTION_DETAILS, CONVERT_CURRENCY } from "../../serverRequests/ServerRequests";
import "./PricingPage.css";
import PublicAccountActions from "../../components/PublicAccountActions";
import ThemeToggle from "../../components/ThemeToggle";
import { HeroVideo, PublicMobileMenu } from "../landingpage/LandingPage";

const commonBenefits = ["Unlimited content", "Menus, streaming, queue displays and ad management", "All core features included"];
const BUSINESS_ID = "mirrorlink-business-monthly";
const paidTiers = [
  { plan_id: "mirrorlink-starter-monthly", name: "ScreenPilot Starter", amount: 1, benefits: ["1 site", "1 screen", ...commonBenefits] },
  { plan_id: "mirrorlink-standard-monthly", name: "ScreenPilot Standard", amount: 499, benefits: ["1 site", "2 screens", ...commonBenefits] },
  { plan_id: BUSINESS_ID, name: "ScreenPilot Business", amount: 12000, benefits: ["Unlimited sites", "Unlimited screens", ...commonBenefits] },
];

export default function PricingPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const confirmationDialog = useRef(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const [plans, setPlans] = useState([]);
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [planActive, setPlanActive] = useState(false);
  const [conversion, setConversion] = useState(null);
  const [countries, setCountries] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [plansLoading, setPlansLoading] = useState(true);
  const [accountLoading, setAccountLoading] = useState(Boolean(Cookies.get("login_key")));
  const [isConverting, setIsConverting] = useState(false);

  const popupRef = useRef(null);
  const pollTimerRef = useRef(null);
  const dropdownRef = useRef(null);

  // Initial load: Fetch plan, country conversions and current user subscription
  useEffect(() => {
    GET_PLAN_DETAILS()
      .then((res) => {
        if (res) {
          if (Array.isArray(res.plans)) setPlans(res.plans);
          if (res.conversion) {
            setConversion(res.conversion);
            setSearchQuery(res.conversion.country || "");
          }
          if (Array.isArray(res.countries)) {
            setCountries(res.countries);
          }
        }
      })
      .catch((err) => {
        console.warn("Could not load dynamic plan details:", err);
      }).finally(() => setPlansLoading(false));

    const loginKey = Cookies.get("login_key");
    if (loginKey) {
      GET_SUBSCRIPTION_DETAILS(loginKey)
        .then((res) => {
          if (res?.subscription) setCurrentSubscription(res.subscription);
          if (res?.plan) setCurrentPlan(res.plan);
          setPlanActive(Boolean(res?.plan_active));
        })
        .catch(() => { }).finally(() => setAccountLoading(false));
    }
  }, []);

  // Close country dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectCountry = async (selectedCountry) => {
    setSearchQuery(selectedCountry.name);
    setIsDropdownOpen(false);
    setIsConverting(true);

    try {
      const res = await CONVERT_CURRENCY(selectedCountry.code, selectedCountry.name);
      if (res && res.conversion) {
        setConversion(res.conversion);
        if (Array.isArray(res.plans)) setPlans(res.plans);
      }
    } catch (err) {
      console.warn("Currency conversion request failed:", err);
    } finally {
      setIsConverting(false);
    }
  };

  const filteredCountries = countries.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.currency.toLowerCase().includes(q)
    );
  });

  const cleanupPopup = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.close();
    }
    popupRef.current = null;
  };

  useEffect(() => () => cleanupPopup(), []);

  useEffect(() => {
    const dialog = confirmationDialog.current;
    if (confirmation && !dialog.open) dialog.showModal();
    if (!confirmation && dialog.open) dialog.close();
  }, [confirmation]);

  const startSubscription = async (selectedPlan, cancelCurrent) => {
    const loginKey = Cookies.get("login_key");
    if (!loginKey) {
      navigate("/login?next=/pricing");
      return;
    }
    setLoading(true);
    setMessage("");

    try {
      const response = await fetchWithLoading(`${SERVER_URL}Billing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service: "create_subscription", login_key: loginKey, plan_id: selectedPlan.plan_id, cancel_current: cancelCurrent }),
      });
      const result = await response.json();
      if (response.status === 409 && result.cancel_current) {
        setConfirmation({ plan: selectedPlan, current: result.cancel_current, name: result.current_plan_name });
        setLoading(false);
        return;
      }
      if (!response.ok) throw new Error(result.status_text || "Could not start autopay checkout.");
      if (!result.checkout_url) {
        cleanupPopup();
        setLoading(false);
        if (result.subscription) setCurrentSubscription(result.subscription);
        if (result.plan) setCurrentPlan(result.plan);
        if (result.plan_active === true) setPlanActive(true);
        setMessageType(result.plan_active ? "success" : "info");
        setMessage(result.status_text || "Your subscription is already set up.");
        return;
      }
      if (cancelCurrent) setPlanActive(false);
      const checkout = new URL(result.checkout_url);
      if (checkout.protocol !== "https:" || !["rzp.io", "razorpay.com", "checkout.razorpay.com"].includes(checkout.host)) {
        throw new Error("Unexpected autopay checkout provider.");
      }
      const popup = window.open("about:blank", "ScreenPilotAutopay", "width=520,height=760");
      if (!popup || popup.closed) {
        window.location.assign(checkout.href);
        return;
      }
      popup.opener = null;
      popupRef.current = popup;
      popup.location.replace(checkout.href);
      setMessageType("info");
      setMessage("Authorize monthly autopay in Razorpay to activate your plan.");

      let checking = false;
      pollTimerRef.current = setInterval(async () => {
        if (checking) return;
        checking = true;
        const closed = popup.closed;
        try {
          const details = await GET_SUBSCRIPTION_DETAILS(loginKey);
          if (popupRef.current !== popup) return;
          if (details.subscription?.plan_id === selectedPlan.plan_id && details.plan_active) {
            setCurrentSubscription(details.subscription);
            if (details.plan) setCurrentPlan(details.plan);
            setPlanActive(true);
            setMessageType("success");
            setMessage(`${selectedPlan.name} is active.`);
            cleanupPopup();
            setLoading(false);
            return;
          }
          if (closed) setMessage("Check Subscription for your autopay status.");
        } catch (error) {
          if (closed) setMessage("Open Subscription to check whether autopay was authorized.");
        } finally {
          checking = false;
          if (closed && popupRef.current === popup) {
            cleanupPopup();
            setLoading(false);
          }
        }
      }, 5000);
    } catch (error) {
      cleanupPopup();
      if (cancelCurrent) {
        GET_SUBSCRIPTION_DETAILS(loginKey).then(details => {
          setCurrentSubscription(details.subscription);
          if (details.plan) setCurrentPlan(details.plan);
          setPlanActive(Boolean(details.plan_active));
        }).catch(() => {});
      }
      setMessage(error.message || "Could not open autopay checkout.");
      setMessageType("error");
      setLoading(false);
    }
  };

  const activePlanId = planActive ? (currentSubscription?.plan_id || currentPlan?.plan_id) : null;
  const displayedPlans = plans.length ? plans : paidTiers;

  return (
    <div className="ml-landing ml-pricing-page">
      <HeroVideo />
      <dialog ref={confirmationDialog} className="ml-plan-switch-dialog" aria-labelledby="ml-plan-switch-title"
        onClose={() => setConfirmation(null)}>
        {confirmation && (
          <>
            <h2 id="ml-plan-switch-title">Switch subscription</h2>
            <p>Unsubscribe from {confirmation.name || "your current plan"} to continue with {confirmation.plan.name}. Your current plan ends immediately, and the new plan starts after setup is complete.</p>
            <div>
              <button type="button" className="ml-button ml-button-light" autoFocus onClick={() => setConfirmation(null)}>Keep current plan</button>
              <button type="button" className="ml-button ml-button-dark" onClick={() => {
                const { plan, current } = confirmation;
                setConfirmation(null);
                startSubscription(plan, current);
              }}>Unsubscribe and continue</button>
            </div>
          </>
        )}
      </dialog>
      <header className="ml-price-nav">
        <PublicMobileMenu includeHome showThemeToggle />
        <Link className="ml-price-brand" to="/">
          <img src="/logo.png" alt="ScreenPilot" className="h-10 sm:h-12 w-auto max-w-[220px] sm:max-w-[260px] object-contain" />
        </Link>
        <div className="ml-pricing-nav-right">
          <Link to="/">Back to home <b>↗</b></Link>
          <ThemeToggle />
          <PublicAccountActions />
        </div>
      </header>

      <main className="ml-pricing-main">
        <div className="ml-pricing-top-row">
          <div className="ml-price-heading">
            <span>SIMPLE, TRANSPARENT PRICING</span>
            <h1>Plans built for every stage.</h1>
            <p>Choose a plan based on how many sites and screens you manage.</p>
          </div>

          <div className="ml-pricing-region">
            <div className="ml-country-selector" ref={dropdownRef}>
              <div className="ml-country-header">
                <span>PRICING REGION</span>
                {conversion?.country && (
                  <span className="ml-country-detected-badge">
                    {conversion.country} ({conversion.currency})
                  </span>
                )}
              </div>
              <div className="ml-country-search-wrap">
                <input
                  type="text"
                  disabled={plansLoading} className="ml-country-search-input"
                  placeholder="Type to search country..."
                  value={searchQuery}
                  onFocus={() => setIsDropdownOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="ml-country-search-clear"
                    onClick={() => {
                      setSearchQuery("");
                      setIsDropdownOpen(true);
                    }}
                    title="Clear"
                  >
                    ✕
                  </button>
                )}
              </div>

              {isDropdownOpen && (
                <div className="ml-country-dropdown">
                  {filteredCountries.length > 0 ? (
                    filteredCountries.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        className={`ml-country-option ${conversion?.country_code === c.code ? "is-selected" : ""}`}
                        onClick={() => handleSelectCountry(c)}
                      >
                        <span className="ml-country-option-name">{c.name}</span>
                        <span className="ml-country-option-meta">
                          {c.currency} ({c.symbol.trim()})
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="ml-country-empty">No matching countries found</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {message && (
          <div className={`ml-billing-message ml-message-${messageType}`} role="status">
            {message}
          </div>
        )}

        <div className="ml-plans-grid">
          {displayedPlans.map((tier) => {
            const listedPlan = {
              ...paidTiers.find((t) => t.plan_id === tier.plan_id),
              ...tier,
            };
            const requiresCheckout = tier.requires_checkout ?? (Number(listedPlan.amount || 0) > 0);
            const price = tier?.conversion;
            const amount = Number(price?.converted_amount ?? listedPlan.amount).toLocaleString(undefined, { maximumFractionDigits: 2 });
            const active = activePlanId === listedPlan.plan_id;
            const featured = listedPlan.plan_id === BUSINESS_ID;

            return (
              <section key={listedPlan.plan_id} className={`ml-price-card ${featured ? "is-featured" : ""} ${active ? "is-active-plan" : ""}`} aria-labelledby={listedPlan.plan_id}>
                <div className="ml-price-card-head">
                  <h2 id={listedPlan.plan_id}>{listedPlan.name}</h2>
                </div>
                <div className="ml-price-amount">
                  {plansLoading || isConverting ? <Skeleton width={92} /> : <><span>{price?.symbol || "₹"}</span>{amount}</>}<small> / month</small>
                </div>
                {price && price.currency !== "INR" && (
                  <div className="ml-conversion-footnote">
                    Base charge ₹{Number(listedPlan.amount).toLocaleString("en-IN")} / month
                  </div>
                )}
                <p className="ml-price-tax">{requiresCheckout ? "Monthly autopay through Razorpay." : "No payment required."}</p>
                <div className="ml-price-rule" />
                <div className="ml-includes-title">PLAN INCLUDES</div>
                <ul>
                  {(listedPlan.benefits || []).map((benefit) => (
                    <li key={benefit}><span>✓</span>{benefit}</li>
                  ))}
                </ul>
                {Cookies.get("login_key") ? (
                  <button className={`ml-subscribe-button ${active ? "is-current" : ""}`} type="button"
                    disabled={plansLoading || accountLoading || isConverting || loading || active} onClick={() => startSubscription(listedPlan)}>
                    {accountLoading ? <Skeleton width={120} /> : active ? "✓ Active Plan" : !requiresCheckout ? "Activate free plan" : "Set up monthly autopay"}
                  </button>
                ) : (
                  <Link className="ml-subscribe-button" to="/login?next=/pricing">
                    Sign in to subscribe <span>→</span>
                  </Link>
                )}
                {requiresCheckout && <p className="ml-price-terms">Authorize monthly charges in Razorpay. You can stop renewal from Subscription.</p>}
              </section>
            );
          })}
        </div>

        <div className="ml-pricing-bottom-actions">
          <Link className="ml-skip-subscription" to="/setup">
            Skip subscription for now <span>Explore the control panel and build your setup first</span>
          </Link>
        </div>

        <div className="ml-price-foot">
          <span>Secure checkout</span>
          <i />
          <span>Monthly recurring billing</span>
          <i />
          <Link to="/login">Already subscribed? Open control panel <b>↗</b></Link>
        </div>
      </main>

      <footer className="ml-pricing-footer">
        <Link className="ml-price-brand" to="/">
          <img src="/logo.png" alt="ScreenPilot" className="h-8 sm:h-9 w-auto max-w-[180px] object-contain" />
        </Link>
        <small>Wireless display management.</small>
        <a className="ml-footer-credit" href="https://bigburry.com" target="_blank" rel="noopener noreferrer">
          Made by Bigburry Hypersystems LLP
        </a>
      </footer>
    </div>
  );
}
