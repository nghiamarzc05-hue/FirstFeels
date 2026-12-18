import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "@/lib/axios";
import { t } from "@/lib/i18n";
import { enqueueOfflineItem } from "@/lib/offlineQueue";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  compressImageFile,
  formatShortDate,
  toLocalDateString,
} from "@/lib/utils";

export function DiaryScreen({ showToast, lang = "vi" }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState("");

  const [date, setDate] = useState(() => toLocalDateString());
  const [title, setTitle] = useState("");
  const [mood, setMood] = useState("");
  const [content, setContent] = useState("");
  const [photos, setPhotos] = useState([]);
  const [photoUrlInput, setPhotoUrlInput] = useState("");
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState(null);
  const [deletingEntry, setDeletingEntry] = useState(false);

  const fileInputRef = useRef(null);
  const hasAutoLoadedRef = useRef(false);

  const fetchDiary = useCallback(async () => {
    setLoadError("");
    try {
      const res = await api.get("/diary");
      setEntries(res.data.entries || []);
    } catch (err) {
      const msg = err.response?.data?.message || "Không tải được nhật kí";
      setLoadError(msg);
      showToast(msg);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDiary();
  }, [fetchDiary]);

  useEffect(() => {
    const onSynced = () => fetchDiary();
    window.addEventListener("firstfeels-offline-synced", onSynced);
    return () => window.removeEventListener("firstfeels-offline-synced", onSynced);
  }, [fetchDiary]);

  useEffect(() => {
    if (loading || hasAutoLoadedRef.current) return;
    hasAutoLoadedRef.current = true;
    const match = entries.find((e) => e.date === date);
    if (match && !title && !mood && !content && photos.length === 0) {
      setTitle(match.title || "");
      setMood(match.mood || "");
      setContent(match.content || "");
      setPhotos(Array.isArray(match.photos) ? match.photos : []);
    }
  }, [loading, entries, date, title, mood, content, photos.length]);

  const existingForDate = entries.find((e) => e.date === date);

  const availableMonths = useMemo(() => {
    const set = new Set();
    entries.forEach((e) => {
      if (e.date && e.date.length >= 7) set.add(e.date.slice(0, 7));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (monthFilter && !String(e.date || "").startsWith(monthFilter)) {
        return false;
      }
      if (!q) return true;
      const hay = `${e.title || ""} ${e.mood || ""} ${e.content || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [entries, searchQuery, monthFilter]);

  const loadEntryIntoForm = (entry) => {
    setDate(entry.date);
    setTitle(entry.title || "");
    setMood(entry.mood || "");
    setContent(entry.content || "");
    setPhotos(Array.isArray(entry.photos) ? entry.photos : []);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDateChange = (nextDate) => {
    setDate(nextDate);
    const match = entries.find((e) => e.date === nextDate);
    if (match) {
      setTitle(match.title || "");
      setMood(match.mood || "");
      setContent(match.content || "");
      setPhotos(Array.isArray(match.photos) ? match.photos : []);
    } else {
      setTitle("");
      setMood("");
      setContent("");
      setPhotos([]);
    }
  };

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const remaining = 4 - photos.length;
    if (remaining <= 0) {
      showToast("Mỗi bài nhật kí đính kèm tối đa 4 tấm ảnh nha");
      return;
    }

    try {
      const toProcess = files.slice(0, remaining);
      const compressed = await Promise.all(
        toProcess.map((f) => compressImageFile(f))
      );
      setPhotos((prev) => [...prev, ...compressed].slice(0, 4));
    } catch (err) {
      showToast(err.message || "Không xử lý được ảnh");
    }
  };

  const handleAddPhotoUrl = () => {
    const url = photoUrlInput.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith("data:image/")) {
      showToast("URL ảnh cần bắt đầu bằng http:// hoặc https://");
      return;
    }
    if (photos.length >= 4) {
      showToast("Tối đa 4 ảnh mỗi bài nhật kí");
      return;
    }
    setPhotos((prev) => [...prev, url]);
    setPhotoUrlInput("");
    setShowUrlBox(false);
  };

  const handleRemovePhoto = (index) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) {
      showToast("Viết vài dòng cho ngày hôm nay trước nha");
      return;
    }

    const payload = {
      date,
      title: title.trim(),
      mood: mood.trim(),
      content: content.trim(),
      photos,
    };

    if (!navigator.onLine) {
      const qRes = enqueueOfflineItem({ kind: "diary", payload });
      if (!qRes.ok) {
        showToast(
          "Bộ nhớ trình duyệt đã đầy — chưa lưu được nháp nhật kí, nội dung vẫn giữ trên form."
        );
        return;
      }
      setTitle("");
      setMood("");
      setContent("");
      setPhotos([]);
      showToast(
        qRes.photosStripped
          ? "Đang offline — đã lưu tạm phần chữ nhật kí (bỏ ảnh để đủ dung lượng)"
          : "Đang offline — đã lưu tạm nhật kí, sẽ tự đồng bộ khi có mạng"
      );
      return;
    }

    setSaving(true);
    try {
      const res = await api.post("/diary", payload);
      const saved = res.data.entry;

      if (saved) {
        setTitle(saved.title || "");
        setMood(saved.mood || "");
        setContent(saved.content || "");
        setPhotos(Array.isArray(saved.photos) ? saved.photos : []);
        setEntries((prev) => {
          const idx = prev.findIndex(
            (e) => e._id === saved._id || e.date === saved.date
          );
          if (idx === -1) return [saved, ...prev];
          const next = [...prev];
          next[idx] = saved;
          return next;
        });
      }

      showToast(
        res.data.updated
          ? `Đã cập nhật bài nhật kí ngày ${formatShortDate(date)}`
          : "Đã lưu bài nhật kí mới"
      );

      fetchDiary();
    } catch (err) {
      if (!err.response) {
        const qRes = enqueueOfflineItem({ kind: "diary", payload });
        if (!qRes.ok) {
          showToast(
            "Mất kết nối và bộ nhớ trình duyệt đã đầy — chưa lưu được nháp, nội dung vẫn giữ trên form."
          );
        } else {
          setTitle("");
          setMood("");
          setContent("");
          setPhotos([]);
          showToast(
            qRes.photosStripped
              ? "Mất kết nối — đã lưu tạm phần chữ nhật kí (bỏ ảnh để đủ dung lượng)"
              : "Mất kết nối — đã lưu tạm nhật kí offline"
          );
        }
      } else {
        showToast(err.response?.data?.message || "Không lưu được bài nhật kí");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteEntry) return;
    setDeletingEntry(true);
    try {
      await api.delete(`/diary/${pendingDeleteEntry._id}`);
      if (pendingDeleteEntry.date === date) {
        setTitle("");
        setMood("");
        setContent("");
        setPhotos([]);
      }
      setPendingDeleteEntry(null);
      showToast("Đã xoá bài nhật kí");
      fetchDiary();
    } catch (err) {
      showToast(err.response?.data?.message || "Không xoá được bài nhật kí");
    } finally {
      setDeletingEntry(false);
    }
  };

  return (
    <section aria-label={t(lang, "diaryTitle")}>
      <div className="greeting">
        <h1>{t(lang, "diaryTitle")}</h1>
        <p>{t(lang, "diarySub")}</p>
      </div>

      <section
        className="card diary-composer-card"
        aria-label="Viết hoặc sửa bài nhật kí"
        style={{ marginTop: 14 }}
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="mini-form" style={{ marginBottom: 12 }}>
            <div>
              <label htmlFor="d-date">Ngày ghi</label>
              <input
                type="date"
                id="d-date"
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="d-mood">Tâm trạng (tuỳ chọn)</label>
              <input
                type="text"
                id="d-mood"
                placeholder="ấm bụng, vui vẻ…"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
              />
            </div>
          </div>

          {existingForDate && (
            <div
              style={{
                background: "var(--amber-soft)",
                borderRadius: 10,
                padding: "8px 12px",
                fontSize: 12.5,
                marginBottom: 12,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span>
                Đang chỉnh sửa bài ngày {formatShortDate(date)} — bấm nút dưới
                để lưu thay đổi.
              </span>
              {(title !== (existingForDate.title || "") ||
                mood !== (existingForDate.mood || "") ||
                content !== (existingForDate.content || "")) && (
                <button
                  type="button"
                  className="btn-subtle"
                  onClick={() => loadEntryIntoForm(existingForDate)}
                >
                  Nạp lại bài đã lưu
                </button>
              )}
            </div>
          )}

          <div className="field">
            <label htmlFor="d-title">
              Tiêu đề ngắn <span className="opt">(tuỳ chọn)</span>
            </label>
            <input
              type="text"
              id="d-title"
              placeholder="Ví dụ: Nấu được nồi canh miso đầu tiên ra hồn…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="d-text">Hôm nay của bạn thế nào?</label>
            <textarea
              id="d-text"
              placeholder="Viết vài dòng cho ngày hôm nay…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          {photos.length > 0 && (
            <div className="photo-preview-row">
              {photos.map((src, idx) => (
                <div className="photo-thumb" key={idx}>
                  <img src={src} alt={`Ảnh đính kèm ${idx + 1}`} />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    aria-label="Xoá ảnh này"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {showUrlBox && (
            <div
              style={{
                display: "flex",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <input
                type="text"
                placeholder="Dán URL ảnh (https://...)"
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                style={{
                  flex: 1,
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  padding: "8px 12px",
                  background: "var(--surface-2)",
                }}
              />
              <button
                type="button"
                className="btn-subtle"
                onClick={handleAddPhotoUrl}
              >
                Đính kèm
              </button>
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
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-subtle"
                onClick={() => fileInputRef.current?.click()}
              >
                + Chọn ảnh ({photos.length}/4)
              </button>
              <button
                type="button"
                className="btn-subtle"
                onClick={() => setShowUrlBox((v) => !v)}
              >
                + Link ảnh
              </button>
            </div>

            <button type="submit" className="btn" disabled={saving}>
              {saving
                ? "Đang lưu…"
                : existingForDate
                ? "Cập nhật bài ngày này"
                : "Lưu bài nhật kí"}
            </button>
          </div>
        </form>
      </section>

      <div className="section-title">
        <h2>{t(lang, "diaryListTitle")}</h2>
        <span className="hint">{loading ? "…" : filteredEntries.length}</span>
      </div>

      {entries.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 14,
            flexWrap: "wrap",
          }}
        >
          <input
            type="text"
            placeholder={t(lang, "diarySearchPlaceholder")}
            aria-label={t(lang, "diarySearchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              minWidth: 160,
              border: "1px solid var(--line)",
              borderRadius: 999,
              background: "var(--surface)",
              padding: "8px 14px",
              minHeight: 38,
            }}
          />
          <select
            aria-label={t(lang, "diaryAllMonths")}
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            style={{
              border: "1px solid var(--line)",
              borderRadius: 999,
              background: "var(--surface)",
              padding: "8px 12px",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <option value="">{t(lang, "diaryAllMonths")}</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div
          className="card empty-state loading-skeleton"
          role="status"
          aria-busy="true"
        >
          Đang tải nhật kí…
        </div>
      ) : loadError && entries.length === 0 ? (
        <div className="card empty-state">
          <p style={{ margin: "0 0 10px" }}>{loadError}</p>
          <button
            type="button"
            className="btn-subtle"
            onClick={() => {
              setLoading(true);
              fetchDiary();
            }}
          >
            Thử tải lại
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="card empty-state">
          {entries.length === 0
            ? "Chưa có bài nhật kí nào."
            : searchQuery.trim()
            ? "Chưa có bài nhật kí nào khớp tìm kiếm."
            : "Chưa có bài nhật kí nào trong tháng đang chọn."}
        </div>
      ) : (
        <div id="diaryList">
          {filteredEntries.map((entry) => (
            <article className="card diary-entry" key={entry._id}>
              <div className="row-top">
                <span className="meta">Ngày {formatShortDate(entry.date)}</span>
                {entry.mood && (
                  <span className="mood">Tâm trạng: {entry.mood}</span>
                )}
              </div>

              {entry.photos && entry.photos.length > 0 && (
                <div className="diary-photos">
                  {entry.photos.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt={entry.title || `Ảnh nhật kí ngày ${entry.date}`}
                    />
                  ))}
                </div>
              )}

              {entry.title && <h3>{entry.title}</h3>}
              <p>{entry.content}</p>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 8,
                  marginTop: 12,
                }}
              >
                <button
                  type="button"
                  className="btn-subtle"
                  onClick={() => loadEntryIntoForm(entry)}
                >
                  Sửa bài
                </button>
                <button
                  type="button"
                  className="icon-del-btn"
                  onClick={() => setPendingDeleteEntry(entry)}
                >
                  Xoá
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteEntry)}
        title="Xoá bài nhật kí?"
        message={
          pendingDeleteEntry
            ? `Bạn có chắc muốn xoá bài nhật kí ngày ${formatShortDate(
                pendingDeleteEntry.date
              )}?`
            : ""
        }
        confirmLabel="Xoá bài"
        cancelLabel="Huỷ"
        danger
        busy={deletingEntry}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteEntry(null)}
      />
    </section>
  );
}
