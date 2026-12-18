import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api, { USER_KEY } from "@/lib/axios";
import {
  TOPICS,
  FIRST_SUGGESTIONS,
  SUGGESTION_REGIONS,
} from "@/lib/constants";
import { t } from "@/lib/i18n";
import { enqueueOfflineItem } from "@/lib/offlineQueue";
import { MemoryBookModal } from "@/components/MemoryBookModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  compressImageFile,
  formatDateDDMMYYYY,
  formatDayMonth,
  formatShortDate,
  formatVietnameseToday,
  greetingByHour,
  strangeLabel,
  toLocalDateString,
} from "@/lib/utils";

function EmotionCurveChart({ curve, lang = "vi" }) {
  const [viewMode, setViewMode] = useState("4w");
  const weeks = curve?.weeks || [];
  const monthly = curve?.monthly || [];
  const byTopic = curve?.byTopic || [];
  const monthCount = curve?.monthCount || 0;

  const activeSeries = viewMode === "month" ? monthly : weeks;
  const xs =
    viewMode === "month"
      ? [60, 108, 156, 204, 252, 300]
      : [71, 143, 215, 287];
  const maxCount = Math.max(1, ...activeSeries.map((w) => w.count || 0));

  const pointsWithData = activeSeries
    .map((w, idx) => {
      if (w.avgStrange === null || w.avgStrange === undefined) return null;
      const y = 138 - (w.avgStrange / 100) * 112;
      return { x: xs[idx], y: Math.round(y * 10) / 10, val: w.avgStrange };
    })
    .filter(Boolean);

  const polylinePoints = pointsWithData.map((p) => `${p.x},${p.y}`).join(" ");

  let insightText =
    "Chưa có thẻ nào trong 4 tuần qua — hãy ghi lại một điều lần đầu ngay lúc cảm xúc còn tươi mới nhé.";
  if (pointsWithData.length >= 2) {
    const firstVal = pointsWithData[0].val;
    const lastVal = pointsWithData[pointsWithData.length - 1].val;
    if (lastVal < firstVal) {
      insightText = `Độ lạ trung bình giảm từ ${firstVal}% xuống ${lastVal}% — những thứ từng lạ hoắc đang dần thành quen thuộc. Đó chính là bạn đang lớn lên đó.`;
    } else if (lastVal > firstVal) {
      insightText = `Độ lạ trung bình đang ở mức ${lastVal}% — dạo này bạn đang bước ra khỏi vùng an toàn nhiều hơn thường lệ.`;
    } else {
      insightText = `Độ lạ trung bình giữ nhịp quanh mức ${lastVal}% qua các mốc gần đây.`;
    }
  } else if (pointsWithData.length === 1) {
    insightText = `Bạn vừa khởi động đường cong cảm xúc với độ lạ trung bình ${pointsWithData[0].val}%. Tiếp tục ghi để thấy mình thay đổi qua từng giai đoạn nhé.`;
  }

  return (
    <section
      className="card chart-card"
      aria-label="Đường cong cảm xúc"
    >
      <div
        className="chips"
        style={{ marginBottom: 12 }}
        role="group"
        aria-label="Chế độ xem biểu đồ"
      >
        <button
          type="button"
          className="chip"
          aria-pressed={viewMode === "4w" ? "true" : "false"}
          onClick={() => setViewMode("4w")}
        >
          {t(lang, "curve4w")}
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={viewMode === "month" ? "true" : "false"}
          onClick={() => setViewMode("month")}
        >
          {t(lang, "curveMonth")}
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={viewMode === "topic" ? "true" : "false"}
          onClick={() => setViewMode("topic")}
        >
          {t(lang, "curveTopic")}
        </button>
      </div>

      {viewMode === "topic" ? (
        byTopic.length === 0 ? (
          <div className="empty-state">
            Chưa có dữ liệu chủ đề nào để thống kê.
          </div>
        ) : (
          <div>
            {byTopic.map((item) => (
              <div className="cat-row" key={item.topic} style={{ gridTemplateColumns: "110px 1fr 78px" }}>
                <span style={{ fontSize: 13 }}>{item.topic}</span>
                <div className="cat-bar">
                  <div
                    className="fill"
                    style={{
                      width: `${item.avgStrange}%`,
                      background: "var(--accent)",
                    }}
                  />
                </div>
                <span className="amt" style={{ fontSize: 12.5 }}>
                  {item.avgStrange}% ({item.count})
                </span>
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          <svg
            viewBox="0 0 340 170"
            role="img"
            aria-label="Biểu đồ đường mức độ lạ trung bình theo phần trăm"
          >
            <line
              x1="36"
              y1="18"
              x2="36"
              y2="138"
              stroke="var(--line)"
              strokeWidth="1"
            />
            <line
              x1="36"
              y1="138"
              x2="330"
              y2="138"
              stroke="var(--line)"
              strokeWidth="1"
            />
            <text x="31" y="29" textAnchor="end" fontSize="9.5" fill="var(--ink-3)">
              100%
            </text>
            <text x="31" y="83" textAnchor="end" fontSize="9.5" fill="var(--ink-3)">
              50%
            </text>
            <text
              x="31"
              y="140"
              textAnchor="end"
              fontSize="9.5"
              fill="var(--ink-3)"
            >
              0%
            </text>
            <line
              x1="36"
              y1="82"
              x2="330"
              y2="82"
              stroke="var(--line)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />

            <g fill="var(--amber)" opacity="0.52">
              {activeSeries.map((w, idx) => {
                const barH = w.count > 0 ? Math.max(10, (w.count / maxCount) * 52) : 0;
                return (
                  <rect
                    key={w.label + idx}
                    x={xs[idx] - 11}
                    y={138 - barH}
                    width="22"
                    height={barH}
                    rx="4"
                  />
                );
              })}
            </g>

            {pointsWithData.length >= 2 && (
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            <g fill="var(--surface)" stroke="var(--accent)" strokeWidth="3">
              {pointsWithData.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="5" />
              ))}
            </g>

            <g fontSize="10.5" fontWeight="700" fill="var(--ink)">
              {pointsWithData.map((p, i) => (
                <text key={i} x={p.x} y={Math.max(13, p.y - 11)} textAnchor="middle">
                  {p.val}%
                </text>
              ))}
            </g>

            <g fontSize="10.5" fill="var(--ink-2)" textAnchor="middle">
              {activeSeries.map((w, idx) => (
                <text key={w.label + idx} x={xs[idx]} y="156">
                  {w.label}
                </text>
              ))}
            </g>
          </svg>

          <div className="chart-legend">
            <span>
              <span className="dot" style={{ background: "var(--accent)" }} />
              Độ lạ trung bình (%)
            </span>
            <span>
              <span className="dot" style={{ background: "var(--amber)" }} />
              Số thẻ “lần đầu”
            </span>
          </div>
        </>
      )}

      <div className="insight">
        Tháng này bạn đã ghi <strong>{monthCount} lần đầu</strong>. {insightText}
      </div>
    </section>
  );
}

function AlbumCard({ card, onRefresh, showToast }) {
  const [sauOpen, setSauOpen] = useState(false);
  const [afterText, setAfterText] = useState("");
  const [afterStrange, setAfterStrange] = useState(
    Math.max(10, Math.round(card.strangeLevel / 2))
  );
  const [savingSau, setSavingSau] = useState(false);

  const [pickingShareTopic, setPickingShareTopic] = useState(false);
  const [shareTopic, setShareTopic] = useState(card.topic || TOPICS[0]);
  const [editingActual, setEditingActual] = useState(false);
  const [actualDraft, setActualDraft] = useState(card.actualFeeling || "");
  const [editingCard, setEditingCard] = useState(false);
  const [editTitle, setEditTitle] = useState(card.title);
  const [editImagined, setEditImagined] = useState(card.imagined);
  const [editActual, setEditActual] = useState(card.actualFeeling || "");
  const [editStrange, setEditStrange] = useState(card.strangeLevel);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmEarlySauOpen, setConfirmEarlySauOpen] = useState(false);

  const hasAfter = Boolean(card.afterFeeling && card.afterFeeling.trim());

  const openEditCard = () => {
    setEditTitle(card.title);
    setEditImagined(card.imagined);
    setEditActual(card.actualFeeling || "");
    setEditStrange(card.strangeLevel);
    setEditingActual(false);
    setSauOpen(false);
    setEditingCard(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const nextTitle = editTitle.trim();
    const nextImagined = editImagined.trim();
    if (!nextTitle || !nextImagined) {
      showToast("Tiêu đề và phần “Trước đó mình tưởng…” không được để trống");
      return;
    }
    setSavingEdit(true);
    try {
      await api.patch(`/feelings/${card._id}`, {
        title: nextTitle,
        imagined: nextImagined,
        actualFeeling: editActual.trim(),
        strangeLevel: Number(editStrange),
      });
      setEditingCard(false);
      showToast("Đã cập nhật thẻ cảm xúc");
      onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không cập nhật được thẻ");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleOpenSau = () => {
    if (card.isDue) {
      setSauOpen(true);
    } else {
      setConfirmEarlySauOpen(true);
    }
  };

  const handleSaveSau = async () => {
    if (!afterText.trim()) {
      showToast("Viết vài dòng cảm giác “sau khi đã quen” trước nha");
      return;
    }
    setSavingSau(true);
    try {
      await api.patch(`/feelings/${card._id}/after`, {
        afterFeeling: afterText.trim(),
        afterStrangeLevel: Number(afterStrange),
      });
      setSauOpen(false);
      showToast("Xong! Cặp Trước / Sau đã khép lại");
      onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không lưu được phần Sau");
    } finally {
      setSavingSau(false);
    }
  };

  const handleToggleShare = async (nextShared, chosenTopic) => {
    if (nextShared && !card.topic && !chosenTopic) {
      setPickingShareTopic(true);
      return;
    }
    try {
      await api.patch(`/feelings/${card._id}`, {
        shared: nextShared,
        ...(nextShared ? { topic: chosenTopic || card.topic || "Khác" } : {}),
      });
      setPickingShareTopic(false);
      showToast(
        nextShared
          ? "Đã chia sẻ thẻ vào Thư viện “lần đầu”"
          : "Đã rút thẻ khỏi Thư viện — chỉ mình bạn thấy"
      );
      onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không cập nhật được trạng thái chia sẻ");
    }
  };

  const handleSaveActual = async () => {
    try {
      await api.patch(`/feelings/${card._id}`, {
        actualFeeling: actualDraft.trim(),
      });
      setEditingActual(false);
      showToast("Đã cập nhật cảm giác thật lúc trải qua");
      onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không cập nhật được thẻ");
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/feelings/${card._id}`);
      setConfirmDeleteOpen(false);
      showToast("Đã xoá thẻ khỏi Album");
      onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Không xoá được thẻ");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article className="card pair-card">
      <div className="pair-head">
        <div>
          <span className="tag tag-first">Lần đầu</span>{" "}
          {card.topic && <span className="tag tag-topic">{card.topic}</span>}
          <h3>{card.title}</h3>
          <div className="meta">
            {hasAfter
              ? `Trước: ${formatShortDate(card.createdAt)} · Sau: ${formatShortDate(
                  card.afterAt
                )}`
              : `Ghi ngày ${formatShortDate(card.createdAt)}`}{" "}
            ·{" "}
            {card.visibility === "public" || card.shared
              ? "Đã chia sẻ vào Thư viện"
              : card.visibility === "circle"
              ? "Vòng tròn riêng tư"
              : "Riêng tư"}
          </div>
        </div>

        {!hasAfter && card.isDue ? (
          <span className="tag tag-due">Đến hạn — chờ viết phần Sau</span>
        ) : card.shared || card.visibility === "circle" ? (
          <span
            className="heart-btn"
            aria-label={`${card.likesCount} lượt thả tim`}
            title="Số lượt tim trong Thư viện"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={card.likesCount > 0 ? "var(--rose)" : "none"}
              stroke={card.likesCount > 0 ? "var(--rose)" : "currentColor"}
              strokeWidth="2"
            >
              <path d="M12 21c-4.8-3.6-8-6.9-8-10.6C4 7.5 6.2 5 9 5c1.6 0 2.6.8 3 1.6C12.4 5.8 13.4 5 15 5c2.8 0 5 2.5 5 5.4 0 3.7-3.2 7-8 10.6Z" />
            </svg>
            <span>{card.likesCount}</span>
          </span>
        ) : null}
      </div>

      {editingCard ? (
        <form className="edit-card-form" onSubmit={handleSaveEdit} noValidate>
          <div className="field">
            <label htmlFor={`edit-title-${card._id}`}>Việc gì lần đầu?</label>
            <input
              id={`edit-title-${card._id}`}
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              disabled={savingEdit}
            />
          </div>
          <div className="field">
            <label htmlFor={`edit-before-${card._id}`}>
              Trước đó mình tưởng nó sẽ…
            </label>
            <textarea
              id={`edit-before-${card._id}`}
              value={editImagined}
              onChange={(e) => setEditImagined(e.target.value)}
              disabled={savingEdit}
            />
          </div>
          <div className="field">
            <label htmlFor={`edit-actual-${card._id}`}>
              Thật ra cảm giác là… <span className="opt">(tuỳ chọn)</span>
            </label>
            <textarea
              id={`edit-actual-${card._id}`}
              value={editActual}
              onChange={(e) => setEditActual(e.target.value)}
              disabled={savingEdit}
            />
          </div>
          <div className="field scale-wrap">
            <label htmlFor={`edit-strange-${card._id}`}>
              Mức độ lạ lúc đó (%)
            </label>
            <div className="scale-current">
              <span className="scale-value">{strangeLabel(editStrange)}</span>
            </div>
            <input
              id={`edit-strange-${card._id}`}
              type="range"
              min="0"
              max="100"
              step="1"
              value={editStrange}
              onChange={(e) => setEditStrange(Number(e.target.value))}
              disabled={savingEdit}
            />
            <div className="scale-labels">
              <span>0% · Quen thuộc</span>
              <span>100% · Lạ hoắc</span>
            </div>
          </div>
          <div className="confirm-actions">
            <button
              type="button"
              className="btn-subtle"
              onClick={() => setEditingCard(false)}
              disabled={savingEdit}
            >
              Huỷ
            </button>
            <button type="submit" className="btn" disabled={savingEdit}>
              {savingEdit ? "Đang lưu…" : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      ) : (
      <div className="pair-cols">
        <div className="pair-col before">
          <div className="when">
            <span>Trước · {formatDayMonth(card.createdAt)}</span>
            <span>Độ lạ {card.strangeLevel}%</span>
          </div>
          <p>{card.imagined}</p>

          <div className="sub-block">
            <span className="sub-label">Thật ra cảm giác là:</span>
            {editingActual ? (
              <div style={{ marginTop: 6 }}>
                <textarea
                  value={actualDraft}
                  onChange={(e) => setActualDraft(e.target.value)}
                  placeholder="Thật tế khác tưởng tượng ở chỗ nào?"
                  style={{
                    width: "100%",
                    borderRadius: 9,
                    border: "1px solid var(--line)",
                    padding: "8px 10px",
                    background: "var(--surface)",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    gap: 6,
                    justifyContent: "flex-end",
                    marginTop: 6,
                  }}
                >
                  <button
                    type="button"
                    className="btn-subtle"
                    onClick={() => setEditingActual(false)}
                  >
                    Huỷ
                  </button>
                  <button
                    type="button"
                    className="btn-subtle"
                    style={{
                      background: "var(--accent)",
                      color: "#fff",
                      borderColor: "var(--accent)",
                    }}
                    onClick={handleSaveActual}
                  >
                    Lưu
                  </button>
                </div>
              </div>
            ) : card.actualFeeling ? (
              <p style={{ marginTop: 4 }}>{card.actualFeeling}</p>
            ) : (
              <p style={{ marginTop: 4, color: "var(--ink-2)", fontSize: 13.5 }}>
                Chưa ghi cảm giác thật lúc trải qua.{" "}
                <button
                  type="button"
                  className="icon-del-btn"
                  style={{ textDecoration: "underline", padding: "0 4px" }}
                  onClick={() => {
                    setActualDraft("");
                    setEditingActual(true);
                  }}
                >
                  Bổ sung ngay
                </button>
              </p>
            )}
          </div>
        </div>

        {hasAfter ? (
          <div className="pair-col after">
            <div className="when">
              <span>Sau · {formatDayMonth(card.afterAt)}</span>
              <span>Độ lạ {card.afterStrangeLevel}%</span>
            </div>
            <p>{card.afterFeeling}</p>
          </div>
        ) : (
          <div className="pair-col after pending">
            <div className="when">
              <span>
                {card.isDue
                  ? "Sau · chờ bạn viết"
                  : `Sau · hẹn ${formatDayMonth(card.followUpDate)}`}
              </span>
            </div>
            <p>
              {card.isDue
                ? "Đã tới ngày hẹn nhìn lại. Sau khi quen hơn, giờ bạn thấy việc này thế nào?"
                : `Hẹn ngày ${formatShortDate(
                    card.followUpDate
                  )} quay lại viết cảm giác “sau khi đã quen”.`}
            </p>

            {sauOpen && (
              <div className="sau-form">
                <label className="meta" htmlFor={`sau-text-${card._id}`}>
                  Cảm giác bây giờ sau khi đã quen
                </label>
                <textarea
                  id={`sau-text-${card._id}`}
                  placeholder="Giờ nhìn lại, thật ra nó…"
                  value={afterText}
                  onChange={(e) => setAfterText(e.target.value)}
                />
                <div className="scale-wrap" style={{ marginTop: 8 }}>
                  <div className="scale-current">
                    <span className="scale-value">
                      Độ lạ hiện tại: {afterStrange}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={afterStrange}
                    onChange={(e) => setAfterStrange(Number(e.target.value))}
                    aria-label="Mức độ lạ hiện tại (%)"
                  />
                  <div className="scale-labels">
                    <span>0% · Quen thuộc</span>
                    <span>100% · Lạ hoắc</span>
                  </div>
                </div>
                <div className="row">
                  <button
                    type="button"
                    className="btn-subtle"
                    onClick={() => setSauOpen(false)}
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={handleSaveSau}
                    disabled={savingSau}
                  >
                    {savingSau ? "Đang lưu…" : "Hoàn thành cặp Trước / Sau"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {card.photos && card.photos.length > 0 && (
        <div className="diary-photos" style={{ marginTop: 12 }}>
          {card.photos.map((src, idx) => (
            <img key={idx} src={src} alt={`${card.title} (${idx + 1})`} />
          ))}
        </div>
      )}

      {hasAfter && (
        <div className="scale-track" aria-hidden="true">
          <div className="lbl">
            <span>Độ lạ: Trước {card.strangeLevel}%</span>
            <span>Sau {card.afterStrangeLevel}%</span>
          </div>
          <div className="track">
            <div
              className="fill"
              style={{ width: `${card.afterStrangeLevel}%` }}
            />
            <span className="pin" style={{ left: `${card.strangeLevel}%` }} />
            <span
              className="pin after-pin"
              style={{ left: `${card.afterStrangeLevel}%` }}
            />
          </div>
        </div>
      )}

      {pickingShareTopic && (
        <div
          style={{
            marginTop: 12,
            padding: 12,
            borderRadius: 12,
            background: "var(--surface-2)",
            border: "1px solid var(--line)",
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
            Chọn chủ đề trước khi đưa vào Thư viện:
          </div>
          <div className="chips">
            {TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                className="chip"
                aria-pressed={shareTopic === t ? "true" : "false"}
                onClick={() => setShareTopic(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 8,
              marginTop: 10,
            }}
          >
            <button
              type="button"
              className="btn-subtle"
              onClick={() => setPickingShareTopic(false)}
            >
              Huỷ
            </button>
            <button
              type="button"
              className="btn-subtle"
              style={{
                background: "var(--teal)",
                color: "#fff",
                borderColor: "var(--teal)",
              }}
              onClick={() => handleToggleShare(true, shareTopic)}
            >
              Xác nhận chia sẻ
            </button>
          </div>
        </div>
      )}

      <div className="pair-actions">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {!hasAfter && !sauOpen && !editingCard && (
            <button
              type="button"
              className={card.isDue ? "btn-ghost" : "btn-subtle"}
              onClick={handleOpenSau}
            >
              {card.isDue ? "Viết phần Sau ngay" : "Viết phần Sau"}
            </button>
          )}
          {!editingCard && (
            <button
              type="button"
              className="btn-subtle"
              onClick={openEditCard}
            >
              Sửa
            </button>
          )}
          <button
            type="button"
            className="btn-subtle"
            onClick={() =>
              handleToggleShare(!(card.shared || card.visibility === "circle"))
            }
          >
            {card.shared || card.visibility === "circle"
              ? "Rút về Riêng tư"
              : "Chia sẻ lên Thư viện"}
          </button>
        </div>

        <button
          type="button"
          className="icon-del-btn"
          onClick={() => setConfirmDeleteOpen(true)}
        >
          Xoá
        </button>
      </div>

      <ConfirmDialog
        open={confirmEarlySauOpen}
        title="Viết phần Sau trước ngày hẹn?"
        message={`Chưa tới ngày hẹn (${formatDateDDMMYYYY(
          card.followUpDate
        )}), vẫn viết bây giờ?`}
        confirmLabel="Vẫn viết bây giờ"
        cancelLabel="Huỷ"
        danger={false}
        onConfirm={() => {
          setConfirmEarlySauOpen(false);
          setSauOpen(true);
        }}
        onCancel={() => setConfirmEarlySauOpen(false)}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Xoá thẻ cảm xúc?"
        message={`Bạn có chắc muốn xoá thẻ “${card.title}” khỏi Album? Hành động này không thể hoàn tác.`}
        confirmLabel="Xoá thẻ"
        cancelLabel="Huỷ"
        danger
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </article>
  );
}

export function FeelingsScreen({ user, onUserUpdated, showToast, lang = "vi" }) {
  const [cards, setCards] = useState([]);
  const [onThisDays, setOnThisDays] = useState([]);
  const [curve, setCurve] = useState({
    weeks: [],
    monthly: [],
    byTopic: [],
    monthCount: 0,
  });
  const [yearReview, setYearReview] = useState(null);
  const [showYearReview, setShowYearReview] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [circles, setCircles] = useState([]);
  const [circleInvites, setCircleInvites] = useState([]);
  const [joinedCircles, setJoinedCircles] = useState([]);
  const [showCircleManager, setShowCircleManager] = useState(false);
  const [newCircleName, setNewCircleName] = useState("");
  const [newCircleEmails, setNewCircleEmails] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [albumFilter, setAlbumFilter] = useState("Tất cả");
  const [albumSearch, setAlbumSearch] = useState("");

  // Composer state
  const [title, setTitle] = useState("");
  const [imagined, setImagined] = useState("");
  const [actualFeeling, setActualFeeling] = useState("");
  const [strangeLevel, setStrangeLevel] = useState(80);
  const [remindPreset, setRemindPreset] = useState("1m");
  const [customDate, setCustomDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return toLocalDateString(d);
  });
  const [visibility, setVisibility] = useState("private"); // private | circle | public
  const [selectedCircleIds, setSelectedCircleIds] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(TOPICS[0]);
  const [photos, setPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const titleInputRef = useRef(null);

  // Daily personalized suggestions state
  const [dailySuggestions, setDailySuggestions] = useState(() =>
    FIRST_SUGGESTIONS.slice(0, 3)
  );
  const [suggestionSource, setSuggestionSource] = useState("smart");
  const [suggestionQuota, setSuggestionQuota] = useState({
    freeRefreshLimit: 1,
    refreshUsed: 0,
    remainingFree: 1,
    locked: false,
  });
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [refreshingSuggestions, setRefreshingSuggestions] = useState(false);
  const [proLockNotice, setProLockNotice] = useState(false);
  const [suggestionRegion, setSuggestionRegion] = useState(
    user?.preferences?.region || "VN"
  );

  const fetchFeelings = useCallback(async () => {
    setLoadError("");
    try {
      const [feelRes, circleRes] = await Promise.all([
        api.get("/feelings"),
        api.get("/circles").catch(() => ({ data: { circles: [] } })),
      ]);
      setCards(feelRes.data.cards || []);
      setOnThisDays(
        feelRes.data.onThisDays ||
          (feelRes.data.onThisDay ? [feelRes.data.onThisDay] : [])
      );
      setCurve(
        feelRes.data.curve || {
          weeks: [],
          monthly: [],
          byTopic: [],
          monthCount: 0,
        }
      );
      setCircles(circleRes.data.circles || []);
      setCircleInvites(circleRes.data.invites || []);
      setJoinedCircles(circleRes.data.joinedCircles || []);
    } catch (err) {
      const msg =
        err.response?.data?.message || "Không tải được danh sách thẻ cảm xúc";
      setLoadError(msg);
      showToast(msg);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const fetchSuggestions = useCallback(async (regionOverride) => {
    setLoadingSuggestions(true);
    try {
      const tz = -new Date().getTimezoneOffset();
      const params = { tz };
      if (regionOverride) params.region = regionOverride;
      const res = await api.get("/feelings/suggestions", { params });
      if (Array.isArray(res.data?.items) && res.data.items.length > 0) {
        setDailySuggestions(res.data.items);
      }
      if (res.data?.source) setSuggestionSource(res.data.source);
      if (res.data?.region) setSuggestionRegion(res.data.region);
      if (res.data?.quota) setSuggestionQuota(res.data.quota);
    } catch {
      // Giữ fallback gói có sẵn nếu không gọi được API
    } finally {
      setLoadingSuggestions(false);
    }
  }, []);

  const handleSelectRegion = async (nextRegion) => {
    if (!nextRegion || nextRegion === suggestionRegion || loadingSuggestions) return;
    setSuggestionRegion(nextRegion);
    if (user) {
      const nextUser = {
        ...user,
        preferences: { ...(user.preferences || {}), region: nextRegion },
      };
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      onUserUpdated?.(nextUser);
    }
    await fetchSuggestions(nextRegion);
  };

  const handleRefreshSuggestions = async () => {
    if (refreshingSuggestions) return;
    if (suggestionQuota?.locked) {
      setProLockNotice(true);
      return;
    }
    setRefreshingSuggestions(true);
    setProLockNotice(false);
    try {
      const tz = -new Date().getTimezoneOffset();
      const res = await api.post("/feelings/suggestions/refresh", {
        tz,
        region: suggestionRegion,
      });
      if (Array.isArray(res.data?.items) && res.data.items.length > 0) {
        setDailySuggestions(res.data.items);
      }
      if (res.data?.source) setSuggestionSource(res.data.source);
      if (res.data?.region) setSuggestionRegion(res.data.region);
      if (res.data?.quota) setSuggestionQuota(res.data.quota);
      showToast("Đã đổi 3 gợi ý mới cho hôm nay!");
    } catch (err) {
      if (
        err.response?.status === 402 ||
        err.response?.data?.code === "PRO_REQUIRED"
      ) {
        if (err.response?.data?.quota) {
          setSuggestionQuota(err.response.data.quota);
        }
        setProLockNotice(true);
        showToast("Hôm nay bạn đã hết 1/1 lượt đổi miễn phí.");
      } else {
        showToast(
          err.response?.data?.message || "Không đổi được gợi ý lúc này."
        );
      }
    } finally {
      setRefreshingSuggestions(false);
    }
  };

  useEffect(() => {
    fetchFeelings();
    fetchSuggestions(user?.preferences?.region);
  }, [fetchFeelings, fetchSuggestions]);

  useEffect(() => {
    const onSynced = () => fetchFeelings();
    window.addEventListener("firstfeels-offline-synced", onSynced);
    return () => window.removeEventListener("firstfeels-offline-synced", onSynced);
  }, [fetchFeelings]);

  useEffect(() => {
    const savedRegion = user?.preferences?.region;
    if (savedRegion && savedRegion !== suggestionRegion) {
      setSuggestionRegion(savedRegion);
      fetchSuggestions(savedRegion);
    }
  }, [user?.preferences?.region, suggestionRegion, fetchSuggestions]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("quick") !== "1") return undefined;

    const timerId = window.setTimeout(() => {
      titleInputRef.current?.focus();
      titleInputRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 200);
    params.delete("quick");
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${
      nextSearch ? `?${nextSearch}` : ""
    }${window.location.hash || ""}`;
    window.history.replaceState({}, "", nextUrl);

    return () => window.clearTimeout(timerId);
  }, []);

  const handleOpenYearReview = async () => {
    if (showYearReview) {
      setShowYearReview(false);
      return;
    }
    try {
      const res = await api.get("/feelings/year-review");
      setYearReview(res.data);
      setShowYearReview(true);
    } catch (err) {
      showToast(err.response?.data?.message || "Không tải được tổng kết năm");
    }
  };

  const handleCreateCircle = async (e) => {
    e.preventDefault();
    if (!newCircleName.trim()) {
      showToast("Nhập tên vòng tròn trước nha (ví dụ: Bạn thân)");
      return;
    }
    try {
      const res = await api.post("/circles", {
        name: newCircleName.trim(),
        memberEmails: newCircleEmails,
      });
      setNewCircleName("");
      setNewCircleEmails("");
      setSelectedCircleIds((prev) => [...prev, res.data.circle._id]);
      showToast(
        res.data?.message ||
          "Đã tạo vòng tròn và gửi lời mời đến các tài khoản hợp lệ"
      );
      fetchFeelings();
    } catch (err) {
      showToast(err.response?.data?.message || "Không tạo được vòng tròn");
    }
  };

  const handleRespondCircleInvite = async (circleId, accept) => {
    try {
      const res = await api.post(
        `/circles/${circleId}/${accept ? "accept" : "decline"}`
      );
      showToast(
        res.data?.message ||
          (accept ? "Đã tham gia vòng tròn" : "Đã từ chối lời mời")
      );
      fetchFeelings();
    } catch (err) {
      showToast(
        err.response?.data?.message || "Không xử lý được lời mời vòng tròn"
      );
    }
  };

  const handleLeaveCircle = async (circleId, circleName) => {
    try {
      const res = await api.post(`/circles/${circleId}/leave`);
      showToast(res.data?.message || `Đã rời vòng tròn “${circleName}”`);
      fetchFeelings();
    } catch (err) {
      showToast(err.response?.data?.message || "Không thể rời vòng tròn lúc này");
    }
  };

  const handleRemoveCircleMember = async (circleId, memberId, memberName) => {
    try {
      const res = await api.delete(`/circles/${circleId}/members/${memberId}`);
      showToast(res.data?.message || `Đã gỡ ${memberName} khỏi vòng tròn`);
      fetchFeelings();
    } catch (err) {
      showToast(err.response?.data?.message || "Không thể gỡ thành viên lúc này");
    }
  };

  const toggleCircleSelection = (cid) => {
    setSelectedCircleIds((prev) =>
      prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid]
    );
  };

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const remaining = 4 - photos.length;
    if (remaining <= 0) {
      showToast("Mỗi thẻ cảm xúc đính kèm tối đa 4 ảnh nha");
      return;
    }
    try {
      const compressed = await Promise.all(
        files.slice(0, remaining).map((f) => compressImageFile(f))
      );
      setPhotos((prev) => [...prev, ...compressed].slice(0, 4));
    } catch (err) {
      showToast(err.message || "Không xử lý được ảnh");
    }
  };

  const handleCreateCard = async (e) => {
    e.preventDefault();
    if (!title.trim() || !imagined.trim()) {
      showToast("Điền “việc gì lần đầu” và “trước đó mình tưởng…” trước nha");
      return;
    }
    if (visibility === "circle" && selectedCircleIds.length === 0) {
      showToast("Vui lòng chọn ít nhất một vòng tròn riêng tư trước khi lưu");
      return;
    }

    const payload = {
      title: title.trim(),
      imagined: imagined.trim(),
      actualFeeling: actualFeeling.trim(),
      strangeLevel: Number(strangeLevel),
      remindPreset,
      followUpDate: remindPreset === "custom" ? customDate : undefined,
      shared: visibility === "public",
      visibility,
      circleIds: visibility === "circle" ? selectedCircleIds : [],
      topic: visibility !== "private" ? selectedTopic : "",
      photos,
    };

    const resetForm = () => {
      setTitle("");
      setImagined("");
      setActualFeeling("");
      setStrangeLevel(80);
      setRemindPreset("1m");
      setVisibility("private");
      setSelectedCircleIds([]);
      setSelectedTopic(TOPICS[0]);
      setPhotos([]);
      setAlbumFilter("Tất cả");
    };

    if (!navigator.onLine) {
      const qRes = enqueueOfflineItem({ kind: "feeling", payload });
      if (!qRes.ok) {
        showToast(
          "Bộ nhớ trình duyệt đã đầy — chưa lưu được nháp offline, nội dung vẫn được giữ trên form."
        );
        return;
      }
      resetForm();
      showToast(
        qRes.photosStripped
          ? "Đang offline — đã lưu tạm phần chữ vào máy (bỏ ảnh để đủ dung lượng)"
          : qRes.trimmedOldest
          ? "Đang offline — đã lưu tạm thẻ (tự bỏ bớt nháp cũ nhất để đủ dung lượng)"
          : "Đang offline — đã lưu tạm thẻ vào máy, sẽ tự đồng bộ khi có mạng"
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/feelings", payload);
      resetForm();

      showToast(
        visibility === "public"
          ? "Đã lưu thẻ và chia sẻ vào Thư viện “lần đầu”"
          : visibility === "circle"
          ? "Đã lưu thẻ và chia sẻ cho Vòng tròn riêng tư"
          : "Đã lưu thẻ “lần đầu” vào đầu Album"
      );
      fetchFeelings();
    } catch (err) {
      if (!err.response) {
        const qRes = enqueueOfflineItem({ kind: "feeling", payload });
        if (!qRes.ok) {
          showToast(
            "Mất kết nối và bộ nhớ trình duyệt đã đầy — chưa lưu được nháp, nội dung vẫn giữ trên form."
          );
        } else {
          resetForm();
          showToast(
            qRes.photosStripped
              ? "Mất kết nối — đã lưu tạm phần chữ offline (bỏ ảnh để đủ dung lượng)"
              : "Mất kết nối — đã lưu tạm thẻ offline, sẽ đồng bộ sau"
          );
        }
      } else {
        showToast(err.response?.data?.message || "Không lưu được thẻ lần đầu");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const availableTopics = useMemo(() => {
    const set = new Set();
    cards.forEach((c) => {
      if (c.topic) set.add(c.topic);
    });
    return Array.from(set);
  }, [cards]);

  const filteredCards = useMemo(() => {
    const q = albumSearch.trim().toLowerCase();
    return cards.filter((c) => {
      if (albumFilter === "Đến hạn" && !c.isDue) return false;
      if (albumFilter !== "Tất cả" && albumFilter !== "Đến hạn" && c.topic !== albumFilter) {
        return false;
      }
      if (!q) return true;
      const hay = `${c.title || ""} ${c.imagined || ""} ${c.actualFeeling || ""} ${c.afterFeeling || ""} ${c.topic || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [cards, albumFilter, albumSearch]);

  const today = new Date();
  const oneYearAgoStr = `${today.getDate()}/${today.getMonth() + 1}/${
    today.getFullYear() - 1
  }`;

  return (
    <section aria-label="Mục Cảm xúc">
      <div className="greeting">
        <h1>
          {greetingByHour(today)}, {user.displayName}
        </h1>
        <p>{formatVietnameseToday(today)} · Hôm nay có gì lần đầu không?</p>
      </div>

      {/* Ngày này các năm trước */}
      <section className="onthisday" aria-label="Ngày này các năm trước">
        <div
          className="kicker"
          style={{ justifyContent: "space-between", flexWrap: "wrap" }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
              <path d="M12 7v5l3 3" />
            </svg>
            Ngày này các năm trước ·{" "}
            {loading
              ? "…"
              : onThisDays.length > 0
              ? `${onThisDays.length} kỉ niệm`
              : oneYearAgoStr}
          </span>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-subtle"
              style={{ fontSize: 11.5, padding: "4px 10px", minHeight: 28 }}
              onClick={handleOpenYearReview}
            >
              {showYearReview ? "Ẩn tổng kết năm" : `Hành trình ${today.getFullYear()}`}
            </button>
            <button
              type="button"
              className="btn-subtle"
              style={{
                fontSize: 11.5,
                padding: "4px 10px",
                minHeight: 28,
                background: "var(--surface)",
              }}
              onClick={async () => {
                if (!yearReview) {
                  try {
                    const res = await api.get("/feelings/year-review");
                    setYearReview(res.data);
                  } catch {
                    // Bỏ qua nếu offline
                  }
                }
                setBookOpen(true);
              }}
            >
              Cuốn sổ Lần đầu (PDF)
            </button>
          </div>
        </div>
        {loading ? (
          <p className="meta" style={{ marginTop: 8 }} role="status">
            Đang tải kỉ niệm…
          </p>
        ) : onThisDays.length > 0 ? (
          <div style={{ display: "grid", gap: 12, marginTop: 8 }}>
            {onThisDays.map((item) => (
              <div key={item._id}>
                <h3>
                  {item.title}{" "}
                  <span className="meta" style={{ fontWeight: 500 }}>
                    ({new Date(item.createdAt).getFullYear()})
                  </span>
                </h3>
                <blockquote>
                  “{item.actualFeeling || item.imagined}”
                </blockquote>
                <p className="meta">
                  Độ lạ lúc đó: {item.strangeLevel}%
                  {item.afterStrangeLevel !== null
                    ? ` · Sau khi quen còn ${item.afterStrangeLevel}%`
                    : ""}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="meta" style={{ marginTop: 8 }}>
            Chưa có thẻ cảm xúc nào ghi vào ngày {today.getDate()}/
            {today.getMonth() + 1} của các năm trước. Thẻ bạn đóng băng hôm nay
            sẽ hiện lại ở góc này vào các năm sau.
          </p>
        )}
      </section>

      {showYearReview && yearReview && (
        <section
          className="card"
          aria-label="Tổng kết hành trình cuối năm"
          style={{ marginTop: 14, background: "var(--amber-soft)" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h2
              style={{
                fontFamily: '"Lora", serif',
                fontSize: 19,
                margin: 0,
              }}
            >
              Hành trình {yearReview.year} của bạn
            </h2>
            <span className="tag tag-first">
              {yearReview.totalFirsts} lần đầu
            </span>
          </div>
          <p className="meta" style={{ marginTop: 6, color: "var(--ink-2)" }}>
            Đã hoàn thành {yearReview.completedPairs} cặp Trước / Sau trong năm{" "}
            {yearReview.year}.
          </p>
          {yearReview.strangestCard && (
            <div style={{ marginTop: 10, fontSize: 14 }}>
              <strong>Lần đầu lạ nhất ({yearReview.strangestCard.strangeLevel}%):</strong>{" "}
              {yearReview.strangestCard.title}
            </div>
          )}
          {yearReview.mostMemorableCard && (
            <div style={{ marginTop: 6, fontSize: 14 }}>
              <strong>Đáng nhớ nhất:</strong>{" "}
              {yearReview.mostMemorableCard.title}
            </div>
          )}
        </section>
      )}

      {/* Form tạo thẻ Lần đầu */}
      <section className="card composer" aria-label="Ghi thẻ Lần đầu mới">
        <h2>{t(lang, "composerTitle")}</h2>
        <p className="sub">{t(lang, "composerSub")}</p>

        <form onSubmit={handleCreateCard} noValidate>
          <div className="field">
            <label htmlFor="f-title">Việc gì lần đầu?</label>
            <input
              ref={titleInputRef}
              type="text"
              id="f-title"
              placeholder="Ví dụ: Lần đầu tự khai thuế ở Nhật…"
              autoComplete="off"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="composer-grid">
            <div className="field">
              <label htmlFor="f-before">Trước đó mình tưởng nó sẽ…</label>
              <textarea
                id="f-before"
                placeholder="Ghi lại tưởng tượng của mình trước khi trải qua — phần này sau này đọc lại mới quý."
                value={imagined}
                onChange={(e) => setImagined(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="f-after">
                Thật ra cảm giác là…{" "}
                <span className="opt">
                  (trải nghiệm thật ngay lần đầu khác tưởng tượng thế nào?)
                </span>
              </label>
              <textarea
                id="f-after"
                placeholder="Thật tế lúc trải qua cảm giác ra sao?"
                value={actualFeeling}
                onChange={(e) => setActualFeeling(e.target.value)}
              />
            </div>
          </div>

          <div className="composer-grid">
            <div className="field scale-wrap">
              <label htmlFor="f-strange">
                Mức độ lạ{" "}
                <span className="opt">— thang trượt quen thuộc ↔ lạ hoắc (%)</span>
              </label>
              <div className="scale-current">
                <span className="scale-value">{strangeLabel(strangeLevel)}</span>
              </div>
              <input
                type="range"
                id="f-strange"
                min="0"
                max="100"
                step="1"
                value={strangeLevel}
                onChange={(e) => setStrangeLevel(Number(e.target.value))}
              />
              <div className="scale-labels">
                <span>0% · Quen thuộc</span>
                <span>100% · Lạ hoắc</span>
              </div>
            </div>

            <div className="field">
              <label htmlFor="f-remind">Hẹn ngày viết phần Sau</label>
              <select
                id="f-remind"
                value={remindPreset}
                onChange={(e) => setRemindPreset(e.target.value)}
              >
                <option value="1w">1 tuần</option>
                <option value="2w">2 tuần</option>
                <option value="1m">1 tháng</option>
                <option value="3m">3 tháng</option>
                <option value="today">Hôm nay (đến hạn ngay)</option>
                <option value="custom">Tự chọn ngày…</option>
              </select>
              {remindPreset === "custom" && (
                <input
                  type="date"
                  aria-label="Chọn ngày hẹn viết phần Sau"
                  style={{ marginTop: 8 }}
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                />
              )}
            </div>
          </div>

          <div className="field" style={{ marginTop: 10 }}>
            <label>
              Quyền riêng tư của thẻ{" "}
              <span className="opt">(mặc định Riêng tư)</span>
            </label>
            <div className="chips" role="group" aria-label="Chọn quyền riêng tư">
              {[
                { id: "private", label: "Riêng tư (chỉ mình tôi)" },
                { id: "circle", label: "Vòng tròn riêng tư" },
                { id: "public", label: "Chia sẻ lên Thư viện" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="chip"
                  aria-pressed={visibility === opt.id ? "true" : "false"}
                  onClick={() => setVisibility(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {visibility === "circle" && (
            <div
              className="field"
              style={{
                padding: 12,
                borderRadius: 12,
                background: "var(--surface-2)",
                border: "1px solid var(--line)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 700 }}>
                  Chọn nhóm bạn thân / gia đình:
                </span>
                <button
                  type="button"
                  className="btn-subtle"
                  onClick={() => setShowCircleManager((v) => !v)}
                >
                  {showCircleManager ? "Đóng" : "+ Tạo vòng tròn"}
                </button>
              </div>

              {circles.length === 0 ? (
                <p className="meta" style={{ margin: 0 }}>
                  Chưa có vòng tròn nào. Bấm “+ Tạo vòng tròn” để thêm bạn thân
                  hoặc gia đình theo email.
                </p>
              ) : (
                <div className="chips">
                  {circles.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      className="chip"
                      aria-pressed={
                        selectedCircleIds.includes(c._id) ? "true" : "false"
                      }
                      onClick={() => toggleCircleSelection(c._id)}
                    >
                      {c.name} ({c.memberIds?.length || 0})
                    </button>
                  ))}
                </div>
              )}

              {circles.some((c) => Array.isArray(c.members) && c.members.length > 0) && (
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 8,
                    borderTop: "1px dashed var(--line)",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  {circles
                    .filter((c) => Array.isArray(c.members) && c.members.length > 0)
                    .map((c) => (
                      <div
                        key={`members-${c._id}`}
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 12.5,
                        }}
                      >
                        <span className="meta" style={{ fontWeight: 700 }}>
                          {c.name}:
                        </span>
                        {c.members.map((m) => (
                          <button
                            key={m._id}
                            type="button"
                            className="btn-subtle"
                            style={{ padding: "3px 9px", fontSize: 12 }}
                            onClick={() =>
                              handleRemoveCircleMember(c._id, m._id, m.displayName)
                            }
                            title={`Gỡ ${m.displayName} khỏi ${c.name}`}
                          >
                            {m.displayName} × Gỡ
                          </button>
                        ))}
                      </div>
                    ))}
                </div>
              )}

              {circleInvites.length > 0 && (
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: "1px dashed var(--line)",
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                    Lời mời tham gia vòng tròn dành cho bạn:
                  </span>
                  {circleInvites.map((inv) => (
                    <div
                      key={inv._id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span style={{ fontSize: 13 }}>
                        <strong>{inv.name}</strong> · từ {inv.ownerName}
                      </span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="btn-subtle"
                          onClick={() => handleRespondCircleInvite(inv._id, false)}
                        >
                          Từ chối
                        </button>
                        <button
                          type="button"
                          className="btn-subtle"
                          onClick={() => handleRespondCircleInvite(inv._id, true)}
                        >
                          Chấp nhận
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {joinedCircles.length > 0 && (
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: "1px dashed var(--line)",
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                    Vòng tròn bạn đang tham gia:
                  </span>
                  {joinedCircles.map((jc) => (
                    <div
                      key={jc._id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span style={{ fontSize: 13 }}>
                        <strong>{jc.name}</strong> · của {jc.ownerName}
                      </span>
                      <button
                        type="button"
                        className="btn-subtle"
                        onClick={() => handleLeaveCircle(jc._id, jc.name)}
                      >
                        Rời vòng tròn
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {showCircleManager && (
                <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Tên nhóm (ví dụ: Bạn thân Tokyo)"
                    value={newCircleName}
                    onChange={(e) => setNewCircleName(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Email thành viên (cách nhau bằng dấu phẩy)"
                    value={newCircleEmails}
                    onChange={(e) => setNewCircleEmails(e.target.value)}
                  />
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="btn-subtle"
                      onClick={handleCreateCircle}
                    >
                      Lưu vòng tròn
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {visibility !== "private" && (
            <div className="field" style={{ marginTop: 12 }}>
              <label>
                Chủ đề của thẻ chia sẻ{" "}
                <span className="opt">
                  — để người sắp trải qua dễ lọc đọc trước
                </span>
              </label>
              <div
                className="chips"
                role="group"
                aria-label="Chọn chủ đề chia sẻ"
              >
                {TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    className="chip"
                    aria-pressed={selectedTopic === topic ? "true" : "false"}
                    onClick={() => setSelectedTopic(topic)}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          )}

          {photos.length > 0 && (
            <div className="photo-preview-row">
              {photos.map((src, idx) => (
                <div className="photo-thumb" key={idx}>
                  <img src={src} alt={`Ảnh thẻ ${idx + 1}`} />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Xoá ảnh"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFilesSelected}
          />

          <div
            className="actions"
            style={{
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
            }}
          >
            <button
              type="button"
              className="btn-subtle"
              onClick={() => fileInputRef.current?.click()}
            >
              + Đính kèm ảnh ({photos.length}/4)
            </button>
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? "Đang lưu…" : t(lang, "saveCard")}
            </button>
          </div>
        </form>
      </section>

      {/* Gợi ý lần đầu mới */}
      <div className="section-title">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <h2>Gợi ý “lần đầu” mới</h2>
          <span
            className="tag tag-topic"
            style={{ fontSize: 10.5 }}
            title={
              suggestionSource === "ai"
                ? "Được gợi ý bằng AI theo hành trình của bạn"
                : "Gợi ý thông minh theo các chủ đề bạn ít thử"
            }
          >
            {suggestionSource === "ai" ? "✨ AI gợi ý" : "✨ Gợi ý thông minh"}
          </span>
        </div>
        <span className="hint">
          {suggestionQuota.locked
            ? "Đã dùng 1/1 lượt đổi hôm nay"
            : `Còn ${suggestionQuota.remainingFree}/${suggestionQuota.freeRefreshLimit} lượt đổi miễn phí`}
        </span>
      </div>
      <section
        className="card"
        aria-label="Gợi ý trải nghiệm lần đầu theo chủ đề"
        style={{ display: "grid", gap: 10 }}
      >
        <div
          className="chips"
          role="group"
          aria-label="Chọn khu vực gợi ý"
          style={{ marginTop: 0, paddingBottom: 6, borderBottom: "1px dashed var(--line)" }}
        >
          {SUGGESTION_REGIONS.map((reg) => (
            <button
              key={reg.code}
              type="button"
              className="chip"
              aria-pressed={suggestionRegion === reg.code}
              disabled={loadingSuggestions || refreshingSuggestions}
              onClick={() => handleSelectRegion(reg.code)}
            >
              {reg.short}
            </button>
          ))}
        </div>

        {loadingSuggestions ? (
          <div className="empty-state loading-skeleton" role="status" aria-busy="true">
            Đang chọn gợi ý hôm nay cho bạn…
          </div>
        ) : (
          dailySuggestions.map((sug, idx) => (
            <div
              key={`${sug.title}-${idx}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                paddingBottom: idx < dailySuggestions.length - 1 ? 10 : 0,
                borderBottom:
                  idx < dailySuggestions.length - 1
                    ? "1px solid var(--line)"
                    : "0",
              }}
            >
              <div>
                <span className="tag tag-topic" style={{ fontSize: 10.5 }}>
                  {sug.topic}
                </span>
                <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>
                  {sug.title}
                </div>
              </div>
              <button
                type="button"
                className="btn-subtle"
                style={{ flexShrink: 0 }}
                onClick={() => {
                  setTitle(sug.title);
                  setImagined(sug.imagined);
                  setSelectedTopic(sug.topic);
                  titleInputRef.current?.focus();
                  titleInputRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });
                }}
              >
                Thử ngay
              </button>
            </div>
          ))
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            paddingTop: 10,
            borderTop: "1px dashed var(--line)",
          }}
        >
          <span className="hint" style={{ fontSize: 12 }}>
            Tự động làm mới mỗi ngày · Đổi 1 lần free/ngày
          </span>
          <button
            type="button"
            className="btn-subtle"
            onClick={handleRefreshSuggestions}
            disabled={refreshingSuggestions || loadingSuggestions}
            aria-label={
              suggestionQuota.locked
                ? "Đã khóa lượt đổi thêm (gói Pro)"
                : "Đổi 3 gợi ý mới miễn phí hôm nay"
            }
          >
            {refreshingSuggestions
              ? "Đang đổi…"
              : suggestionQuota.locked
              ? "🔒 Đổi thêm (Pro)"
              : "↻ Đổi gợi ý (1 lượt free)"}
          </button>
        </div>

        {proLockNotice && (
          <div
            role="status"
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              background: "var(--accent-soft)",
              border: "1px solid var(--line)",
              fontSize: 12.5,
              lineHeight: 1.5,
              color: "var(--ink-2)",
            }}
          >
            <strong>Đã hết lượt đổi miễn phí hôm nay (1/1).</strong> Đổi từ lần thứ 2 trở đi thuộc gói <strong>Pro</strong> (hiện tạm khóa vì chưa mở thanh toán). Hệ thống sẽ tự động reset lượt miễn phí vào ngày mai nhé.
          </div>
        )}
      </section>

      {/* Đường cong cảm xúc */}
      <div className="section-title">
        <h2>{t(lang, "curveTitle")}</h2>
        <span className="hint">{t(lang, "curve4w")}</span>
      </div>
      {loading ? (
        <section
          className="card empty-state loading-skeleton"
          role="status"
          aria-busy="true"
        >
          Đang tải đường cong cảm xúc…
        </section>
      ) : (
        <EmotionCurveChart curve={curve} lang={lang} />
      )}

      {/* Album Trước / Sau */}
      <div className="section-title">
        <h2>{t(lang, "albumTitle")}</h2>
        <span className="hint">{loading ? "…" : cards.length}</span>
      </div>

      {!loading && cards.length > 0 && (
        <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
          <input
            type="text"
            placeholder={t(lang, "albumSearchPlaceholder")}
            aria-label={t(lang, "albumSearchPlaceholder")}
            value={albumSearch}
            onChange={(e) => setAlbumSearch(e.target.value)}
            style={{
              width: "100%",
              border: "1px solid var(--line)",
              borderRadius: 999,
              background: "var(--surface)",
              padding: "8px 14px",
              minHeight: 38,
            }}
          />
          <div className="chips" role="group" aria-label="Lọc Album">
            {["Tất cả", "Đến hạn", ...availableTopics].map((filterItem) => (
              <button
                key={filterItem}
                type="button"
                className="chip"
                aria-pressed={albumFilter === filterItem ? "true" : "false"}
                onClick={() => setAlbumFilter(filterItem)}
              >
                {filterItem}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div
          className="card empty-state loading-skeleton"
          role="status"
          aria-busy="true"
        >
          Đang tải Album của bạn…
        </div>
      ) : loadError && cards.length === 0 ? (
        <div className="card empty-state">
          <p style={{ margin: "0 0 10px" }}>{loadError}</p>
          <button
            type="button"
            className="btn-subtle"
            onClick={() => {
              setLoading(true);
              fetchFeelings();
            }}
          >
            Thử tải lại
          </button>
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="card empty-state">
          {cards.length === 0
            ? "Album của bạn còn trống. Hãy lưu lại cảm giác lần đầu tiên ở khung phía trên nhé."
            : "Không có thẻ nào khớp bộ lọc đang chọn."}
        </div>
      ) : (
        <div>
          {filteredCards.map((card) => (
            <AlbumCard
              key={card._id}
              card={card}
              onRefresh={fetchFeelings}
              showToast={showToast}
            />
          ))}
        </div>
      )}
      {bookOpen && (
        <MemoryBookModal
          user={user}
          cards={cards}
          yearReview={yearReview}
          onClose={() => setBookOpen(false)}
        />
      )}
    </section>
  );
}
