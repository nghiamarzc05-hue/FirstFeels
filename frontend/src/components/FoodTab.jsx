import { useCallback, useEffect, useState } from "react";
import api from "@/lib/axios";
import { BottomSheet } from "@/components/BottomSheet";
import { EmptyState } from "@/components/EmptyState";
import { MEAL_LABEL, defaultMealForHour, toDateStr } from "@/lib/lifeData";
import { currencySymbol, formatCurrency, formatDayMonth } from "@/lib/utils";

const pct = (value, total) =>
  total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

export function FoodTab({ showToast, currency = "JPY" }) {
  const sym = currencySymbol(currency);
  const fmt = (val) => formatCurrency(val, currency);
  const [date, setDate] = useState(() => toDateStr());
  const [formDate, setFormDate] = useState(() => toDateStr());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState("");
  const [saving, setSaving] = useState(false);
  const [goalForm, setGoalForm] = useState({ proteinGoal: "100", foodBudget: "1500" });
  const [editId, setEditId] = useState("");
  const [mealForm, setMealForm] = useState({
    meal: "sang",
    name: "",
    protein: "",
    price: "",
  });

  const fetchMeals = useCallback(async () => {
    try {
      const res = await api.get("/life/meals", { params: { date } });
      setData(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || "Không tải được dữ liệu ăn uống");
    } finally {
      setLoading(false);
    }
  }, [date, showToast]);

  useEffect(() => {
    fetchMeals();
  }, [fetchMeals]);

  const openGoals = () => {
    setGoalForm({
      proteinGoal: String(data?.settings.proteinGoal ?? 100),
      foodBudget: String(data?.settings.foodBudget ?? 1500),
    });
    setSheet("goals");
  };

  const openMeal = (meal) => {
    setEditId(meal?._id || "");
    setFormDate(meal?.date || date);
    setMealForm({
      meal: meal?.meal || defaultMealForHour(),
      name: meal?.name || "",
      protein: meal ? String(meal.protein) : "",
      price: meal ? String(meal.price) : "",
    });
    setSheet("meal");
  };

  const saveGoals = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/life/settings", {
        proteinGoal: Number(goalForm.proteinGoal),
        foodBudget: Number(goalForm.foodBudget),
      });
      setSheet("");
      showToast("Đã lưu mục tiêu ăn uống");
      fetchMeals();
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được mục tiêu");
    } finally {
      setSaving(false);
    }
  };

  const quickAdd = async (item) => {
    try {
      await api.post("/life/meals", {
        date,
        meal: defaultMealForHour(),
        name: item.name,
        protein: item.protein,
        price: item.price,
      });
      showToast(`Đã ghi ${item.name} · ${item.protein}g protein`);
      fetchMeals();
    } catch (err) {
      showToast(err.response?.data?.message || "Không ghi được bữa ăn");
    }
  };

  const saveMeal = async (e) => {
    e.preventDefault();
    const name = mealForm.name.trim();
    if (!name) {
      showToast("Nhập tên món ăn đã nha");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        date: formDate,
        meal: mealForm.meal,
        name,
        protein: Number(mealForm.protein || 0),
        price: Number(mealForm.price || 0),
      };
      if (editId) {
        await api.patch(`/life/meals/${editId}`, payload);
      } else {
        await api.post("/life/meals", payload);
      }
      setSheet("");
      setEditId("");
      showToast(editId ? "Đã cập nhật bữa ăn" : "Đã ghi bữa ăn");
      if (!editId && formDate !== date) {
        setDate(formDate);
      } else {
        fetchMeals();
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được bữa ăn");
    } finally {
      setSaving(false);
    }
  };

  const removeMeal = async (meal) => {
    try {
      await api.delete(`/life/meals/${meal._id}`);
      showToast("Đã xoá bữa ăn");
      fetchMeals();
    } catch (err) {
      showToast(err.response?.data?.message || "Không xoá được bữa ăn");
    }
  };

  if (loading) {
    return <div className="empty-state">Đang mở sổ ăn uống…</div>;
  }

  const summary = data?.summary || {
    protein: 0,
    proteinLeft: 0,
    proteinGoal: 100,
    spend: 0,
    budget: 1500,
    budgetLeft: 0,
  };
  const proteinPct = pct(summary.protein, summary.proteinGoal);
  const budgetPct = pct(summary.spend, summary.budget);

  return (
    <div>
      <section className="card" aria-label="Tiến trình ăn uống hôm nay">
        <div className="prog-head">
          <strong>Protein {summary.protein}/{summary.proteinGoal}g</strong>
          <button type="button" className="btn-subtle" onClick={openGoals}>
            Mục tiêu
          </button>
        </div>
        <div className="pv-bar" role="img" aria-label={`Đã ăn ${proteinPct}% mục tiêu protein`}>
          <div className="fill teal" style={{ width: `${proteinPct}%` }} />
        </div>
        <p className="meta" style={{ marginTop: 6 }}>
          {summary.proteinLeft > 0
            ? `Còn thiếu ${summary.proteinLeft}g protein hôm nay.`
            : "Đã đủ mục tiêu protein hôm nay!"}
        </p>
        <div className="prog-head" style={{ marginTop: 12 }}>
          <strong>
            {fmt(summary.spend)}/{fmt(summary.budget)}
          </strong>
          <span className="meta">còn {fmt(summary.budgetLeft)}</span>
        </div>
        <div className="pv-bar" role="img" aria-label={`Đã chi ${budgetPct}% ngân sách ăn`}>
          <div className="fill" style={{ width: `${budgetPct}%` }} />
        </div>
      </section>

      {data?.suggestions.length > 0 && (
        <section className="card suggest-card" aria-label="Gợi ý món bù protein">
          <div className="suggest-head">
            <strong>Gợi ý bù {summary.proteinLeft}g protein</strong>
            <span className="meta">trong {fmt(summary.budgetLeft)}</span>
          </div>
          {data.suggestions.map((item) => (
            <div className="suggest-row" key={item.name}>
              <div>
                <strong>{item.name}</strong>
                <span className="meta">
                  {item.protein}g · {fmt(item.price)}
                </span>
              </div>
              <button type="button" className="btn-subtle" onClick={() => quickAdd(item)}>
                + Ghi
              </button>
            </div>
          ))}
        </section>
      )}

      <div className="section-title">
        <h2>Món rẻ giàu đạm</h2>
        <span className="hint">Bấm để ghi bữa</span>
      </div>
      <div className="food-grid">
        {data?.catalog.map((item) => (
          <button
            type="button"
            className="food-chip"
            key={item.name}
            onClick={() => quickAdd(item)}
          >
            <strong>{item.name}</strong>
            <span>{item.protein}g</span>
            <span>{fmt(item.price)}</span>
          </button>
        ))}
      </div>

      <div className="section-title">
        <h2>Bữa hôm nay</h2>
        <button type="button" className="btn-subtle" onClick={() => openMeal(null)}>
          Ghi bữa khác
        </button>
      </div>
      {data?.meals.length ? (
        <section className="card">
          {data.meals.map((meal) => (
            <div className="tx-row" key={meal._id}>
              <div className="nm">
                <strong>{meal.name}</strong>
                <span>
                  {MEAL_LABEL[meal.meal]} · {meal.protein}g · {fmt(meal.price)}
                </span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" className="btn-subtle" onClick={() => openMeal(meal)}>
                  Sửa
                </button>
                <button type="button" className="icon-del-btn" onClick={() => removeMeal(meal)}>
                  Xoá
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : (
        <EmptyState
          icon="🍳"
          title="Hôm nay chưa ghi bữa nào"
          hint="Bấm một món gợi ý ở trên để ghi bữa trong một chạm."
        />
      )}

      {sheet === "goals" && (
        <BottomSheet title="Mục tiêu ăn uống" onClose={() => setSheet("")}>
          <form className="mini-form" onSubmit={saveGoals} noValidate>
            <div>
              <label htmlFor="f-goal">Protein mỗi ngày (g)</label>
              <input
                id="f-goal"
                type="number"
                min="0"
                max="500"
                inputMode="numeric"
                value={goalForm.proteinGoal}
                onChange={(e) => setGoalForm({ ...goalForm, proteinGoal: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="f-budget">Ngân sách mỗi ngày ({sym})</label>
              <input
                id="f-budget"
                type="number"
                min="0"
                max="100000"
                inputMode="numeric"
                value={goalForm.foodBudget}
                onChange={(e) => setGoalForm({ ...goalForm, foodBudget: e.target.value })}
              />
            </div>
            <div className="actions">
              <button type="submit" className="btn btn-block" disabled={saving}>
                {saving ? "Đang lưu…" : "Lưu mục tiêu"}
              </button>
            </div>
          </form>
        </BottomSheet>
      )}

      {sheet === "meal" && (
        <BottomSheet
          title={editId ? "Sửa bữa ăn" : "Ghi bữa ăn"}
          onClose={() => {
            setSheet("");
            setEditId("");
          }}
        >
          <form className="mini-form" onSubmit={saveMeal} noValidate>
            <div className="full">
              <label htmlFor="m-date">Ngày</label>
              <input
                id="m-date"
                type="date"
                value={formDate}
                onChange={(e) => e.target.value && setFormDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="m-meal">Bữa</label>
              <select
                id="m-meal"
                value={mealForm.meal}
                onChange={(e) => setMealForm({ ...mealForm, meal: e.target.value })}
              >
                {Object.entries(MEAL_LABEL).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-protein">Protein (g)</label>
              <input
                id="m-protein"
                type="number"
                min="0"
                max="300"
                step="0.1"
                inputMode="decimal"
                value={mealForm.protein}
                onChange={(e) => setMealForm({ ...mealForm, protein: e.target.value })}
              />
            </div>
            <div className="full">
              <label htmlFor="m-name">Tên món</label>
              <input
                id="m-name"
                type="text"
                placeholder="Ví dụ: Cơm gà"
                value={mealForm.name}
                onChange={(e) => setMealForm({ ...mealForm, name: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="m-price">Giá ({sym})</label>
              <input
                id="m-price"
                type="number"
                min="0"
                max="50000"
                inputMode="numeric"
                value={mealForm.price}
                onChange={(e) => setMealForm({ ...mealForm, price: e.target.value })}
              />
            </div>
            <div className="actions">
              <button type="submit" className="btn btn-block" disabled={saving}>
                {saving ? "Đang lưu…" : "Lưu bữa ăn"}
              </button>
            </div>
          </form>
        </BottomSheet>
      )}

      <p className="meta" style={{ textAlign: "center", marginTop: 14 }}>
        Đang xem {formatDayMonth(date)} · dữ liệu chỉ mình bạn thấy
      </p>
    </div>
  );
}
