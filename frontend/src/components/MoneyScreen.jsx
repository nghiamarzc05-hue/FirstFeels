import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/lib/axios";
import { t } from "@/lib/i18n";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  CATEGORY_COLORS,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from "@/lib/constants";
import {
  currencySymbol,
  formatCurrency,
  formatDayMonth,
  toLocalDateString,
} from "@/lib/utils";

export function MoneyScreen({
  showToast,
  lang = "vi",
  currency = "JPY",
  onChangeCurrency,
}) {
  const sym = currencySymbol(currency);
  const fmt = (val) => formatCurrency(val, currency);

  const handleCurrencySelect = async (nextCurrency) => {
    const previousCurrency = currency;
    if (onChangeCurrency) onChangeCurrency(nextCurrency);
    try {
      await api.patch("/auth/me", { preferences: { currency: nextCurrency } });
      showToast(
        `Đã chuyển đơn vị tiền tệ sang ${CURRENCIES[nextCurrency]?.label || nextCurrency}`
      );
    } catch (err) {
      if (onChangeCurrency) onChangeCurrency(previousCurrency);
      console.error("[ui] Không lưu được đơn vị tiền tệ:", err?.message || err);
      showToast(
        err.response?.data?.message ||
          "Chưa lưu được đơn vị tiền tệ, đã giữ đơn vị cũ"
      );
    }
  };
  const today = new Date();
  const defaultMonth = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}`;

  const [month, setMonth] = useState(defaultMonth);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
  });
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [recurringCosts, setRecurringCosts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingItem, setDeletingItem] = useState(false);

  // Add transaction form
  const [txNote, setTxNote] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txType, setTxType] = useState("chi");
  const [txCategory, setTxCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [txDate, setTxDate] = useState(() => toLocalDateString());
  const [savingTx, setSavingTx] = useState(false);

  // Add recurring cost form
  const [showRecurringForm, setShowRecurringForm] = useState(false);
  const [rcName, setRcName] = useState("");
  const [rcAmount, setRcAmount] = useState("");
  const [rcType, setRcType] = useState("chi");
  const [rcDay, setRcDay] = useState("25");
  const [rcCategory, setRcCategory] = useState("Nhà ở");
  const [rcNote, setRcNote] = useState("");
  const [savingRc, setSavingRc] = useState(false);

  const reqSeqRef = useRef(0);

  const fetchMoney = useCallback(async () => {
    const seq = reqSeqRef.current + 1;
    reqSeqRef.current = seq;
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/money", { params: { month } });
      if (seq !== reqSeqRef.current) return;
      setSummary(
        res.data.summary || { totalIncome: 0, totalExpense: 0, balance: 0 }
      );
      setCategoryBreakdown(res.data.categoryBreakdown || []);
      setRecurringCosts(res.data.recurringCosts || []);
      setTransactions(res.data.transactions || []);
    } catch (err) {
      if (seq !== reqSeqRef.current) return;
      const msg =
        err.response?.data?.message || "Không tải được dữ liệu chi tiêu";
      setLoadError(msg);
      showToast(msg);
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  }, [month, showToast]);

  useEffect(() => {
    fetchMoney();
  }, [fetchMoney]);

  const handleTypeChange = (nextType) => {
    setTxType(nextType);
    setTxCategory(
      nextType === "thu" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
    );
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    const amt = Math.round(Number(txAmount));
    if (!txNote.trim() || !amt || amt <= 0) {
      showToast(`Nhập nội dung và số tiền (${sym}) hợp lệ nha`);
      return;
    }

    setSavingTx(true);
    try {
      await api.post("/money/transactions", {
        note: txNote.trim(),
        amount: amt,
        type: txType,
        category: txCategory,
        date: txDate,
      });

      const txMonth = txDate.slice(0, 7);
      if (txMonth && txMonth !== month) {
        setMonth(txMonth);
      } else {
        fetchMoney();
      }

      setTxNote("");
      setTxAmount("");
      showToast(
        txType === "thu"
          ? `Đã cộng +${fmt(amt)} vào khoản thu`
          : `Đã ghi khoản chi −${fmt(amt)}`
      );
    } catch (err) {
      showToast(err.response?.data?.message || "Không thêm được giao dịch");
    } finally {
      setSavingTx(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeletingItem(true);
    try {
      if (pendingDelete.kind === "rc") {
        await api.delete(`/money/recurring/${pendingDelete.id}`);
        showToast("Đã xoá khoản cố định");
      } else {
        await api.delete(`/money/transactions/${pendingDelete.id}`);
        showToast("Đã xoá giao dịch");
      }
      setPendingDelete(null);
      fetchMoney();
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          (pendingDelete.kind === "rc"
            ? "Không xoá được khoản cố định"
            : "Không xoá được giao dịch")
      );
    } finally {
      setDeletingItem(false);
    }
  };

  const handleAddRecurring = async (e) => {
    e.preventDefault();
    const amt = Math.round(Number(rcAmount));
    if (!rcName.trim() || !amt || amt <= 0) {
      showToast(`Nhập tên khoản cố định và số tiền (${sym}) hợp lệ nha`);
      return;
    }

    setSavingRc(true);
    try {
      await api.post("/money/recurring", {
        name: rcName.trim(),
        amount: amt,
        type: rcType,
        dayOfMonth: Number(rcDay) || 1,
        category: rcCategory,
        note: rcNote.trim(),
      });
      setRcName("");
      setRcAmount("");
      setRcNote("");
      setShowRecurringForm(false);
      showToast("Đã lưu khoản cố định hằng tháng");
      fetchMoney();
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được khoản cố định");
    } finally {
      setSavingRc(false);
    }
  };

  const [yearNum, monthNum] = month.split("-").map(Number);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  const isCurrentMonth = month === defaultMonth;
  const daysLeft = isCurrentMonth
    ? Math.max(0, daysInMonth - today.getDate())
    : 0;

  const spentPct =
    summary.totalIncome > 0
      ? Math.min(100, Math.round((summary.totalExpense / summary.totalIncome) * 100))
      : summary.totalExpense > 0
      ? 100
      : 0;

  const maxCatAmount = Math.max(
    1,
    ...categoryBreakdown.map((c) => c.amount || 0)
  );

  return (
    <section aria-label="Mục Quản lí chi tiêu">
      <div
        className="greeting"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1>{t(lang, "moneyTitle")}</h1>
          <p>
            {monthNum}/{yearNum} ({sym})
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <select
            aria-label="Đơn vị tiền tệ"
            value={currency}
            onChange={(e) => handleCurrencySelect(e.target.value)}
            style={{
              border: "1px solid var(--line)",
              borderRadius: 10,
              background: "var(--surface)",
              padding: "6px 10px",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.symbol} {c.code}
              </option>
            ))}
          </select>
          <input
            type="month"
            aria-label="Chọn tháng xem tổng kết"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            style={{
              border: "1px solid var(--line)",
              borderRadius: 10,
              background: "var(--surface)",
              padding: "6px 10px",
              fontSize: 13,
              fontWeight: 600,
            }}
          />
        </div>
      </div>

      {/* Banner riêng tư tuyệt đối */}
      <div className="lock-banner" role="note">
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        >
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        <div>
          <strong>{t(lang, "moneyBannerTitle")}</strong>
          <span>{t(lang, "moneyBannerSub")}</span>
        </div>
      </div>

      {/* Tổng kết tháng */}
      <div className="money-summary" aria-busy={loading ? "true" : "false"}>
        <div className="money-box">
          <div className="k">
            {t(lang, "moneyIncome")} {monthNum}
          </div>
          <div className="v in">{loading ? "…" : fmt(summary.totalIncome)}</div>
        </div>
        <div className="money-box">
          <div className="k">
            {t(lang, "moneyExpense")} {monthNum}
          </div>
          <div className="v out">{loading ? "…" : fmt(summary.totalExpense)}</div>
        </div>
        <div className="money-box">
          <div className="k">{t(lang, "moneyBalance")}</div>
          <div
            className="v"
            style={{
              color:
                !loading && summary.balance < 0
                  ? "var(--accent-ink)"
                  : "var(--ink)",
            }}
          >
            {loading
              ? "…"
              : summary.balance < 0
              ? `−${fmt(Math.abs(summary.balance))}`
              : fmt(summary.balance)}
          </div>
        </div>
      </div>

      <div
        className="budget-bar"
        role="img"
        aria-label={
          loading
            ? "Đang tải tiến độ chi tiêu"
            : `Đã chi khoảng ${spentPct}% tổng thu tháng này`
        }
      >
        <div className="fill" style={{ width: `${loading ? 0 : spentPct}%` }} />
      </div>
      <p className="meta" style={{ marginTop: 6 }}>
        {loading
          ? "Đang tải tổng kết chi tiêu…"
          : summary.totalIncome > 0
          ? `Đã chi ${spentPct}% tổng thu${
              isCurrentMonth
                ? ` — còn ${daysLeft} ngày nữa mới hết tháng, giữ nhịp này nhé.`
                : "."
            }`
          : summary.totalExpense > 0
          ? `Tháng này đã ghi ${fmt(
              summary.totalExpense
            )} tiền chi (chưa ghi khoản thu).`
          : "Chưa có dữ liệu thu/chi trong tháng này."}
      </p>

      {/* Chi theo danh mục */}
      <div className="section-title">
        <h2>{t(lang, "moneyByCat")}</h2>
        <span className="hint">
          {monthNum}/{yearNum}
        </span>
      </div>
      <section className="card" aria-label="Chi tiêu theo danh mục">
        {loading ? (
          <div className="empty-state">Đang tính toán…</div>
        ) : categoryBreakdown.length === 0 ? (
          <div className="empty-state">
            Chưa có khoản chi nào trong tháng {monthNum}/{yearNum}.
          </div>
        ) : (
          categoryBreakdown.map((item) => {
            const pct = Math.round((item.amount / maxCatAmount) * 100);
            const barColor =
              CATEGORY_COLORS[item.category] || "var(--accent)";
            return (
              <div className="cat-row" key={item.category}>
                <span>{item.category}</span>
                <div className="cat-bar">
                  <div
                    className="fill"
                    style={{ width: `${pct}%`, background: barColor }}
                  />
                </div>
                <span className="amt">{fmt(item.amount)}</span>
              </div>
            );
          })
        )}
      </section>

      {/* Khoản cố định hằng tháng */}
      <div className="section-title">
        <h2>{t(lang, "moneyFixed")}</h2>
        <button
          type="button"
          className="btn-subtle"
          onClick={() => setShowRecurringForm((v) => !v)}
        >
          {showRecurringForm ? t(lang, "close") : t(lang, "moneyAddFixed")}
        </button>
      </div>
      <section
        className="card"
        aria-label="Các khoản cố định lặp lại hằng tháng"
      >
        {showRecurringForm && (
          <form
            className="mini-form"
            onSubmit={handleAddRecurring}
            style={{
              paddingBottom: 14,
              marginBottom: 12,
              borderBottom: "1px solid var(--line)",
            }}
          >
            <div className="full">
              <label htmlFor="rc-name">Tên khoản cố định</label>
              <input
                id="rc-name"
                type="text"
                placeholder="Ví dụ: Tiền nhà KTX, Điện thoại Docomo…"
                value={rcName}
                onChange={(e) => setRcName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="rc-amount">Số tiền ({sym})</label>
              <input
                id="rc-amount"
                type="number"
                min="1"
                step="1"
                placeholder="45000"
                inputMode="numeric"
                value={rcAmount}
                onChange={(e) => setRcAmount(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="rc-day">Ngày lặp hằng tháng</label>
              <input
                id="rc-day"
                type="number"
                min="1"
                max="31"
                value={rcDay}
                onChange={(e) => setRcDay(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="rc-type">Loại</label>
              <select
                id="rc-type"
                value={rcType}
                onChange={(e) => {
                  const next = e.target.value;
                  setRcType(next);
                  setRcCategory(
                    next === "thu" ? INCOME_CATEGORIES[0] : "Nhà ở"
                  );
                }}
              >
                <option value="chi">Chi cố định</option>
                <option value="thu">Thu cố định</option>
              </select>
            </div>
            <div>
              <label htmlFor="rc-cat">Danh mục</label>
              <select
                id="rc-cat"
                value={rcCategory}
                onChange={(e) => setRcCategory(e.target.value)}
              >
                {(rcType === "thu" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="full">
              <label htmlFor="rc-note">Ghi chú (tuỳ chọn)</label>
              <input
                id="rc-note"
                type="text"
                placeholder="Ví dụ: Trừ thẻ tự động"
                value={rcNote}
                onChange={(e) => setRcNote(e.target.value)}
              />
            </div>
            <div className="actions">
              <button type="submit" className="btn" disabled={savingRc}>
                {savingRc ? "Đang lưu…" : "Lưu khoản cố định"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="empty-state loading-skeleton" role="status" aria-busy="true">
            Đang tải khoản cố định…
          </div>
        ) : recurringCosts.length === 0 ? (
          <div className="empty-state">
            Chưa khai báo khoản cố định nào (tiền nhà, điện thoại…). Khai báo 1
            lần để tự tính vào tổng kết mỗi tháng.
          </div>
        ) : (
          recurringCosts.map((rc) => (
            <div className="fixed-row" key={rc._id}>
              <div className="nm">
                <strong>
                  {rc.name}
                  <span className="repeat-badge">Ngày {rc.dayOfMonth}</span>
                </strong>
                <span>
                  {rc.category}
                  {rc.note ? ` · ${rc.note}` : ""}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div className={`amt ${rc.type === "thu" ? "in" : "out"}`}>
                  {rc.type === "thu" ? "+" : ""}
                  {fmt(rc.amount)}
                </div>
                <button
                  type="button"
                  className="icon-del-btn"
                  onClick={() =>
                    setPendingDelete({
                      kind: "rc",
                      id: rc._id,
                      label: rc.name,
                      amountText: `${rc.type === "thu" ? "+" : ""}${fmt(
                        rc.amount
                      )}`,
                    })
                  }
                  aria-label={`Xoá ${rc.name}`}
                >
                  Xoá
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Thêm giao dịch mới */}
      <div className="section-title">
        <h2>{t(lang, "moneyAddTx")}</h2>
        <span className="hint">{sym}</span>
      </div>
      <section className="card" aria-label="Thêm giao dịch thu chi">
        <form className="mini-form" onSubmit={handleAddTransaction} noValidate>
          <div className="full">
            <label htmlFor="t-name">Nội dung / ghi chú</label>
            <input
              type="text"
              id="t-name"
              placeholder="Ví dụ: Mua sách học Java, Lương baito…"
              autoComplete="off"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="t-amount">Số tiền ({sym})</label>
            <input
              type="number"
              id="t-amount"
              min="1"
              step="1"
              placeholder="1500"
              inputMode="numeric"
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="t-type">Loại</label>
            <select
              id="t-type"
              value={txType}
              onChange={(e) => handleTypeChange(e.target.value)}
            >
              <option value="chi">Chi</option>
              <option value="thu">Thu</option>
            </select>
          </div>
          <div>
            <label htmlFor="t-cat">Danh mục</label>
            <select
              id="t-cat"
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
            >
              {(txType === "thu" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label htmlFor="t-date">Ngày</label>
            <input
              type="date"
              id="t-date"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
            />
          </div>
          <div className="actions">
            <button type="submit" className="btn" disabled={savingTx}>
              {savingTx ? "…" : t(lang, "moneyAddTx")}
            </button>
          </div>
        </form>
      </section>

      {/* Giao dịch gần đây */}
      <div className="section-title">
        <h2>{t(lang, "moneyRecent")}</h2>
        <span className="hint">{loading ? "…" : transactions.length}</span>
      </div>
      <section className="card" aria-label="Danh sách giao dịch gần đây">
        {loading ? (
          <div
            className="empty-state loading-skeleton"
            role="status"
            aria-busy="true"
          >
            Đang tải giao dịch…
          </div>
        ) : loadError && transactions.length === 0 ? (
          <div className="empty-state">
            <p style={{ margin: "0 0 10px" }}>{loadError}</p>
            <button type="button" className="btn-subtle" onClick={fetchMoney}>
              Thử tải lại
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            Chưa có giao dịch phát sinh nào trong tháng {monthNum}/{yearNum}.
          </div>
        ) : (
          transactions.map((tx) => (
            <div className="tx-row" key={tx._id}>
              <div className="nm">
                <strong>{tx.note}</strong>
                <span>
                  {tx.type === "thu" ? "Thu nhập" : tx.category} ·{" "}
                  {formatDayMonth(tx.date)}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div className={`amt ${tx.type === "thu" ? "in" : "out"}`}>
                  {tx.type === "thu" ? "+" : "−"}
                  {fmt(tx.amount)}
                </div>
                <button
                  type="button"
                  className="icon-del-btn"
                  onClick={() =>
                    setPendingDelete({
                      kind: "tx",
                      id: tx._id,
                      label: tx.note,
                      amountText: `${tx.type === "thu" ? "+" : "−"}${fmt(
                        tx.amount
                      )}`,
                    })
                  }
                  aria-label={`Xoá ${tx.note}`}
                >
                  Xoá
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.kind === "rc"
            ? "Xoá khoản cố định?"
            : "Xoá giao dịch chi tiêu?"
        }
        message={
          pendingDelete
            ? `Bạn có chắc muốn xoá “${pendingDelete.label}” (${pendingDelete.amountText})?`
            : ""
        }
        confirmLabel="Xoá"
        cancelLabel="Huỷ"
        danger
        busy={deletingItem}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}

