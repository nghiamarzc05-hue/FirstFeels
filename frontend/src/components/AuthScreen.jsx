import { useEffect, useRef, useState } from "react";
import api, { TOKEN_KEY, USER_KEY } from "@/lib/axios";
import { t } from "@/lib/i18n";

export function AuthScreen({ onAuthSuccess, showToast, lang = "vi" }) {
  const [mode, setMode] = useState("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [googleConfig, setGoogleConfig] = useState({
    enabled: false,
    mode: "disabled",
    clientId: "",
  });
  const [googleLoadError, setGoogleLoadError] = useState("");
  const googleBtnRef = useRef(null);
  const googleCallbackRef = useRef(null);
  const lastGoogleWidthRef = useRef(0);

  useEffect(() => {
    let alive = true;
    api
      .get("/auth/config")
      .then((res) => {
        if (!alive) return;
        setGoogleConfig({
          enabled: Boolean(res.data?.googleEnabled),
          mode: res.data?.googleMode || "disabled",
          clientId: res.data?.googleClientId || "",
        });
      })
      .catch((err) => {
        console.error("[ui] Không đọc được cấu hình đăng nhập Google:", err.message);
        if (alive) {
          setGoogleConfig({ enabled: false, mode: "disabled", clientId: "" });
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const switchMode = (next) => {
    setMode(next);
    setErrorMessage("");
  };

  const handleGoogleCredential = async (response) => {
    const credential = response?.credential;
    if (!credential) {
      setErrorMessage("Không nhận được xác thực từ Google. Vui lòng thử lại.");
      return;
    }
    setSubmitting(true);
    setErrorMessage("");
    try {
      const res = await api.post("/auth/google", { credential });
      const { token, user } = res.data;
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      showToast(`Đã đăng nhập bằng Google (${user.displayName})`);
      onAuthSuccess(user);
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || "Không đăng nhập được bằng Google."
      );
    } finally {
      setSubmitting(false);
    }
  };

  googleCallbackRef.current = handleGoogleCredential;

  useEffect(() => {
    if (googleConfig.mode !== "oauth" || !googleConfig.clientId) return undefined;
    let alive = true;
    setGoogleLoadError("");

    const measureGoogleWidth = () => {
      const slot = googleBtnRef.current;
      if (!slot) return 280;
      const rectW = slot.getBoundingClientRect?.().width || 0;
      const parentW = slot.parentElement?.getBoundingClientRect?.().width || 0;
      const raw = rectW || parentW || 280;
      return Math.max(200, Math.min(400, Math.floor(raw)));
    };

    const renderGoogleButton = (force = false) => {
      if (!alive || !googleBtnRef.current || !window.google?.accounts?.id) return;
      try {
        const btnWidth = measureGoogleWidth();
        if (
          !force &&
          lastGoogleWidthRef.current &&
          Math.abs(btnWidth - lastGoogleWidthRef.current) < 4
        ) {
          return;
        }
        lastGoogleWidthRef.current = btnWidth;

        const isDark =
          document.documentElement.dataset.theme === "dark" ||
          (document.documentElement.dataset.theme !== "light" &&
            window.matchMedia?.("(prefers-color-scheme: dark)").matches);

        googleBtnRef.current.innerHTML = "";
        window.google.accounts.id.initialize({
          client_id: googleConfig.clientId,
          callback: (resp) => googleCallbackRef.current?.(resp),
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          type: "standard",
          theme: isDark ? "filled_black" : "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "left",
          width: btnWidth,
          locale: lang === "ja" ? "ja" : lang === "en" ? "en" : "vi",
        });
      } catch (err) {
        console.error("[ui] Lỗi khởi tạo nút Google OAuth:", err);
        if (alive) {
          setGoogleLoadError(
            "Không tải được nút đăng nhập Google. Em thử tải lại trang hoặc đăng nhập bằng email nhé."
          );
        }
      }
    };

    let resizeObs = null;
    if (typeof ResizeObserver !== "undefined" && googleBtnRef.current) {
      const target = googleBtnRef.current.parentElement || googleBtnRef.current;
      resizeObs = new ResizeObserver(() => renderGoogleButton(false));
      resizeObs.observe(target);
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton(true);
      return () => {
        alive = false;
        resizeObs?.disconnect();
      };
    }

    let script = document.getElementById("google-gsi-client");
    if (!script) {
      script = document.createElement("script");
      script.id = "google-gsi-client";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onLoad = () => renderGoogleButton(true);
    const onError = () => {
      if (alive) {
        setGoogleLoadError(
          "Không tải được nút đăng nhập Google. Em thử tải lại trang hoặc đăng nhập bằng email nhé."
        );
      }
    };

    script.addEventListener("load", onLoad);
    script.addEventListener("error", onError);

    return () => {
      alive = false;
      resizeObs?.disconnect();
      script.removeEventListener("load", onLoad);
      script.removeEventListener("error", onError);
    };
  }, [googleConfig.mode, googleConfig.clientId, lang]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (mode === "register" && !trimmedName) {
      setErrorMessage("Vui lòng nhập tên hiển thị của bạn.");
      return;
    }
    if (!trimmedEmail || !password) {
      setErrorMessage("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        mode === "login"
          ? { email: trimmedEmail, password }
          : { displayName: trimmedName, email: trimmedEmail, password };

      const res = await api.post(endpoint, payload);
      const { token, user } = res.data;

      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));

      showToast(
        mode === "login"
          ? `Chào mừng ${user.displayName} quay lại FirstFeels`
          : `Chào ${user.displayName}! Bắt đầu ghi lại những lần đầu nhé`
      );
      onAuthSuccess(user);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Không kết nối được máy chủ. Vui lòng kiểm tra backend.";
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-wrap" aria-label="Đăng nhập hoặc Đăng ký">
      <div className="greeting" style={{ paddingBottom: 14 }}>
        <h1>{t(lang, "authHeadline")}</h1>
        <p>{t(lang, "authSub")}</p>
      </div>

      <section className="card composer" style={{ marginTop: 12 }}>
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            {t(lang, "loginTab")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            {t(lang, "registerTab")}
          </button>
        </div>

        {errorMessage && <div className="auth-error">{errorMessage}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {mode === "register" && (
            <div className="field">
              <label htmlFor="auth-name">{t(lang, "displayNameLabel")}</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Ví dụ: Nghĩa"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                disabled={submitting}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">{t(lang, "emailLabel")}</label>
            <input
              id="auth-email"
              type="email"
              placeholder="ban@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              disabled={submitting}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">
              {t(lang, "passwordLabel")}{" "}
              {mode === "register" && (
                <span className="opt">(tối thiểu 6 ký tự)</span>
              )}
            </label>
            <input
              id="auth-password"
              type="password"
              placeholder={
                mode === "register" ? "Nhập ít nhất 6 ký tự…" : "Nhập mật khẩu…"
              }
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              disabled={submitting}
            />
          </div>

          <div className="actions" style={{ marginTop: 14 }}>
            <button
              type="submit"
              className="btn"
              style={{ width: "100%" }}
              disabled={submitting}
            >
              {submitting
                ? "…"
                : mode === "login"
                ? t(lang, "loginSubmit")
                : t(lang, "registerSubmit")}
            </button>
          </div>
        </form>

        {googleConfig.enabled && googleConfig.mode === "oauth" && (
          <div
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: "1px solid var(--line)",
            }}
          >
            <div style={{ display: "grid", gap: 8 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  minHeight: 44,
                  width: "100%",
                  maxWidth: "100%",
                  opacity: submitting ? 0.6 : 1,
                  pointerEvents: submitting ? "none" : "auto",
                }}
              >
                <div ref={googleBtnRef} className="google-btn-slot" />
              </div>
              {googleLoadError && (
                <p
                  style={{
                    fontSize: 13,
                    color: "var(--accent-ink)",
                    textAlign: "center",
                    margin: 0,
                  }}
                >
                  {googleLoadError}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      <p className="lib-note">{t(lang, "authFooter")}</p>
    </main>
  );
}
