import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/fonts.css";
import "./styles/global.css";
import App from "./App";

// Production only: the generated worker caches fingerprinted bundles and
// versioned fonts. HTML stays on the network so a new build cannot be masked.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const script = new URL("sw.js", document.baseURI);
    const scope = new URL("./", document.baseURI);
    void navigator.serviceWorker
      .register(script.href, { scope: scope.href, updateViaCache: "none" })
      .catch((error: unknown) => {
        console.warn("静态资源缓存暂不可用，页面功能不受影响。", error);
      });
  }, { once: true });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
