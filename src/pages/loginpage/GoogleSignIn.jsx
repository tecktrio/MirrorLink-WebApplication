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
      script.onerror = () => {
        script.remove();
        reject(new Error("Google Identity Services did not load."));
      };
      document.head.appendChild(script);
    }).catch(error => {
      googleScript = undefined;
      throw error;
    });
  }
  return googleScript;
}

let initializedClient;

export default function GoogleSignIn({ onCredential, disabled }) {
  const button = useRef(null);
  const callback = useRef(onCredential);
  const [state, setState] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { callback.current = onCredential; }, [onCredential]);

  useEffect(() => {
    let active = true;
    let resizeObserver;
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
        const container = button.current;
        let renderedWidth = 0;
        const renderAtCurrentWidth = () => {
          const width = container.clientWidth;
          if (!active || !width || width === renderedWidth) return;
          container.replaceChildren();
          google.renderButton(container, { theme: "outline", size: "large", text: "continue_with", width });
          renderedWidth = width;
        };
        renderAtCurrentWidth();
        resizeObserver = new ResizeObserver(renderAtCurrentWidth);
        resizeObserver.observe(container);
        setState("ready");
      } catch {
        if (active) setState("unavailable");
      }
    }

    renderGoogleButton();
    return () => {
      active = false;
      resizeObserver?.disconnect();
      if (credentialHandler === handler) credentialHandler = undefined;
    };
  }, [attempt]);

  const retry = () => {
    setState("loading");
    setAttempt(previous => previous + 1);
  };

  return (
    <fieldset className="ml-google-sign-in" disabled={disabled}>
      {state !== "ready" && (
        <button
          className="ml-google-sign-in-placeholder"
          type="button"
          disabled={state === "loading"}
          aria-busy={state === "loading"}
          onClick={retry}
        >
          Continue with Google
        </button>
      )}
      <div ref={button} inert={disabled || state !== "ready" ? "" : undefined} />
      {state === "unavailable" && <p role="status">Google sign-in couldn’t load. Select the button to retry.</p>}
    </fieldset>
  );
}
