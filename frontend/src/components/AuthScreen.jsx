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
  const [googlePromptOpen, setGooglePromptOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleConfig, setGoogleConfig] = useState({
    enabled: false,
    mode: "disabled",
    clientId: "",
  });
  const [googleLoadError, setGoogleLoadError] = useState("");
  const googleBtnRef = useRef(null);
  const googleCallbackRef = useRef(null);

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

    const renderGoogleButton = () => {
      if (!alive || !googleBtnRef.current || !window.google?.accounts?.id) return;
      try {
        const btnWidth = Math.min(
          380,
          Math.max(220, Math.floor(googleBtnRef.current.offsetWidth || 320))
        );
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

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return () => {
        alive = false;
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

    const onLoad = () => renderGoogleButton();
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
      script.removeEventListener("load", onLoad);
      script.removeEventListener("error", onError);
    };
  }, [googleConfig.mode, googleConfig.clientId, lang]);

  const handleGoogleLogin = async (e) => {
    e.preventDefault();
    const trimmed = googleEmail.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setErrorMessage("Nhập email Google hợp lệ để tiếp tục.");
      return;
    }
    setSubmitting(true);
    setErrorMessage("");
    try {
      const res = await api.post("/auth/google", {
        email: trimmed,
        displayName: trimmed.split("@")[0],
      });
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
      if (
        err.response?.status === 409 &&
        message.includes("Google") &&
        googleConfig.mode === "local-mock"
      ) {
        setGoogleEmail(trimmedEmail);
        setGooglePromptOpen(true);
      }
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

        {googleConfig.enabled && (
          <div
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: "1px solid var(--line)",
            }}
          >
            {googleConfig.mode === "oauth" ? (
              <div style={{ display: "grid", gap: 8 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    minHeight: 44,
                    opacity: submitting ? 0.6 : 1,
                    pointerEvents: submitting ? "none" : "auto",
                  }}
                >
                  <div ref={googleBtnRef} style={{ width: "100%", display: "flex", justifyContent: "center" }} />
                </div>
                {googleLoadError && (
                  <p style={{ fontSize: 13, color: "var(--accent-ink)", textAlign: "center", margin: 0 }}>
                    {googleLoadError}
                  </p>
                )}
              </div>
            ) : !googlePromptOpen ? (
              <button
                type="button"
                className="btn-ghost"
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
                onClick={() => setGooglePromptOpen(true)}
                disabled={submitting}
              >
                <span style={{ fontWeight: 800 }}>G</span>{" "}
                {t(lang, "googleBtn")}
              </button>
            ) : (
              <form
                onSubmit={handleGoogleLogin}
                style={{ display: "grid", gap: 8 }}
              >
                <input
                  type="email"
                  placeholder="Nhập email Google của bạn…"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  style={{
                    width: "100%",
                    border: "1px solid var(--line)",
                    borderRadius: 11,
                    background: "var(--surface-2)",
                    padding: "10px 12px",
                    minHeight: 42,
                  }}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn-subtle"
                    onClick={() => setGooglePromptOpen(false)}
                  >
                    Huỷ
                  </button>
                  <button
                    type="submit"
                    className="btn"
                    style={{ flex: 1 }}
                    disabled={submitting}
                  >
                    Tiếp tục với Google
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      <p className="lib-note">{t(lang, "authFooter")}</p>
    </main>
  );
}
