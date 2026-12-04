import { useState } from "react";
import api from "@/lib/axios";
import { t } from "@/lib/i18n";
import { formatRelativeTime } from "@/lib/utils";

export function TopBar({
  user,
  onLogout,
  notifications = [],
  unreadCount = 0,
  onRefreshNotifications,
  offlineCount = 0,
  isOnline = true,
  onSyncOffline,
  lang = "vi",
  onChangeLang,
  onOpenSettings,
  showToast,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleToggleNotif = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadCount > 0) {
      try {
        await api.patch("/notifications/read-all");
        if (onRefreshNotifications) onRefreshNotifications();
      } catch {
        // Bỏ qua lỗi khi offline
      }
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const res = await api.get("/notifications/export");
      const blob = new Blob([JSON.stringify(res.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dateTag = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `firstfeels-backup-${dateTag}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Đã xuất toàn bộ thẻ cảm xúc & nhật kí ra file JSON");
    } catch (err) {
      showToast(err.response?.data?.message || "Không xuất được dữ liệu");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 21c-4.8-3.6-8-6.9-8-10.6C4 7.5 6.2 5 9 5c1.6 0 2.6.8 3 1.6C12.4 5.8 13.4 5 15 5c2.8 0 5 2.5 5 5.4 0 3.7-3.2 7-8 10.6Z"
                fill="#fff"
              />
            </svg>
          </div>
          <div>
            <div className="brand-name">FirstFeels</div>
            <div className="brand-sub">{t(lang, "tagline")}</div>
          </div>
        </div>

        <div className="topbar-right">
          {onChangeLang && (
            <select
              aria-label="Ngôn ngữ hiển thị"
              value={lang}
              onChange={(e) => onChangeLang(e.target.value)}
              className="logout-btn"
              style={{ padding: "4px 6px", cursor: "pointer" }}
            >
              <option value="vi">VI</option>
              <option value="ja">JP</option>
              <option value="en">EN</option>
            </select>
          )}
          {!user && (
            <span className="privacy-chip">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
              >
                <rect x="4" y="10" width="16" height="10" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </svg>
              Riêng tư mặc định
            </span>
          )}

          {user && (
            <>
              <button
                type="button"
                className="logout-btn"
                onClick={handleToggleNotif}
                aria-label="Thông báo"
                title="Thông báo nhắc viết phần Sau, tim và trả lời"
                style={{ position: "relative" }}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                >
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {unreadCount > 0 && (
                  <span
                    style={{
                      background: "var(--accent)",
                      color: "#fff",
                      borderRadius: 999,
                      fontSize: 10,
                      fontWeight: 800,
                      padding: "1px 5px",
                      lineHeight: 1.2,
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                className="logout-btn"
                onClick={handleExportData}
                disabled={exporting}
                title="Xuất toàn bộ thẻ cảm xúc & nhật kí ra file JSON"
              >
                {exporting ? "…" : t(lang, "exportBtn")}
              </button>

              {onOpenSettings && (
                <button
                  type="button"
                  className="logout-btn"
                  onClick={onOpenSettings}
                  title={t(lang, "settingsBtn")}
                >
                  {t(lang, "settingsBtn")}
                </button>
              )}

              <button
                type="button"
                className="logout-btn"
                onClick={onLogout}
                title={`Đăng xuất (${user.email})`}
              >
                {t(lang, "logoutBtn")}
              </button>
            </>
          )}
        </div>
      </header>

      {user && (!isOnline || offlineCount > 0) && (
        <div
          style={{
            marginTop: 8,
            padding: "9px 12px",
            borderRadius: 12,
            background: "var(--amber-soft)",
            border: "1px solid var(--line)",
            fontSize: 12.5,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span>
            {!isOnline
              ? `Đang ngoại tuyến (offline) — có ${offlineCount} ghi chép chờ đồng bộ.`
              : `Có ${offlineCount} ghi chép đã lưu offline đang chờ đồng bộ.`}
          </span>
          {isOnline && offlineCount > 0 && (
            <button
              type="button"
              className="btn-subtle"
              onClick={onSyncOffline}
            >
              Đồng bộ ngay
            </button>
          )}
        </div>
      )}

      {user && notifOpen && (
        <section
          className="card"
          aria-label="Hộp thông báo"
          style={{ marginTop: 10, padding: 14 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <strong style={{ fontSize: 14 }}>{t(lang, "notifTitle")}</strong>
            <button
              type="button"
              className="btn-subtle"
              onClick={() => setNotifOpen(false)}
            >
              {t(lang, "close")}
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="meta" style={{ margin: 0 }}>
              {t(lang, "notifEmpty")}
            </p>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {notifications.slice(0, 8).map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 10,
                    background:
                      n.type === "due_card"
                        ? "var(--amber-soft)"
                        : "var(--surface-2)",
                    fontSize: 13,
                  }}
                >
                  <div>{n.message}</div>
                  <div className="meta" style={{ fontSize: 11.5, marginTop: 2 }}>
                    {formatRelativeTime(n.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
