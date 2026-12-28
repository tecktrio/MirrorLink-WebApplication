import React, { useContext, useState } from "react";
import { FormDataContext } from "../../Contexts/FormDataContexts";
import { MAKE_GOOGLE_LOGIN, MAKE_LOGIN } from "../../serverRequests/ServerRequests";
import { useNavigate, Link } from "react-router-dom";
import { DebugLevelLoginContext } from "../../Contexts/DebugLevelContext";
import { CookieContext } from "../../Contexts/CookieContext";
import "../registerpage/RegisterPage.css";
import "./LoginPage.css";
import GoogleSignIn from "./GoogleSignIn";
import ScreenPilotLogo from "../../components/ScreenPilotLogo";
import { HeroVideo } from "../landingpage/LandingPage";

export default function Loginpage() {
  const { DEBUG_LEVEL } = useContext(DebugLevelLoginContext);
  const { setCookie, removeCookie } = useContext(CookieContext);
  const { formdata, setformdata } = useContext(FormDataContext);
  const [username, setusername] = useState(formdata?.email || "");
  const [password, setpassword] = useState("");
  const [message, setmessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const navigate = useNavigate();

  const finishLogin = (key, email) => {
    if (DEBUG_LEVEL === 3) console.log("Login Successful");
    setCookie("login_key", key, 30);
    setCookie("username", email, 30);
    removeCookie("site_id");
    removeCookie("mirror_id");
    navigate("/setup", { replace: true });
  };

  const HandleLogin = async (e) => {
    e.preventDefault();
    if (isSubmitting || !showPasswordForm) return;
    setformdata({ ...formdata, username, password });
    setIsSubmitting(true);
    setmessage("");
    try {
      const { key } = await MAKE_LOGIN(username, password);
      finishLogin(key, username);
    } catch {
      setmessage("Invalid username or password. Please verify credentials.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async credential => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setmessage("");
    try {
      const { login_key, email } = await MAKE_GOOGLE_LOGIN(credential);
      finishLogin(login_key, email);
    } catch (error) {
      setmessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
        <main className="ml-landing ml-auth-page ml-login-page">
          <HeroVideo />
          <section className="ml-auth-layout">
            <div className="ml-auth-intro">
              <Link className="ml-auth-logo-link" to="/" aria-label="ScreenPilot home">
                <ScreenPilotLogo className="ml-auth-logo" />
              </Link>
              <h1>Welcome<br />back to <span>control.</span></h1>
              <p className="ml-hero-description">Sign in to organize your sites, prepare mirror displays, and manage the content you share across your network.</p>
              <div className="ml-hero-note"><span className="ml-note-line" /> One place to manage. Any screen to share.</div>
            </div>
            <form className="ml-auth-card" onSubmit={HandleLogin}>
              <div className="ml-auth-step">SCREENPILOT ACCOUNT <span>SECURE SIGN IN</span></div>
              <h2>Sign in</h2>
              <p className="ml-auth-caption">Sign in with Google or with your email and password.</p>
              {message && <div className="ml-auth-message ml-login-error" role="alert">{message}</div>}
              <GoogleSignIn onCredential={handleGoogleLogin} disabled={isSubmitting} />
              <p className="ml-login-divider">or</p>
              {showPasswordForm ? (
                <>
                  <label className="ml-auth-field"><span>Email address</span><input type="email" autoComplete="username" autoFocus placeholder="you@example.com" value={username} onChange={(event) => setusername(event.target.value)} required /></label>
                  <label className="ml-auth-field"><span>Password</span><input type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setpassword(event.target.value)} required /></label>
                  <div className="ml-login-forgot"><Link to="/reset-password">Forgot password?</Link></div>
                  <button className="ml-button ml-button-dark ml-auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in to ScreenPilot"}<span className="ml-arrow">→</span></button>
                </>
              ) : (
                <button className="ml-login-password-choice" type="button"
                  disabled={isSubmitting} onClick={() => { setmessage(""); setShowPasswordForm(true); }}>
                  Sign in with email and password
                </button>
              )}
              <p className="ml-auth-foot">New to ScreenPilot? <Link to={`/register${window.location.search}`}>Create an account</Link></p>
            </form>
          </section>
          <footer className="ml-footer">
            <Link className="ml-brand" to="/" aria-label="ScreenPilot home"><ScreenPilotLogo className="h-9 w-auto" /></Link>
            <span>Wireless display management</span>
            <a className="ml-footer-credit" href="https://bigburry.com" target="_blank" rel="noopener noreferrer">Made by Bigburry Hypersystems LLP</a>
          </footer>
        </main>
    </>
  );
}
