import { useEffect, useRef, useState } from "react";
import { GET_GOOGLE_LOGIN_CONFIG } from "../../serverRequests/ServerRequests";

let googleScript;
let credentialHandler;

function loadGoogleIdentity() {
  if (!googleScript) {
    googleScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => window.google?.accounts?.id
        ? resolve(window.google.accounts.id)
        : reject(new Error("Google Identity Services did not load."));
      script.onerror = () => reject(new Error("Google Identity Services did not load."));
      document.head.appendChild(script);
    });
  }
  return googleScript;
}

let initializedClient;

export default function GoogleSignIn({ onCredential, disabled }) {
  const button = useRef(null);
  const callback = useRef(onCredential);
  const [state, setState] = useState("hidden");

  useEffect(() => { callback.current = onCredential; }, [onCredential]);

  useEffect(() => {
    let active = true;
    const handler = ({ credential }) => {
      if (active && credential) callback.current(credential);
    };

    async function renderGoogleButton() {
      const config = await GET_GOOGLE_LOGIN_CONFIG().catch(() => null);
      if (!active) return;
      if (!config?.client_id) {
        setState("unavailable");
        return;
      }

      try {
        const google = await loadGoogleIdentity();
        if (!active) return;
        credentialHandler = handler;
        if (initializedClient !== config.client_id) {
          google.initialize({
            client_id: config.client_id,
            callback: response => credentialHandler?.(response),
          });
          initializedClient = config.client_id;
        }
        setState("ready");
        google.renderButton(button.current, { theme: "outline", size: "large", text: "continue_with" });
      } catch {
        if (active) setState("unavailable");
      }
    }

    renderGoogleButton();
    return () => {
      active = false;
      if (credentialHandler === handler) credentialHandler = undefined;
    };
  }, []);

  return (
    <fieldset className="ml-google-sign-in" disabled={disabled} hidden={state === "hidden"}>
      {state === "ready" && <p>or</p>}
      <div ref={button} inert={disabled ? "" : undefined} />
      {state === "unavailable" && <p role="status">Google sign-in is temporarily unavailable.</p>}
    </fieldset>
  );
}
