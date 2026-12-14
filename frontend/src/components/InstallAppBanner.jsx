import { useEffect, useState } from "react";

const DISMISS_KEY = "firstfeels-install-dismissed";

const isInStandaloneMode = () => {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
};

const isIosSafari = () => {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari =
    /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome/i.test(ua);
  return isIos && isSafari;
};

export function InstallAppBanner({ showToast }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [iosHint, setIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isInStandaloneMode()) return undefined;

    if (isIosSafari()) {
      setIosHint(true);
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setIosHint(false);
      setDismissed(true);
      try {
        localStorage.setItem(DISMISS_KEY, "1");
      } catch {
        // Bỏ qua
      }
      if (showToast) showToast("Đã thêm FirstFeels vào màn hình chính");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [showToast]);

  const handleDismiss = () => {
    setDismissed(true);
    setDeferredPrompt(null);
    setIosHint(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Bỏ qua
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        if (showToast) showToast("Đang cài đặt FirstFeels lên màn hình chính…");
      }
    } catch {
      // Bỏ qua
    } finally {
      setDeferredPrompt(null);
    }
  };

  if (dismissed || isInStandaloneMode() || (!deferredPrompt && !iosHint)) {
    return null;
  }

  return (
    <aside
      className="install-banner"
      role="region"
      aria-label="Cài đặt FirstFeels như ứng dụng"
    >
      <img
        src="/icon-192.png"
        alt=""
        width="40"
        height="40"
        className="install-banner-icon"
      />
      <div className="install-banner-txt">
        <strong>Cài FirstFeels như app thật</strong>
        <span>
          {deferredPrompt
            ? "Mở toàn màn hình, vào nhanh từ màn hình chính."
            : "Trên iPhone: bấm Chia sẻ (□↑) rồi chọn “Thêm vào MH chính” để mở toàn màn hình."}
        </span>
      </div>
      <div className="install-banner-actions">
        {deferredPrompt && (
          <button
            type="button"
            className="btn install-banner-btn"
            onClick={handleInstallClick}
          >
            Thêm vào màn hình chính
          </button>
        )}
        <button
          type="button"
          className="btn-subtle install-banner-close"
          onClick={handleDismiss}
          aria-label="Đóng gợi ý cài app"
        >
          ✕
        </button>
      </div>
    </aside>
  );
}
