import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/lib/axios";
import { BottomSheet } from "@/components/BottomSheet";
import { EmptyState } from "@/components/EmptyState";
import {
  priorityScore,
  formatDueLabel,
  toDateStr,
  toLocalDateTimeStr,
  tzOffsetMinutes,
} from "@/lib/lifeData";
import { formatDayMonth } from "@/lib/utils";

const FILTERS = [
  { id: "today", label: "Hôm nay" },
  { id: "week", label: "Tuần này" },
  { id: "all", label: "Tất cả" },
];

const emptyForm = () => ({ title: "", dueAt: "", note: "" });

const SCORE_ITEMS = [
  { key: "impact", label: "Mức ảnh hưởng", weight: "50%" },
  { key: "urgency", label: "Độ khẩn cấp", weight: "30%" },
  { key: "fit", label: "Phù hợp mục tiêu", weight: "20%" },
];

export function TasksTab({ showToast, onTasksChanged }) {
  const [filter, setFilter] = useState("today");
  const [sortMode, setSortMode] = useState("priority");
  const [data, setData] = useState({ open: [], done: [], counts: { open: 0, overdue: 0 } });
  const [loading, setLoading] = useState(true);
  const [quickTitle, setQuickTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [scoring, setScoring] = useState(false);
  const [scores, setScores] = useState({ impact: 3, urgency: 3, fit: 3 });
  const [saving, setSaving] = useState(false);
  const reqSeqRef = useRef(0);

  const fetchTasks = useCallback(async () => {
    const seq = reqSeqRef.current + 1;
    reqSeqRef.current = seq;
    try {
      const res = await api.get("/life/tasks", {
        params: {
          filter,
          date: toDateStr(),
          now: toLocalDateTimeStr(),
          tz: tzOffsetMinutes(),
        },
      });
      if (seq !== reqSeqRef.current) return;
      setData(res.data);
    } catch (err) {
      if (seq !== reqSeqRef.current) return;
      showToast(err.response?.data?.message || "Không tải được danh sách việc");
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  }, [filter, showToast]);

  useEffect(() => {
    setLoading(true);
    fetchTasks();
  }, [fetchTasks]);

  const refresh = () => {
    fetchTasks();
    if (onTasksChanged) onTasksChanged();
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) {
      showToast("Nhập tên việc cần làm đã nha");
      return;
    }
    setAdding(true);
    try {
      await api.post("/life/tasks", { title });
      setQuickTitle("");
      showToast("Đã thêm việc mới");
      refresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không thêm được việc");
    } finally {
      setAdding(false);
    }
  };

  const openDetail = (task) => {
    setEditId(task?._id || "");
    setForm({
      title: task?.title || quickTitle.trim(),
      dueAt: task?.dueAt || "",
      note: task?.note || "",
    });
    const hasScores =
      Boolean(task) && ["impact", "urgency", "fit"].some((field) => task[field] != null);
    setScoring(hasScores);
    setScores({
      impact: task?.impact ?? 3,
      urgency: task?.urgency ?? 3,
      fit: task?.fit ?? 3,
    });
    setSheetOpen(true);
  };

  const saveDetail = async (e) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      showToast("Nhập tên việc cần làm đã nha");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title,
        dueAt: form.dueAt,
        note: form.note.trim(),
        ...(scoring
          ? scores
          : { impact: null, urgency: null, fit: null }),
      };
      if (editId) {
        await api.patch(`/life/tasks/${editId}`, payload);
      } else {
        await api.post("/life/tasks", payload);
      }
      setSheetOpen(false);
      setEditId("");
      setQuickTitle("");
      showToast(editId ? "Đã cập nhật việc" : "Đã thêm việc mới");
      refresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được việc");
    } finally {
      setSaving(false);
    }
  };

  const toggleDone = async (task) => {
    try {
      await api.patch(`/life/tasks/${task._id}`, { done: !task.done });
      refresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không cập nhật được việc");
    }
  };

  const removeTask = async (task) => {
    try {
      await api.delete(`/life/tasks/${task._id}`);
      showToast("Đã xoá việc");
      refresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không xoá được việc");
    }
  };

  const sorter = (list) => {
    const copy = [...list];
    if (sortMode === "due") {
      copy.sort((a, b) => {
        if (Boolean(a.dueAt) !== Boolean(b.dueAt)) return a.dueAt ? -1 : 1;
        return String(a.dueAt || "").localeCompare(String(b.dueAt || ""));
      });
      return copy;
    }
    copy.sort((a, b) => {
      const scoreA = typeof a.score === "number" ? a.score : -1;
      const scoreB = typeof b.score === "number" ? b.score : -1;
      if (scoreA !== scoreB) return scoreB - scoreA;
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      return String(a.dueAt || "").localeCompare(String(b.dueAt || ""));
    });
    return copy;
  };

  const overdueTasks = sorter(data.open.filter((task) => task.overdue));
  const upcomingTasks = sorter(data.open.filter((task) => !task.overdue));

  const renderTask = (task) => (
    <div className={`task-row${task.overdue ? " overdue" : ""}`} key={task._id}>
      <button
        type="button"
        className="check-circle"
        aria-pressed={task.done ? "true" : "false"}
        aria-label={task.done ? "Bỏ đánh dấu xong" : "Đánh dấu đã xong"}
        onClick={() => toggleDone(task)}
      />
      <div className="task-main">
        <strong>
          {task.title}
          {typeof task.score === "number" && (
            <span className="task-badge">{task.score.toFixed(1)}</span>
          )}
        </strong>
        <span className="meta">
          {formatDueLabel(task.dueAt, formatDayMonth)}
          {task.note ? ` · ${task.note}` : ""}
        </span>
      </div>
      <div className="task-actions">
        <button type="button" className="btn-subtle" onClick={() => openDetail(task)}>
          Sửa
        </button>
        <button type="button" className="icon-del-btn" onClick={() => removeTask(task)}>
          Xoá
        </button>
      </div>
    </div>
  );

  return (
    <div>
      <form className="quick-add" onSubmit={handleQuickAdd} noValidate>
        <input
          type="text"
          placeholder="Thêm việc mới…"
          aria-label="Tên việc mới"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
        />
        <button type="submit" className="btn" disabled={adding}>
          {adding ? "…" : "Thêm"}
        </button>
      </form>
      <button type="button" className="btn-link" onClick={() => openDetail(null)}>
        + Thêm chi tiết (hẹn giờ, ghi chú)
      </button>

      <div className="seg-tabs" role="tablist" aria-label="Lọc việc làm">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            className="seg-tab"
            aria-selected={filter === item.id ? "true" : "false"}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="sort-row">
        <span className="meta">Sắp xếp:</span>
        <button
          type="button"
          className="chip"
          aria-pressed={sortMode === "priority" ? "true" : "false"}
          onClick={() => setSortMode("priority")}
        >
          Điểm ưu tiên
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={sortMode === "due" ? "true" : "false"}
          onClick={() => setSortMode("due")}
        >
          Theo hạn
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Đang tải việc làm…</div>
      ) : data.open.length === 0 && data.done.length === 0 ? (
        <EmptyState
          icon="✅"
          title="Chưa có việc nào"
          hint="Nhập việc đầu tiên ở ô phía trên, việc quá hạn sẽ tự nằm ở nhóm “Chưa xong”."
        />
      ) : (
        <>
          {overdueTasks.length > 0 && (
            <>
              <div className="group-title">Chưa xong · {overdueTasks.length}</div>
              <section className="card task-card">{overdueTasks.map(renderTask)}</section>
            </>
          )}
          {upcomingTasks.length > 0 && (
            <>
              <div className="group-title">
                {filter === "today" ? "Hôm nay & sắp tới" : "Sắp tới"} ·{" "}
                {upcomingTasks.length}
              </div>
              <section className="card task-card">{upcomingTasks.map(renderTask)}</section>
            </>
          )}
          {data.done.length > 0 && (
            <>
              <div className="group-title">Đã xong · {data.done.length}</div>
              <section className="card task-card done">
                {data.done.map((task) => (
                  <div className="task-row" key={task._id}>
                    <button
                      type="button"
                      className="check-circle"
                      aria-pressed="true"
                      aria-label="Bỏ đánh dấu xong"
                      onClick={() => toggleDone(task)}
                    >
                      ✓
                    </button>
                    <div className="task-main">
                      <strong className="done-title">{task.title}</strong>
                      <span className="meta">
                        {formatDueLabel(task.dueAt, formatDayMonth)}
                      </span>
                    </div>
                    <div className="task-actions">
                      <button type="button" className="icon-del-btn" onClick={() => removeTask(task)}>
                        Xoá
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}
        </>
      )}

      {sheetOpen && (
        <BottomSheet
          title={editId ? "Sửa việc" : "Thêm việc"}
          onClose={() => {
            setSheetOpen(false);
            setEditId("");
          }}
        >
          <form className="mini-form" onSubmit={saveDetail} noValidate>
            <div className="full">
              <label htmlFor="t-title">Tên việc</label>
              <input
                id="t-title"
                type="text"
                placeholder="Ví dụ: Nộp báo cáo Java"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="full">
              <label htmlFor="t-due">Hẹn ngày giờ (tuỳ chọn)</label>
              <input
                id="t-due"
                type="datetime-local"
                value={form.dueAt}
                onChange={(e) => setForm({ ...form, dueAt: e.target.value })}
              />
            </div>
            <div className="full">
              <label htmlFor="t-note">Ghi chú (tuỳ chọn)</label>
              <input
                id="t-note"
                type="text"
                placeholder="Ví dụ: Làm phần API trước"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
            <div className="full score-box">
              <button
                type="button"
                className="score-toggle"
                aria-pressed={scoring ? "true" : "false"}
                onClick={() => setScoring((v) => !v)}
              >
                {scoring ? "Đang chấm điểm ưu tiên" : "Chấm điểm ưu tiên (không bắt buộc)"}
              </button>
              {scoring && (
                <div className="score-fields">
                  {SCORE_ITEMS.map((item) => (
                    <div className="score-row" key={item.key}>
                      <div className="score-row-head">
                        <span>
                          {item.label} <span className="meta">({item.weight})</span>
                        </span>
                        <strong>{scores[item.key]}</strong>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        step="1"
                        aria-label={item.label}
                        value={scores[item.key]}
                        onChange={(e) =>
                          setScores({ ...scores, [item.key]: Number(e.target.value) })
                        }
                      />
                    </div>
                  ))}
                  <p className="meta">
                    Điểm ưu tiên:{" "}
                    <strong>
                      {priorityScore(scores) !== null
                        ? priorityScore(scores).toFixed(1)
                        : "—"}
                    </strong>
                  </p>
                </div>
              )}
            </div>
            <div className="actions">
              <button type="submit" className="btn btn-block" disabled={saving}>
                {saving ? "Đang lưu…" : "Lưu việc"}
              </button>
            </div>
          </form>
        </BottomSheet>
      )}
    </div>
  );
}

