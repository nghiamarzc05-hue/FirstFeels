import { useState } from "react";
import api, { TOKEN_KEY, USER_KEY } from "@/lib/axios";

export function AuthScreen({ onAuthSuccess, showToast }) {
  const [mode, setMode] = useState("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [googlePromptOpen, setGooglePromptOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");

  const switchMode = (next) => {
    setMode(next);
    setErrorMessage("");
  };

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
      setErrorMessage(
        err.response?.data?.message ||
          "Không kết nối được máy chủ. Vui lòng kiểm tra backend."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-wrap" aria-label="Đăng nhập hoặc Đăng ký">
      <div className="greeting" style={{ paddingBottom: 14 }}>
        <h1>Góc lưu giữ những bỡ ngỡ đầu tiên</h1>
        <p>
          Khi đã quen một việc rồi, ta thường quên mất lúc mới bắt đầu mình từng
          run và háo hức thế nào. Đăng nhập để giữ lại những khoảnh khắc ấy cho
          riêng bạn.
        </p>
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
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Tạo tài khoản
          </button>
        </div>

        {errorMessage && <div className="auth-error">{errorMessage}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {mode === "register" && (
            <div className="field">
              <label htmlFor="auth-name">Tên hiển thị</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Ví dụ: Nghĩa"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={submitting}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              placeholder="ban@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">
              Mật khẩu{" "}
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
              onChange={(e) => setPassword(e.target.value)}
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
                ? "Đang xử lý…"
                : mode === "login"
                ? "Vào không gian của bạn"
                : "Đăng ký tài khoản mới"}
            </button>
          </div>
        </form>

        <div
          style={{
            marginTop: 14,
            paddingTop: 14,
            borderTop: "1px solid var(--line)",
          }}
        >
          {!googlePromptOpen ? (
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
              <span style={{ fontWeight: 800 }}>G</span> Đăng nhập nhanh bằng Google
            </button>
          ) : (
            <form onSubmit={handleGoogleLogin} style={{ display: "grid", gap: 8 }}>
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
      </section>

      <p className="lib-note">
        Mọi thẻ cảm xúc, nhật kí và chi tiêu đều riêng tư mặc định — chỉ mình
        bạn nhìn thấy trừ những thẻ bạn chủ động bật chia sẻ.
      </p>
    </main>
  );
}
