import { useCallback, useEffect, useState } from "react";
import api from "@/lib/axios";
import { toDateStr, toLocalDateTimeStr, tzOffsetMinutes } from "@/lib/lifeData";
import {
  formatCurrency,
  formatRelativeTime,
  formatVietnameseToday,
  greetingByHour,
} from "@/lib/utils";

const pct = (value, total) =>
  total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

const maxOf = (list, min = 1) => Math.max(min, ...list);

export function DashboardScreen({ user, showToast, onNavigate, currency = "JPY" }) {
  const fmt = (val) => formatCurrency(val, currency);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/dashboard", {
        params: {
          date: toDateStr(),
          month: toDateStr().slice(0, 7),
          now: toLocalDateTimeStr(),
          tz: tzOffsetMinutes(),
        },
      });
      setData(res.data);
    } catch (err) {
      const msg =
        err.response?.data?.message || "Không tải được trang tổng quan";
      setLoadError(msg);
      showToast(msg);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const tasks = data?.tasks || { openCount: 0, overdueCount: 0, top: null };
  const health = data?.health || { workouts: 0, minutes: 0, sleepAvg: 0, days: [] };
  const food = data?.food || { protein: 0, proteinGoal: 100, spend: 0, budget: 1500 };
  const money = data?.money || { month: "", totalIncome: 0, totalExpense: 0 };
  const feeling = data?.feeling || null;
  const maxMinutes = maxOf((health.days || []).map((day) => day.minutes), 30);

  return (
    <section aria-label="Trang tổng quan">
      <div className="dash-head">
        <div className="greeting">
          <h1>
            {greetingByHour()}, {user?.displayName || "bạn"}
          </h1>
          <p>{formatVietnameseToday()}</p>
        </div>
        <button
          type="button"
          className="dash-chip"
          onClick={() => onNavigate("share")}
        >
          Chia sẻ
        </button>
      </div>

      {loading ? (
        <div
          className="home-stack"
          role="status"
          aria-busy="true"
          aria-label="Đang tải dữ liệu tổng quan"
        >
          {["Việc hôm nay", "Sức khoẻ tuần", "Ăn uống hôm nay", "Cảm xúc gần nhất", "Chi tiêu tháng"].map(
            (label) => (
              <div className="home-card loading-skeleton" key={label}>
                <div className="home-head">
                  <span className="home-k">{label}</span>
                  <span className="meta">Đang tải…</span>
                </div>
                <div className="loading-line lg" />
                <div className="loading-line sm" />
              </div>
            )
          )}
        </div>
      ) : loadError && !data ? (
        <div className="card empty-state" style={{ marginTop: 14 }}>
          <p style={{ margin: "0 0 10px" }}>{loadError}</p>
          <button type="button" className="btn-subtle" onClick={fetchDashboard}>
            Thử tải lại
          </button>
        </div>
      ) : (
        <div className="home-stack">
          <button
            type="button"
            className="home-card"
            onClick={() => onNavigate("manage", "tasks")}
          >
            <div className="home-head">
              <span className="home-k">Việc hôm nay</span>
              <span className="home-more">Xem →</span>
            </div>
            <div className="home-main">
              <span className="home-num">{tasks.openCount}</span>
              <span className="home-unit">việc chưa xong</span>
            </div>
            {tasks.top ? (
              <p className="home-line">
                <span className="home-strong">{tasks.top.title}</span>
                {typeof tasks.top.score === "number" && (
                  <span className="task-badge">{tasks.top.score.toFixed(1)}</span>
                )}
              </p>
            ) : (
              <p className="home-line muted">
                Chưa có việc nào — thêm một việc nhỏ để bắt đầu ngày mới.
              </p>
            )}
            {tasks.overdueCount > 0 && (
              <p className="home-line warn">
                {tasks.overdueCount} việc quá hạn đang chờ bạn xử lý.
              </p>
            )}
          </button>

          <button
            type="button"
            className="home-card"
            onClick={() => onNavigate("manage", "health")}
          >
            <div className="home-head">
              <span className="home-k">Sức khoẻ tuần</span>
              <span className="home-more">Xem →</span>
            </div>
            <div className="home-row">
              <div>
                <span className="home-num">{health.workouts}</span>
                <span className="home-unit">buổi tập</span>
              </div>
              <div>
                <span className="home-num">
                  {health.sleepAvg > 0 ? health.sleepAvg : "—"}
                </span>
                <span className="home-unit">giờ ngủ TB</span>
              </div>
              <div>
                <span className="home-num">{health.minutes}</span>
                <span className="home-unit">phút</span>
              </div>
            </div>
            <div className="home-bars" aria-hidden="true">
              {(health.days || []).map((day) => (
                <div className="home-bar" key={day.date}>
                  <span
                    style={{ height: `${Math.max(4, pct(day.minutes, maxMinutes))}%` }}
                  />
                </div>
              ))}
            </div>
            {health.workouts === 0 && (
              <p className="home-line muted">
                Tuần này chưa có buổi tập nào — bấm “Tập xong” sau buổi tiếp theo nhé.
              </p>
            )}
          </button>

          <button
            type="button"
            className="home-card"
            onClick={() => onNavigate("manage", "food")}
          >
            <div className="home-head">
              <span className="home-k">Ăn uống hôm nay</span>
              <span className="home-more">Xem →</span>
            </div>
            <p className="home-line">
              <strong>
                {food.protein}/{food.proteinGoal}g protein
              </strong>
              {food.protein < food.proteinGoal && (
                <span className="meta">
                  còn thiếu {Math.max(0, Math.round((food.proteinGoal - food.protein) * 10) / 10)}g
                </span>
              )}
            </p>
            <div className="pv-bar" role="img" aria-label="Tiến trình protein hôm nay">
              <div
                className="fill teal"
                style={{ width: `${pct(food.protein, food.proteinGoal)}%` }}
              />
            </div>
            <p className="home-line">
              Đã chi <strong>{fmt(food.spend)}</strong>
              <span className="meta">/ {fmt(food.budget)} ngân sách</span>
            </p>
          </button>

          <button
            type="button"
            className="home-card"
            onClick={() => onNavigate("feelings")}
          >
            <div className="home-head">
              <span className="home-k">Cảm xúc gần nhất</span>
              <span className="home-more">Xem →</span>
            </div>
            {feeling ? (
              <>
                <p className="home-line">
                  <span className="home-strong">{feeling.title}</span>
                </p>
                <p className="home-line muted">
                  {feeling.topic ? `${feeling.topic} · ` : ""}
                  {formatRelativeTime(feeling.createdAt)}
                </p>
              </>
            ) : (
              <p className="home-line muted">
                Chưa ghi cảm xúc nào — lần đầu sắp tới sẽ được giữ lại ở đây.
              </p>
            )}
          </button>

          <button
            type="button"
            className="home-card"
            onClick={() => onNavigate("money")}
          >
            <div className="home-head">
              <span className="home-k">Chi tiêu tháng {money.month}</span>
              <span className="home-more">Xem →</span>
            </div>
            <div className="home-main">
              <span className="home-num">{fmt(money.totalExpense)}</span>
              <span className="home-unit">đã chi</span>
            </div>
            <p className="home-line muted">
              Thu vào {fmt(money.totalIncome)} · còn lại{" "}
              {fmt(money.totalIncome - money.totalExpense)}
            </p>
          </button>
        </div>
      )}
    </section>
  );
}
