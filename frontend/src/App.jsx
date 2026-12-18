import { useCallback, useEffect, useRef, useState } from "react";
import api, { TOKEN_KEY, USER_KEY } from "@/lib/axios";
import { getOfflineQueue, syncOfflineQueue } from "@/lib/offlineQueue";
import { TopBar } from "@/components/TopBar";
import { BottomNav } from "@/components/BottomNav";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { AuthScreen } from "@/components/AuthScreen";
import { FeelingsScreen } from "@/components/FeelingsScreen";
import { MoneyScreen } from "@/components/MoneyScreen";
import { DiaryScreen } from "@/components/DiaryScreen";
import { ManageScreen } from "@/components/ManageScreen";
import { DashboardScreen } from "@/components/DashboardScreen";
import { ShareScreen } from "@/components/ShareScreen";
import { SettingsModal } from "@/components/SettingsModal";
import { InstallAppBanner } from "@/components/InstallAppBanner";

const resolveIsDarkTheme = (pref) => {
  if (pref === "dark") return true;
  if (pref === "light") return false;
  return Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches);
};

const syncThemeColorMeta = (pref) => {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", resolveIsDarkTheme(pref) ? "#1c1517" : "#fbf6f4");
  }
};

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [checkingAuth, setCheckingAuth] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("quick") === "1" ? "feelings" : "dashboard";
    } catch {
      return "dashboard";
    }
  });
  const [manageTab, setManageTab] = useState("health");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const toastTimerRef = useRef(null);
  const notifiedDueRef = useRef(false);
  const browserReminderRef = useRef(Boolean(user?.preferences?.browserReminder));
  const userIdRef = useRef(user?._id || null);
  const syncingOfflineRef = useRef(false);

  useEffect(() => {
    browserReminderRef.current = Boolean(user?.preferences?.browserReminder);
  }, [user?.preferences?.browserReminder]);

  useEffect(() => {
    userIdRef.current = user?._id || null;
  }, [user?._id]);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [taskCount, setTaskCount] = useState(0);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [offlineCount, setOfflineCount] = useState(() => getOfflineQueue().length);
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("firstfeels-lang") || "vi";
    } catch {
      return "vi";
    }
  });
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("firstfeels-theme") || "system";
    } catch {
      return "system";
    }
  });
  const [currency, setCurrency] = useState(() => {
    try {
      return localStorage.getItem("firstfeels-currency") || "JPY";
    } catch {
      return "JPY";
    }
  });

  const handleChangeCurrency = useCallback((nextCurrency) => {
    setCurrency(nextCurrency);
    try {
      localStorage.setItem("firstfeels-currency", nextCurrency);
    } catch {
      // Bỏ qua
    }
  }, []);

  useEffect(() => {
    if (theme === "system") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
    syncThemeColorMeta(theme);
    try {
      localStorage.setItem("firstfeels-theme", theme);
    } catch {
      // Bỏ qua
    }
    if (theme !== "system" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => syncThemeColorMeta("system");
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [theme]);

  const handleChangeTheme = useCallback((nextTheme) => {
    setTheme(nextTheme);
    if (nextTheme === "system") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = nextTheme;
    }
    syncThemeColorMeta(nextTheme);
    try {
      localStorage.setItem("firstfeels-theme", nextTheme);
      const savedUserRaw = localStorage.getItem(USER_KEY);
      if (savedUserRaw) {
        const parsed = JSON.parse(savedUserRaw);
        const updated = {
          ...parsed,
          preferences: { ...(parsed.preferences || {}), theme: nextTheme },
        };
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
        setUser(updated);
      }
    } catch {
      // Bỏ qua
    }
    if (localStorage.getItem(TOKEN_KEY)) {
      api.patch("/auth/me", { preferences: { theme: nextTheme } }).catch(() => {
        // Bỏ qua nếu đang offline
      });
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang || "vi";
  }, [lang]);

  const handleChangeLang = (nextLang) => {
    setLang(nextLang);
    document.documentElement.lang = nextLang || "vi";
    try {
      localStorage.setItem("firstfeels-lang", nextLang);
    } catch {
      // Bỏ qua
    }
  };

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg("");
    }, 2800);
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    try {
      const res = await api.get("/notifications");
      const list = res.data.notifications || [];
      setNotifications(list);
      setUnreadCount(res.data.unreadCount || 0);

      // Phát thông báo trình duyệt nhẹ nếu người dùng bật nhắc nhở & có thẻ đến hạn
      const dueItem = list.find((n) => n.type === "due_card");
      if (
        dueItem &&
        !notifiedDueRef.current &&
        browserReminderRef.current &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        notifiedDueRef.current = true;
        new Notification("FirstFeels", {
          body: dueItem.message,
          icon: "/icon.svg",
        });
      }
    } catch {
      // Bỏ qua khi mất mạng
    }
  }, []);

  const refreshTaskCount = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    try {
      const res = await api.get("/life/tasks/count");
      setTaskCount(Number(res.data.open) || 0);
    } catch (err) {
      console.error("[ui] Không tải được số việc chưa xong:", err.message);
    }
  }, []);

  const handleSyncOffline = useCallback(async (explicitUserId, { force = false } = {}) => {
    if (!localStorage.getItem(TOKEN_KEY) || syncingOfflineRef.current) return;
    syncingOfflineRef.current = true;
    try {
      const targetUserId =
        typeof explicitUserId === "string" ? explicitUserId : userIdRef.current;
      const result = await syncOfflineQueue(api, targetUserId, { force });
      setOfflineCount(result.remaining);
      if (result.synced > 0) {
        showToast(`Đã đồng bộ ${result.synced} ghi chép offline lên máy chủ`);
        fetchNotifications();
        window.dispatchEvent(new Event("firstfeels-offline-synced"));
      } else if (result.deadLettered > 0) {
        const firstReason =
          result.deadLetterItems?.[0]?.reason || "dữ liệu không hợp lệ";
        showToast(
          `Có ${result.deadLettered} ghi chép offline lỗi (${firstReason}) — đã chuyển sang mục lưu lỗi thay vì xoá.`
        );
      }
    } catch (err) {
      console.error("[ui] Đồng bộ offline thất bại:", err?.message || err);
    } finally {
      syncingOfflineRef.current = false;
    }
  }, [fetchNotifications, showToast]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      showToast("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
    };
    const handleOfflineChanged = () => {
      setOfflineCount(getOfflineQueue().length);
    };
    const handleOnline = () => {
      setIsOnline(true);
      handleSyncOffline();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleStorage = (e) => {
      if (
        !e ||
        e.key === null ||
        e.key === "firstfeels-offline-queue" ||
        e.key === "firstfeels-offline-dead-letter"
      ) {
        setOfflineCount(getOfflineQueue(userIdRef.current).length);
      }
      if (e && e.key === TOKEN_KEY && !e.newValue) {
        setOfflineCount(0);
        setUser(null);
        setSettingsOpen(false);
      }
    };

    window.addEventListener("firstfeels-unauthorized", handleUnauthorized);
    window.addEventListener("firstfeels-offline-changed", handleOfflineChanged);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("firstfeels-unauthorized", handleUnauthorized);
      window.removeEventListener("firstfeels-offline-changed", handleOfflineChanged);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("storage", handleStorage);
    };
  }, [handleSyncOffline, showToast]);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .get("/auth/me")
      .then((res) => {
        const fetchedUser = res.data.user;
        setUser(fetchedUser);
        localStorage.setItem(USER_KEY, JSON.stringify(fetchedUser));
        if (fetchedUser?.preferences?.language) {
          handleChangeLang(fetchedUser.preferences.language);
        }
        if (fetchedUser?.preferences?.theme) {
          setTheme(fetchedUser.preferences.theme);
        }
        if (fetchedUser?.preferences?.currency) {
          handleChangeCurrency(fetchedUser.preferences.currency);
        }
        fetchNotifications();
        handleSyncOffline();
      })
      .catch((err) => {
        if (err?.response?.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setUser(null);
        }
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, [fetchNotifications, handleSyncOffline]);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      refreshTaskCount();
    }
  }, [activeTab, user, fetchNotifications, refreshTaskCount]);

  const performLogout = ({
    skipLogoutRequest = false,
    toastMessage = "Đã đăng xuất khỏi tài khoản",
  } = {}) => {
    setConfirmLogoutOpen(false);
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (activeToken && !skipLogoutRequest) {
      api
        .post(
          "/auth/logout",
          {},
          { headers: { Authorization: `Bearer ${activeToken}` } }
        )
        .catch(() => {});
    }
    setOfflineCount(0);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setSettingsOpen(false);
    setNotifications([]);
    setUnreadCount(0);
    setTaskCount(0);
    setActiveTab("dashboard");
    setManageTab("health");
    const params = new URLSearchParams(window.location.search);
    if (params.has("quick")) {
      params.delete("quick");
      const nextSearch = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${
          window.location.hash || ""
        }`
      );
    }
    showToast(toastMessage);
  };

  const requestLogout = () => {
    const pending = getOfflineQueue(userIdRef.current).length;
    if (pending > 0) {
      setConfirmLogoutOpen(true);
      return;
    }
    performLogout();
  };

  return (
    <>
      <div className="app">
        <TopBar
          user={user}
          onLogout={requestLogout}
          notifications={notifications}
          unreadCount={unreadCount}
          onRefreshNotifications={fetchNotifications}
          offlineCount={offlineCount}
          isOnline={isOnline}
          onSyncOffline={() => handleSyncOffline(undefined, { force: true })}
          lang={lang}
          onChangeLang={handleChangeLang}
          onOpenSettings={() => setSettingsOpen((v) => !v)}
          showToast={showToast}
        />

        <InstallAppBanner showToast={showToast} />

        {user && settingsOpen && (
          <SettingsModal
            user={user}
            lang={lang}
            theme={theme}
            currency={currency}
            onChangeLang={handleChangeLang}
            onChangeTheme={handleChangeTheme}
            onChangeCurrency={handleChangeCurrency}
            onUserUpdated={(updatedUser) => setUser(updatedUser)}
            onLogoutAll={() =>
              performLogout({
                skipLogoutRequest: true,
                toastMessage: "Đã đăng xuất khỏi mọi thiết bị",
              })
            }
            onClose={() => setSettingsOpen(false)}
            showToast={showToast}
          />
        )}

        {checkingAuth ? (
          <div className="app-splash" role="status" aria-busy="true">
            <div className="app-splash-mark" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 21c-4.8-3.6-8-6.9-8-10.6C4 7.5 6.2 5 9 5c1.6 0 2.6.8 3 1.6C12.4 5.8 13.4 5 15 5c2.8 0 5 2.5 5 5.4 0 3.7-3.2 7-8 10.6Z"
                  fill="#fffdfd"
                />
              </svg>
            </div>
            <strong>FirstFeels</strong>
            <span>Đang mở sổ ghi chép của bạn…</span>
          </div>
        ) : !user ? (
          <AuthScreen
            onAuthSuccess={(loggedInUser) => {
              const uid = loggedInUser?._id || null;
              userIdRef.current = uid;
              setUser(loggedInUser);
              setOfflineCount(getOfflineQueue(uid).length);
              let isQuick = false;
              try {
                isQuick = new URLSearchParams(window.location.search).get("quick") === "1";
              } catch {
                isQuick = false;
              }
              setActiveTab(isQuick ? "feelings" : "dashboard");
              fetchNotifications();
              if (typeof navigator === "undefined" || navigator.onLine !== false) {
                handleSyncOffline(uid);
              }
            }}
            showToast={showToast}
            lang={lang}
          />
        ) : (
          <main aria-live="polite">
            <div key={activeTab} className="screen-stage">
              {activeTab === "dashboard" && (
                <DashboardScreen
                  user={user}
                  showToast={showToast}
                  currency={currency}
                  onNavigate={(tab, sub) => {
                    if (sub) setManageTab(sub);
                    setActiveTab(tab);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              )}
              {activeTab === "feelings" && (
                <FeelingsScreen
                  user={user}
                  onUserUpdated={(updatedUser) => setUser(updatedUser)}
                  showToast={showToast}
                  lang={lang}
                />
              )}
              {activeTab === "diary" && (
                <DiaryScreen showToast={showToast} lang={lang} />
              )}
              {activeTab === "money" && (
                <MoneyScreen
                  showToast={showToast}
                  lang={lang}
                  currency={currency}
                  onChangeCurrency={handleChangeCurrency}
                />
              )}
              {activeTab === "share" && (
                <ShareScreen showToast={showToast} lang={lang} />
              )}
              {activeTab === "manage" && (
                <ManageScreen
                  showToast={showToast}
                  onTasksChanged={refreshTaskCount}
                  initialTab={manageTab}
                  onTabChange={setManageTab}
                  currency={currency}
                />
              )}
            </div>
          </main>
        )}
      </div>

      {user && (
        <BottomNav
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          lang={lang}
          taskCount={taskCount}
        />
      )}

      <ConfirmDialog
        open={confirmLogoutOpen}
        title="Còn ghi chép offline chưa đồng bộ"
        message={`Bạn đang có ${offlineCount} ghi chép chưa gửi lên máy chủ. Nếu đăng xuất bây giờ, các bản nháp vẫn được giữ an toàn trên máy cho tài khoản này và sẽ tự đồng bộ khi bạn đăng nhập lại.`}
        confirmLabel="Vẫn đăng xuất (giữ nháp)"
        cancelLabel="Ở lại để đồng bộ"
        danger={false}
        onConfirm={performLogout}
        onCancel={() => setConfirmLogoutOpen(false)}
      />

      <div
        className={`toast ${toastMsg ? "show" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>
    </>
  );
}
