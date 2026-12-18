import { useState } from "react";
import api, { TOKEN_KEY, USER_KEY } from "@/lib/axios";
import { CURRENCIES, SUGGESTION_REGIONS } from "@/lib/constants";
import { t } from "@/lib/i18n";

export function SettingsModal({
  user,
  lang,
  theme,
  currency = "JPY",
  onChangeLang,
  onChangeTheme,
  onChangeCurrency,
  onUserUpdated,
  onLogoutAll,
  onClose,
  showToast,
}) {
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [browserReminder, setBrowserReminder] = useState(
    Boolean(user?.preferences?.browserReminder)
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [draftCurrency, setDraftCurrency] = useState(currency);
  const [draftRegion, setDraftRegion] = useState(
    user?.preferences?.region || "VN"
  );
  const [saving, setSaving] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const handleToggleBrowserReminder = async () => {
    const next = !browserReminder;
    if (next && "Notification" in window) {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          showToast("Trình duyệt chưa cấp quyền thông báo");
          return;
        }
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.ready;
          if (reg.pushManager && import.meta.env.VITE_VAPID_PUBLIC_KEY) {
            const sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: import.meta.env.VITE_VAPID_PUBLIC_KEY,
            });
            await api.post("/auth/push-subscribe", { subscription: sub });
          }
        }
      } catch {
        // Vẫn cho phép bật nhắc nhở Notification API cục bộ
      }
    }
    setBrowserReminder(next);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast("Tên hiển thị không được để trống");
      return;
    }
    setSaving(true);
    try {
      const res = await api.patch("/auth/me", {
        displayName: displayName.trim(),
        ...(newPassword ? { currentPassword, newPassword } : {}),
        preferences: {
          language: lang,
          theme,
          currency: draftCurrency,
          region: draftRegion,
          browserReminder,
        },
      });
      if (res.data?.token) {
        localStorage.setItem(TOKEN_KEY, res.data.token);
      }
      localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
      onUserUpdated(res.data.user);
      if (draftCurrency !== currency && onChangeCurrency) {
        onChangeCurrency(draftCurrency);
      }
      setCurrentPassword("");
      setNewPassword("");
      showToast("Đã lưu cài đặt cá nhân");
      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được cài đặt");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className="card settings-modal"
      aria-label={t(lang, "settingsTitle")}
      style={{ marginTop: 12 }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <strong style={{ fontSize: 16, fontFamily: '"Lora", serif' }}>
          {t(lang, "settingsTitle")}
        </strong>
        <button type="button" className="btn-subtle" onClick={onClose}>
          {t(lang, "close")}
        </button>
      </div>

      <form onSubmit={handleSave} noValidate>
        <div className="settings-group-title">Hồ sơ &amp; hiển thị</div>
        <div className="field">
          <label htmlFor="set-name">{t(lang, "displayNameLabel")}</label>
          <input
            id="set-name"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <div className="mini-form" style={{ marginBottom: 12 }}>
          <div>
            <label htmlFor="set-lang">{t(lang, "settingsLang")}</label>
            <select
              id="set-lang"
              value={lang}
              onChange={(e) => onChangeLang(e.target.value)}
            >
              <option value="vi">Tiếng Việt</option>
              <option value="ja">日本語</option>
              <option value="en">English</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-theme">{t(lang, "settingsTheme")}</label>
            <select
              id="set-theme"
              value={theme}
              onChange={(e) => onChangeTheme(e.target.value)}
            >
              <option value="system">{t(lang, "themeSystem")}</option>
              <option value="light">{t(lang, "themeLight")}</option>
              <option value="dark">{t(lang, "themeDark")}</option>
            </select>
          </div>
          {onChangeCurrency && (
            <div className="full">
              <label htmlFor="set-currency">{t(lang, "settingsCurrency")}</label>
              <select
                id="set-currency"
                value={draftCurrency}
                onChange={(e) => setDraftCurrency(e.target.value)}
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="full">
            <label htmlFor="set-region">Khu vực gợi ý</label>
            <select
              id="set-region"
              value={draftRegion}
              onChange={(e) => setDraftRegion(e.target.value)}
            >
              {SUGGESTION_REGIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="settings-group-title">Thông báo &amp; Riêng tư</div>
        <div className="switch-row" style={{ marginBottom: 12 }}>
          <div className="txt">
            <strong>PWA / Web Push</strong>
            <span>{t(lang, "settingsReminder")}</span>
          </div>
          <button
            type="button"
            className="switch"
            role="switch"
            aria-checked={browserReminder ? "true" : "false"}
            onClick={handleToggleBrowserReminder}
          />
        </div>

        <div className="settings-privacy-box" role="note">
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <rect x="4" y="10" width="16" height="10" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
          <div>
            <strong>{t(lang, "privacyDefault")}</strong>
            <span>
              Mọi thẻ cảm xúc, nhật kí và chi tiêu đều riêng tư mặc định — chỉ mình bạn nhìn thấy trừ những thẻ bạn chủ động chia sẻ.
            </span>
          </div>
        </div>

        <div className="pwa-status-card" role="note">
          <img
            src="/icon-192.png"
            alt=""
            width="36"
            height="36"
            style={{ borderRadius: 11, flex: "none", marginTop: 2 }}
          />
          <div>
            {(typeof window !== "undefined" &&
              (window.matchMedia?.("(display-mode: standalone)").matches ||
                window.navigator.standalone === true)) ? (
              <span className="pwa-status-badge">{t(lang, "pwaBadgeStandalone")}</span>
            ) : (
              <span className="pwa-status-badge">{t(lang, "pwaBadgeInstall")}</span>
            )}
            <strong>{t(lang, "pwaTitle")}</strong>
            <span>{t(lang, "pwaGuide")}</span>
          </div>
        </div>

        <div className="settings-section-divider">
          <div className="settings-group-title">Bảo mật</div>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
            Đổi mật khẩu (để trống nếu giữ nguyên)
          </div>
          <div className="mini-form">
            <div>
              <input
                type="password"
                placeholder="Mật khẩu hiện tại"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="Mật khẩu mới (≥6 ký tự)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>
          {onLogoutAll && (
            <div style={{ marginTop: 10 }}>
              <button
                type="button"
                className="btn-subtle"
                disabled={loggingOutAll || saving}
                onClick={async () => {
                  setLoggingOutAll(true);
                  try {
                    await api.post("/auth/logout-all");
                    onLogoutAll();
                  } catch (err) {
                    showToast(
                      err.response?.data?.message ||
                        "Không đăng xuất mọi thiết bị được lúc này"
                    );
                  } finally {
                    setLoggingOutAll(false);
                  }
                }}
              >
                {loggingOutAll ? "Đang xử lý…" : "Đăng xuất mọi thiết bị"}
              </button>
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" className="btn-subtle" onClick={onClose}>
            {t(lang, "cancel")}
          </button>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? "…" : t(lang, "settingsSave")}
          </button>
        </div>
      </form>
    </section>
  );
}
