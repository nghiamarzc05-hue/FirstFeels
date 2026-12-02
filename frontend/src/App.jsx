import { useCallback, useEffect, useRef, useState } from "react";
import api, { TOKEN_KEY, USER_KEY } from "@/lib/axios";
import { getOfflineQueue, syncOfflineQueue } from "@/lib/offlineQueue";
import { TopBar } from "@/components/TopBar";
import { BottomNav } from "@/components/BottomNav";
import { AuthScreen } from "@/components/AuthScreen";
import { FeelingsScreen } from "@/components/FeelingsScreen";
import { MoneyScreen } from "@/components/MoneyScreen";
import { DiaryScreen } from "@/components/DiaryScreen";
import { ShareScreen } from "@/components/ShareScreen";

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
  const [activeTab, setActiveTab] = useState("feelings");
  const [toastMsg, setToastMsg] = useState("");
  const toastTimerRef = useRef(null);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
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

  const handleChangeLang = (nextLang) => {
    setLang(nextLang);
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
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Bỏ qua khi mất mạng
    }
  }, []);

  const handleSyncOffline = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    const result = await syncOfflineQueue(api);
    setOfflineCount(result.remaining);
    if (result.synced > 0) {
      showToast(`Đã đồng bộ ${result.synced} ghi chép offline lên máy chủ`);
      fetchNotifications();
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

    window.addEventListener("firstfeels-unauthorized", handleUnauthorized);
    window.addEventListener("firstfeels-offline-changed", handleOfflineChanged);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("firstfeels-unauthorized", handleUnauthorized);
      window.removeEventListener("firstfeels-offline-changed", handleOfflineChanged);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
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
        setUser(res.data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
        fetchNotifications();
        handleSyncOffline();
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setUser(null);
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, [fetchNotifications, handleSyncOffline]);

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [activeTab, user, fetchNotifications]);

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
    setActiveTab("feelings");
    showToast("Đã đăng xuất khỏi tài khoản");
  };

  return (
    <>
      <div className="app">
        <TopBar
          user={user}
          onLogout={handleLogout}
          notifications={notifications}
          unreadCount={unreadCount}
          onRefreshNotifications={fetchNotifications}
          offlineCount={offlineCount}
          isOnline={isOnline}
          onSyncOffline={handleSyncOffline}
          lang={lang}
          onChangeLang={handleChangeLang}
          showToast={showToast}
        />

        {checkingAuth ? (
          <div className="empty-state" style={{ paddingTop: 48 }}>
            Đang mở sổ ghi chép của bạn…
          </div>
        ) : !user ? (
          <AuthScreen
            onAuthSuccess={(loggedInUser) => {
              setUser(loggedInUser);
              setActiveTab("feelings");
              fetchNotifications();
            }}
            showToast={showToast}
          />
        ) : (
          <main aria-live="polite">
            {activeTab === "feelings" && (
              <FeelingsScreen user={user} showToast={showToast} lang={lang} />
            )}
            {activeTab === "diary" && <DiaryScreen showToast={showToast} />}
            {activeTab === "money" && <MoneyScreen showToast={showToast} />}
            {activeTab === "share" && <ShareScreen showToast={showToast} />}
          </main>
        )}
      </div>

      {user && (
        <BottomNav
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          lang={lang}
        />
      )}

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
