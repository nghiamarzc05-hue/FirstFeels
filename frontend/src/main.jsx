import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";

if ("serviceWorker" in navigator) {
  let reloading = false;
  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        reg.update().catch((err) => {
          console.warn("[FirstFeels] Kiểm tra cập nhật Service Worker lỗi:", err?.message || err);
        });
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            reg.update().catch((err) => {
              console.warn("[FirstFeels] Kiểm tra cập nhật Service Worker lỗi:", err?.message || err);
            });
          }
        });
      })
      .catch((err) => {
        console.warn("[FirstFeels] Đăng ký Service Worker thất bại:", err?.message || err);
      });
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
