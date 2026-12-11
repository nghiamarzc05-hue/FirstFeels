import { t } from "@/lib/i18n";

export function BottomNav({ activeTab, onChangeTab, lang = "vi", taskCount = 0 }) {
  const tabs = [
    {
      id: "feelings",
      label: t(lang, "navFeelings"),
      badge: t(lang, "mainBadge"),
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M12 21c-4.8-3.6-8-6.9-8-10.6C4 7.5 6.2 5 9 5c1.6 0 2.6.8 3 1.6C12.4 5.8 13.4 5 15 5c2.8 0 5 2.5 5 5.4 0 3.7-3.2 7-8 10.6Z" />
        </svg>
      ),
    },
    {
      id: "diary",
      label: t(lang, "navDiary"),
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z" />
          <path d="M4 20.5V5.5" />
          <path d="M20 18H6.5" />
        </svg>
      ),
    },
    {
      id: "money",
      label: t(lang, "navMoney"),
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="6" width="18" height="13" rx="2.5" />
          <path d="M16 12.5h.01" />
          <path d="M3 10h18" />
        </svg>
      ),
    },
    {
      id: "share",
      label: t(lang, "navShare"),
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="9" cy="8" r="3.4" />
          <path d="M3.6 19.6c.6-3 2.7-4.7 5.4-4.7s4.8 1.7 5.4 4.7" />
          <path d="M15.8 5.3a3.4 3.4 0 0 1 0 5.6M17.9 15.3c1.4.7 2.3 2 2.6 3.9" />
        </svg>
      ),
    },
    {
      id: "manage",
      label: t(lang, "navManage"),
      icon: (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="4" y="4" width="7" height="7" rx="2" />
          <rect x="13" y="4" width="7" height="7" rx="2" />
          <rect x="4" y="13" width="7" height="7" rx="2" />
          <rect x="13" y="13" width="7" height="7" rx="2" />
        </svg>
      ),
      count: taskCount,
    },
  ];

  return (
    <nav className="bottomnav" aria-label="Điều hướng chính">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className="navbtn"
          aria-selected={activeTab === tab.id ? "true" : "false"}
          onClick={() => {
            onChangeTab(tab.id);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          {tab.icon}
          {tab.label}
          {tab.badge && <span className="nav-badge">{tab.badge}</span>}
          {tab.count > 0 && (
            <span className="nav-count" aria-label={`${tab.count} việc chưa xong`}>
              {tab.count > 99 ? "99+" : tab.count}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}
