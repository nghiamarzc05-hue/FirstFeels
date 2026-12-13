import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/lib/axios";
import { BottomSheet } from "@/components/BottomSheet";
import { EmptyState } from "@/components/EmptyState";
import { SPORTS, toDateStr } from "@/lib/lifeData";
import { formatDayMonth } from "@/lib/utils";

const maxOf = (list, min = 1) => Math.max(min, ...list);

export function HealthTab({ showToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState("");
  const [saving, setSaving] = useState(false);
  const [quickBusy, setQuickBusy] = useState(false);
  const [fabHidden, setFabHidden] = useState(false);
  const fabRef = useRef(null);

  const [workoutId, setWorkoutId] = useState("");
  const [wType, setWType] = useState(SPORTS[0]);
  const [wCustom, setWCustom] = useState("");
  const [wDate, setWDate] = useState(() => toDateStr());
  const [wMinutes, setWMinutes] = useState("40");
  const [wNote, setWNote] = useState("");

  const [sleepId, setSleepId] = useState("");
  const [sDate, setSDate] = useState(() => toDateStr());
  const [sHours, setSHours] = useState("7");

  const [weightId, setWeightId] = useState("");
  const [gDate, setGDate] = useState(() => toDateStr());
  const [gKg, setGKg] = useState("60");

  const fetchHealth = useCallback(async () => {
    try {
      const res = await api.get("/life/health", {
        params: { date: toDateStr() },
      });
      setData(res.data);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Không tải được dữ liệu sức khoẻ"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  // Ẩn nút nổi khi nó chồng lên nút thao tác (Sửa/Xoá…) để không che nút nào
  useEffect(() => {
    let frame = 0;
    const update = () => {
      const fab = fabRef.current;
      if (!fab || sheet) return;
      const rect = fab.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const radius = rect.width / 2;
      const covered = Array.from(
        document.querySelectorAll(".card button, .tx-row button")
      ).some((btn) => {
        if (btn === fab) return false;
        const r = btn.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        if (r.bottom < 0 || r.top > window.innerHeight) return false;
        const dx = Math.max(r.left - cx, 0, cx - r.right);
        const dy = Math.max(r.top - cy, 0, cy - r.bottom);
        return dx * dx + dy * dy <= radius * radius;
      });
      setFabHidden(covered);
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [data, sheet]);

  const openWorkout = (workout) => {
    if (workout) {
      setWorkoutId(workout._id);
      setWCustom(SPORTS.includes(workout.type) ? "" : workout.type);
      setWType(SPORTS.includes(workout.type) ? workout.type : SPORTS[0]);
      setWDate(workout.date);
      setWMinutes(String(workout.minutes));
      setWNote(workout.note || "");
    } else {
      setWorkoutId("");
      setWCustom("");
      setWType(SPORTS[0]);
      setWDate(toDateStr());
      setWMinutes("40");
      setWNote("");
    }
    setSheet("workout");
  };

  const openSleep = (sleep) => {
    setSleepId(sleep?._id || "");
    setSDate(sleep?.date || toDateStr());
    setSHours(sleep ? String(sleep.hours) : "7");
    setSheet("sleep");
  };

  const openWeight = (weight) => {
    setWeightId(weight?._id || "");
    setGDate(weight?.date || toDateStr());
    setGKg(weight ? String(weight.kg) : "60");
    setSheet("weight");
  };

  const handleQuick = async () => {
    setQuickBusy(true);
    try {
      const res = await api.post("/life/health/quick", { date: toDateStr() });
      showToast(
        `Đã ghi ${res.data.workout.type} ${res.data.workout.minutes} phút`
      );
      fetchHealth();
    } catch (err) {
      showToast(err.response?.data?.message || "Không ghi được buổi tập");
    } finally {
      setQuickBusy(false);
    }
  };

  const saveWorkout = async (e) => {
    e.preventDefault();
    const type = wCustom.trim() || wType;
    const minutes = Math.round(Number(wMinutes));
    if (!type) {
      showToast("Chọn loại thể thao hoặc nhập loại khác nha");
      return;
    }
    if (!Number.isFinite(minutes) || minutes <= 0) {
      showToast("Thời lượng phải lớn hơn 0 phút");
      return;
    }
    setSaving(true);
    try {
      const payload = { type, date: wDate, minutes, note: wNote.trim() };
      if (workoutId) {
        await api.patch(`/life/health/workouts/${workoutId}`, payload);
      } else {
        await api.post("/life/health/workouts", payload);
      }
      setSheet("");
      showToast(workoutId ? "Đã cập nhật buổi tập" : "Đã ghi buổi tập");
      fetchHealth();
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được buổi tập");
    } finally {
      setSaving(false);
    }
  };

  const saveSleep = async (e) => {
    e.preventDefault();
    const hours = Number(sHours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      showToast("Số giờ ngủ phải trong khoảng 0.1 đến 24");
      return;
    }
    setSaving(true);
    try {
      const payload = { date: sDate, hours };
      if (sleepId) {
        await api.patch(`/life/health/sleeps/${sleepId}`, payload);
      } else {
        await api.post("/life/health/sleeps", payload);
      }
      setSheet("");
      showToast("Đã lưu giấc ngủ");
      fetchHealth();
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được giấc ngủ");
    } finally {
      setSaving(false);
    }
  };

  const saveWeight = async (e) => {
    e.preventDefault();
    const kg = Number(gKg);
    if (!Number.isFinite(kg) || kg < 20 || kg > 300) {
      showToast("Cân nặng phải trong khoảng 20 đến 300 kg");
      return;
    }
    setSaving(true);
    try {
      const payload = { date: gDate, kg };
      if (weightId) {
        await api.patch(`/life/health/weights/${weightId}`, payload);
      } else {
        await api.post("/life/health/weights", payload);
      }
      setSheet("");
      showToast("Đã lưu cân nặng");
      fetchHealth();
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được cân nặng");
    } finally {
      setSaving(false);
    }
  };

  const removeRecord = async (kind, id) => {
    try {
      await api.delete(`/life/health/${kind}/${id}`);
      showToast("Đã xoá");
      fetchHealth();
    } catch (err) {
      showToast(err.response?.data?.message || "Không xoá được");
    }
  };

  if (loading) {
    return <div className="empty-state">Đang mở sổ sức khoẻ…</div>;
  }

  const days = data?.days || [];
  const maxMinutes = maxOf(days.map((d) => d.minutes), 20);
  const maxHours = maxOf(days.map((d) => d.hours), 8);
  const week = data?.week || { workouts: 0, minutes: 0, sleepAvg: 0 };

  return (
    <div>
      <div className="money-summary">
        <div className="money-box">
          <div className="k">Buổi tập tuần</div>
          <div className="v">{week.workouts}</div>
        </div>
        <div className="money-box">
          <div className="k">Tổng phút</div>
          <div className="v">{week.minutes}</div>
        </div>
        <div className="money-box">
          <div className="k">Ngủ TB</div>
          <div className="v">{week.sleepAvg || 0}h</div>
        </div>
      </div>
      <p className="meta" style={{ marginTop: 8 }}>
        {week.weight
          ? `Cân nặng mới nhất: ${week.weight.kg} kg (${formatDayMonth(week.weight.date)})`
          : "Chưa có dữ liệu cân nặng."}
      </p>

      <section className="card" aria-label="Biểu đồ tập luyện 7 ngày">
        <div className="chart-cap">Phút tập 7 ngày</div>
        <div className="week-bars" role="img" aria-label="Biểu đồ phút tập 7 ngày">
          {days.map((day) => (
            <div className="bar-col" key={day.date}>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ height: `${Math.round((day.minutes / maxMinutes) * 100)}%` }}
                />
              </div>
              <span className="bar-lbl">{day.label}</span>
            </div>
          ))}
        </div>
        <div className="chart-cap" style={{ marginTop: 14 }}>
          Giờ ngủ 7 ngày
        </div>
        <div className="week-bars sleep" role="img" aria-label="Biểu đồ giấc ngủ 7 ngày">
          {days.map((day) => (
            <div className="bar-col" key={day.date}>
              <div className="bar-track">
                <div
                  className="bar-fill sleep"
                  style={{ height: `${Math.round((day.hours / maxHours) * 100)}%` }}
                />
              </div>
              <span className="bar-lbl">{day.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="section-title">
        <h2>Ghi nhanh</h2>
      </div>
      <div className="quick-actions">
        <button type="button" className="btn-ghost" onClick={() => openWorkout(null)}>
          Nhập chi tiết
        </button>
        <button type="button" className="btn-subtle" onClick={() => openSleep(null)}>
          Ghi giấc ngủ
        </button>
        <button type="button" className="btn-subtle" onClick={() => openWeight(null)}>
          Ghi cân nặng
        </button>
      </div>

      <div className="section-title">
        <h2>Buổi tập gần đây</h2>
        <span className="hint">{data?.workouts.length || 0}</span>
      </div>
      {data?.workouts.length ? (
        data.workouts.map((workout) => (
          <article className="card feed-card" key={workout._id}>
            <div className="feed-head">
              <strong>{workout.type}</strong>
              <span className="feed-mins">{workout.minutes} phút</span>
            </div>
            <p className="meta">
              {formatDayMonth(workout.date)}
              {workout.note ? ` · ${workout.note}` : ""}
            </p>
            <div className="feed-actions">
              <button type="button" className="btn-subtle" onClick={() => openWorkout(workout)}>
                Sửa
              </button>
              <button
                type="button"
                className="icon-del-btn"
                onClick={() => removeRecord("workouts", workout._id)}
              >
                Xoá
              </button>
            </div>
          </article>
        ))
      ) : (
        <EmptyState
          icon="🏃"
          title="Chưa có buổi tập nào"
          hint="Bấm nút tròn “Tập xong” sau buổi tập đầu tiên để bắt đầu tuần mới."
        />
      )}

      {(data?.sleeps.length > 0 || data?.weights.length > 0) && (
        <>
          <div className="section-title">
            <h2>Giấc ngủ & cân nặng</h2>
          </div>
          <section className="card">
            {data?.sleeps.map((sleep) => (
              <div className="tx-row" key={sleep._id}>
                <div className="nm">
                  <strong>{sleep.hours} giờ ngủ</strong>
                  <span>{formatDayMonth(sleep.date)}</span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn-subtle" onClick={() => openSleep(sleep)}>
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="icon-del-btn"
                    onClick={() => removeRecord("sleeps", sleep._id)}
                  >
                    Xoá
                  </button>
                </div>
              </div>
            ))}
            {data?.weights.map((weight) => (
              <div className="tx-row" key={weight._id}>
                <div className="nm">
                  <strong>{weight.kg} kg</strong>
                  <span>{formatDayMonth(weight.date)}</span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn-subtle" onClick={() => openWeight(weight)}>
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="icon-del-btn"
                    onClick={() => removeRecord("weights", weight._id)}
                  >
                    Xoá
                  </button>
                </div>
              </div>
            ))}
          </section>
        </>
      )}

      <button
        ref={fabRef}
        type="button"
        className={`fab${fabHidden ? " is-hidden" : ""}`}
        onClick={handleQuick}
        disabled={quickBusy}
        tabIndex={fabHidden ? -1 : 0}
        aria-hidden={fabHidden ? "true" : "false"}
        aria-label="Tập xong, ghi nhanh buổi tập"
      >
        {quickBusy ? "…" : "Tập xong"}
      </button>

      <div className="tab-tail" aria-hidden="true" />

      {sheet === "workout" && (
        <BottomSheet
          title={workoutId ? "Sửa buổi tập" : "Ghi buổi tập"}
          onClose={() => setSheet("")}
        >
          <form className="mini-form" onSubmit={saveWorkout} noValidate>
            <div className="full">
              <label>Loại thể thao</label>
              <div className="chips">
                {SPORTS.map((sport) => (
                  <button
                    key={sport}
                    type="button"
                    className="chip"
                    aria-pressed={!wCustom && wType === sport}
                    onClick={() => {
                      setWType(sport);
                      setWCustom("");
                    }}
                  >
                    {sport}
                  </button>
                ))}
              </div>
            </div>
            <div className="full">
              <label htmlFor="w-custom">Hoặc tự nhập loại khác</label>
              <input
                id="w-custom"
                type="text"
                placeholder="Ví dụ: Bóng rổ, leo núi…"
                value={wCustom}
                onChange={(e) => setWCustom(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="w-date">Ngày</label>
              <input
                id="w-date"
                type="date"
                value={wDate}
                onChange={(e) => setWDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="w-minutes">Thời lượng (phút)</label>
              <input
                id="w-minutes"
                type="number"
                min="1"
                max="600"
                inputMode="numeric"
                value={wMinutes}
                onChange={(e) => setWMinutes(e.target.value)}
              />
            </div>
            <div className="full">
              <label htmlFor="w-note">Ghi chú (tuỳ chọn)</label>
              <input
                id="w-note"
                type="text"
                placeholder="Ví dụ: Chạy 5km, cảm thấy khoẻ"
                value={wNote}
                onChange={(e) => setWNote(e.target.value)}
              />
            </div>
            <div className="actions">
              <button type="submit" className="btn btn-block" disabled={saving}>
                {saving ? "Đang lưu…" : "Lưu buổi tập"}
              </button>
            </div>
          </form>
        </BottomSheet>
      )}

      {sheet === "sleep" && (
        <BottomSheet
          title={sleepId ? "Sửa giấc ngủ" : "Ghi giấc ngủ"}
          onClose={() => setSheet("")}
        >
          <form className="mini-form" onSubmit={saveSleep} noValidate>
            <div>
              <label htmlFor="s-date">Ngày</label>
              <input
                id="s-date"
                type="date"
                value={sDate}
                onChange={(e) => setSDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="s-hours">Số giờ</label>
              <input
                id="s-hours"
                type="number"
                min="0.1"
                max="24"
                step="0.5"
                inputMode="decimal"
                value={sHours}
                onChange={(e) => setSHours(e.target.value)}
              />
            </div>
            <div className="actions">
              <button type="submit" className="btn btn-block" disabled={saving}>
                {saving ? "Đang lưu…" : "Lưu giấc ngủ"}
              </button>
            </div>
          </form>
        </BottomSheet>
      )}

      {sheet === "weight" && (
        <BottomSheet
          title={weightId ? "Sửa cân nặng" : "Ghi cân nặng"}
          onClose={() => setSheet("")}
        >
          <form className="mini-form" onSubmit={saveWeight} noValidate>
            <div>
              <label htmlFor="g-date">Ngày</label>
              <input
                id="g-date"
                type="date"
                value={gDate}
                onChange={(e) => setGDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="g-kg">Cân nặng (kg)</label>
              <input
                id="g-kg"
                type="number"
                min="20"
                max="300"
                step="0.1"
                inputMode="decimal"
                value={gKg}
                onChange={(e) => setGKg(e.target.value)}
              />
            </div>
            <div className="actions">
              <button type="submit" className="btn btn-block" disabled={saving}>
                {saving ? "Đang lưu…" : "Lưu cân nặng"}
              </button>
            </div>
          </form>
        </BottomSheet>
      )}
    </div>
  );
}

