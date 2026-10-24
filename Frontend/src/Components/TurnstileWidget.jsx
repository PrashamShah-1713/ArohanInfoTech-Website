import { useEffect, useRef, useState } from "react";
import styles from "../Styles/TurnstileWidget.module.css";

let turnstileScriptPromise;

function loadTurnstileScript() {
  if (window.turnstile) {
    return Promise.resolve();
  }

  if (!turnstileScriptPromise) {
    turnstileScriptPromise = new Promise((resolve, reject) => {
      let script = document.querySelector("script[data-turnstile-script]");
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.turnstileScript = "true";
        document.head.appendChild(script);
      }

      const onLoad = () => {
        if (window.turnstile) {
          resolve();
        } else {
          reject(new Error("Turnstile did not load"));
        }
      };
      const onError = () => {
        turnstileScriptPromise = null;
        reject(new Error("Turnstile could not be loaded"));
      };

      if (script.dataset.loaded === "true") {
        onLoad();
        return;
      }

      script.addEventListener("load", () => {
        script.dataset.loaded = "true";
        onLoad();
      }, { once: true });
      script.addEventListener("error", onError, { once: true });
    });
  }

  return turnstileScriptPromise;
}

const TurnstileWidget = ({ siteKey, onToken, className = "" }) => {
  const containerRef = useRef(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!siteKey) {
      return undefined;
    }

    let active = true;
    let widgetId;

    loadTurnstileScript()
      .then(() => {
        if (!active || !containerRef.current) {
          return;
        }

        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: "light",
          callback: (token) => onToken(token),
          "expired-callback": () => onToken(""),
          "error-callback": () => {
            onToken("");
            setUnavailable(true);
          },
        });
      })
      .catch(() => {
        if (active) {
          setUnavailable(true);
        }
      });

    return () => {
      active = false;
      if (widgetId !== undefined && window.turnstile) {
        window.turnstile.remove(widgetId);
      }
    };
  }, [siteKey, onToken]);

  return (
    <div className={className}>
      {!siteKey ? (
        <p className={styles.message}>Security check is not configured. Please contact support.</p>
      ) : (
        <>
          <div ref={containerRef} />
          {unavailable && <p className={styles.message}>Security check could not load. Refresh the page and try again.</p>}
        </>
      )}
    </div>
  );
};

export default TurnstileWidget;
