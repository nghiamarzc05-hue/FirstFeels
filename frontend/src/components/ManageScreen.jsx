import { useEffect, useState } from "react";
import { HealthTab } from "@/components/HealthTab";
import { TasksTab } from "@/components/TasksTab";
import { FoodTab } from "@/components/FoodTab";

const TABS = [
  { id: "health", label: "Sức khoẻ" },
  { id: "tasks", label: "Việc làm" },
  { id: "food", label: "Ăn uống" },
];

export function ManageScreen({
  showToast,
  onTasksChanged,
  initialTab = "health",
  currency = "JPY",
}) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  return (
    <section aria-label="Mục Quản lý">
      <div className="greeting">
        <h1>Quản lý</h1>
        <p>Sức khoẻ, việc làm và ăn uống — chỉ mình bạn thấy.</p>
      </div>

      <div className="seg-tabs" role="tablist" aria-label="Chọn mảng quản lý">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            className="seg-tab"
            aria-selected={tab === item.id ? "true" : "false"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "health" && <HealthTab showToast={showToast} />}
      {tab === "tasks" && (
        <TasksTab showToast={showToast} onTasksChanged={onTasksChanged} />
      )}
      {tab === "food" && <FoodTab showToast={showToast} currency={currency} />}
    </section>
  );
}
