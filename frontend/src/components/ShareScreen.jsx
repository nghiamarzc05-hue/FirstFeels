import { useCallback, useEffect, useState } from "react";
import api from "@/lib/axios";
import { TOPICS } from "@/lib/constants";
import { t } from "@/lib/i18n";
import { avatarColorForName, formatRelativeTime } from "@/lib/utils";

function SharedLibraryCard({
  card,
  lang = "vi",
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onReplyAdded,
  showToast,
}) {
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!text) {
      showToast("Viết vài chữ rồi hãy gửi nha");
      return;
    }
    setSending(true);
    try {
      const res = await api.post(`/share/${card._id}/replies`, {
        content: text,
      });
      setReplyText("");
      onReplyAdded(card._id, res.data.reply);
      showToast("Đã gửi trả lời của bạn");
    } catch (err) {
      showToast(err.response?.data?.message || "Không gửi được trả lời");
    } finally {
      setSending(false);
    }
  };

  const initial = (card.authorName || "N").trim().charAt(0).toUpperCase();
  const hasAfter = Boolean(card.afterFeeling && card.afterFeeling.trim());
  const barWidth =
    card.afterStrangeLevel !== null && card.afterStrangeLevel !== undefined
      ? card.afterStrangeLevel
      : card.strangeLevel;

  return (
    <article className="card lib-card" data-topic={card.topic}>
      <div className="pair-head">
        <div className="author">
          <span
            className="avatar"
            style={{ background: avatarColorForName(card.authorName) }}
          >
            {initial}
          </span>
          <div>
            <strong>{card.authorName}</strong>
            {card.isOwn ? (
              <span className="own-badge">Thẻ của bạn</span>
            ) : (
              <button
                type="button"
                className="btn-subtle"
                style={{
                  marginLeft: 8,
                  padding: "2px 9px",
                  minHeight: 24,
                  fontSize: 11.5,
                  borderRadius: 999,
                  background: card.isFollowingAuthor
                    ? "var(--teal-soft)"
                    : "var(--surface-2)",
                  color: card.isFollowingAuthor
                    ? "var(--teal)"
                    : "var(--ink-2)",
                }}
                onClick={() => onToggleFollow(card.userId)}
              >
                {card.isFollowingAuthor ? "✓ Đang theo dõi" : "+ Theo dõi"}
              </button>
            )}
            {card.visibility === "circle" && (
              <span
                className="own-badge"
                style={{
                  background: "var(--amber-soft)",
                  color: "#8a5c07",
                }}
              >
                Vòng tròn riêng
              </span>
            )}
            <div className="meta">
              Chủ đề: {card.topic} · chia sẻ{" "}
              {formatRelativeTime(card.sharedAt || card.createdAt)}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button
            type="button"
            className="heart-btn"
            aria-pressed={card.bookmarkedByMe ? "true" : "false"}
            aria-label={`Lưu thẻ ${card.title} để đọc lại`}
            title="Lưu riêng tư để đọc lại sau"
            style={{
              minWidth: 38,
              padding: "6px 10px",
              color: card.bookmarkedByMe ? "var(--accent-ink)" : "var(--ink-2)",
              borderColor: card.bookmarkedByMe ? "var(--accent)" : "var(--line)",
            }}
            onClick={() => onToggleBookmark(card._id)}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={card.bookmarkedByMe ? "var(--accent)" : "none"}
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" />
            </svg>
          </button>

          <button
            type="button"
            className="heart-btn"
            aria-pressed={card.likedByMe ? "true" : "false"}
            aria-label={`Thả tim bài ${card.title}`}
            onClick={() => onToggleLike(card._id)}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12 21c-4.8-3.6-8-6.9-8-10.6C4 7.5 6.2 5 9 5c1.6 0 2.6.8 3 1.6C12.4 5.8 13.4 5 15 5c2.8 0 5 2.5 5 5.4 0 3.7-3.2 7-8 10.6Z" />
            </svg>
            <span>{card.likesCount}</span>
          </button>
        </div>
      </div>

      <h3>{card.title}</h3>

      {/* Hai khối tách riêng: Trước đó tưởng / Thật ra cảm giác là */}
      <div className="lib-blocks">
        <div className="lib-block before">
          <span className="lb-label">Trước đó tưởng</span>
          <p>{card.imagined}</p>
        </div>
        <div className="lib-block after">
          <span className="lb-label">Thật ra cảm giác là</span>
          <p>
            {card.actualFeeling ||
              "Tác giả chưa điền cảm giác lúc vừa trải qua — hãy chờ cập nhật thêm nhé."}
          </p>
        </div>
      </div>

      {hasAfter && (
        <div className="lib-block followup">
          <span className="lb-label">Cập nhật sau khi đã quen</span>
          <p>{card.afterFeeling}</p>
        </div>
      )}

      {card.photos && card.photos.length > 0 && (
        <div className="diary-photos" style={{ marginTop: 12 }}>
          {card.photos.map((src, idx) => (
            <img key={idx} src={src} alt={`${card.title} (${idx + 1})`} />
          ))}
        </div>
      )}

      <div className="scale-track" aria-hidden="true">
        <div className="lbl">
          <span>
            Mức độ lạ: <strong>{card.strangeLevel}%</strong> lúc đầu
          </span>
          <span>
            {card.afterStrangeLevel !== null &&
            card.afterStrangeLevel !== undefined ? (
              <>
                còn <strong>{card.afterStrangeLevel}%</strong> sau khi quen
              </>
            ) : (
              "chờ cập nhật ở phần Sau"
            )}
          </span>
        </div>
        <div className="track">
          <div className="fill" style={{ width: `${barWidth}%` }} />
          <span className="pin" style={{ left: `${card.strangeLevel}%` }} />
          {card.afterStrangeLevel !== null &&
            card.afterStrangeLevel !== undefined && (
              <span
                className="pin after-pin"
                style={{ left: `${card.afterStrangeLevel}%` }}
              />
            )}
        </div>
      </div>

      {/* Khu vực trả lời tự do dưới mỗi thẻ */}
      <div className="replies">
        <div className="rp-title">
          {t(lang, "replyTitle")}{" "}
          {card.replies.length > 0 ? `(${card.replies.length})` : ""}
        </div>

        <div className="reply-list">
          {card.replies.map((rp) => (
            <div className="reply" key={rp._id}>
              <strong>{rp.authorName}</strong>
              <span>{rp.content}</span>
              <em>{formatRelativeTime(rp.createdAt)}</em>
            </div>
          ))}
        </div>

        {card.replies.length === 0 && (
          <p className="reply-empty">
            Chưa có trả lời nào — để lại vài lời cho {card.authorName} nhé.
          </p>
        )}

        <form className="reply-form" onSubmit={handleReplySubmit}>
          <input
            type="text"
            placeholder={t(lang, "replyPlaceholder")}
            aria-label={`Viết trả lời cho bài ${card.title}`}
            autoComplete="off"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            disabled={sending}
          />
          <button type="submit" disabled={sending}>
            {sending ? "…" : t(lang, "replySend")}
          </button>
        </form>
      </div>
    </article>
  );
}

export function ShareScreen({ showToast, lang = "vi" }) {
  const [cards, setCards] = useState([]);
  const [topicFilter, setTopicFilter] = useState("Tất cả");
  const [scope, setScope] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchShared = useCallback(
    async (targetPage = 1, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      try {
        const params = {
          ...(topicFilter && topicFilter !== "Tất cả" ? { topic: topicFilter } : {}),
          ...(searchQuery.trim() ? { q: searchQuery.trim() } : {}),
          sort: sortBy,
          scope,
          page: targetPage,
          limit: 20,
        };
        const res = await api.get("/share", { params });
        const incoming = res.data.cards || [];
        if (append) {
          setCards((prev) => {
            const seen = new Set(prev.map((c) => c._id));
            return [...prev, ...incoming.filter((c) => !seen.has(c._id))];
          });
        } else {
          setCards(incoming);
        }
        setPage(targetPage);
        setHasMore(Boolean(res.data?.pagination?.hasMore));
      } catch (err) {
        showToast(
          err.response?.data?.message || "Không tải được Thư viện chia sẻ"
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [topicFilter, searchQuery, sortBy, scope, showToast]
  );

  useEffect(() => {
    fetchShared(1, false);
  }, [fetchShared]);

  const handleToggleLike = async (cardId) => {
    try {
      const res = await api.post(`/share/${cardId}/like`);
      setCards((prev) =>
        prev.map((c) =>
          c._id === cardId
            ? {
                ...c,
                likesCount: res.data.likesCount,
                likedByMe: res.data.likedByMe,
              }
            : c
        )
      );
    } catch (err) {
      showToast(err.response?.data?.message || "Không thể thả tim lúc này");
    }
  };

  const handleReplyAdded = (cardId, newReply) => {
    setCards((prev) =>
      prev.map((c) =>
        c._id === cardId
          ? { ...c, replies: [...(c.replies || []), newReply] }
          : c
      )
    );
  };

  const handleToggleBookmark = async (cardId) => {
    try {
      const res = await api.post(`/share/${cardId}/bookmark`);
      const bookmarked = Boolean(res.data.bookmarked);
      setCards((prev) => {
        if (!bookmarked && scope === "bookmarked") {
          return prev.filter((c) => c._id !== cardId);
        }
        return prev.map((c) =>
          c._id === cardId ? { ...c, bookmarkedByMe: bookmarked } : c
        );
      });
      showToast(
        bookmarked
          ? "Đã lưu thẻ vào danh sách đọc lại (riêng tư)"
          : "Đã bỏ lưu thẻ khỏi danh sách"
      );
    } catch (err) {
      showToast(err.response?.data?.message || "Không thể lưu thẻ lúc này");
    }
  };

  const handleToggleFollow = async (targetUserId) => {
    try {
      const res = await api.post(`/share/follow/${targetUserId}`);
      const following = Boolean(res.data.following);
      setCards((prev) => {
        if (!following && scope === "following") {
          return prev.filter((c) => c.userId !== targetUserId);
        }
        return prev.map((c) =>
          c.userId === targetUserId ? { ...c, isFollowingAuthor: following } : c
        );
      });
      showToast(
        following
          ? "Đã theo dõi nhẹ — khi có thẻ mới của người này app sẽ báo bạn"
          : "Đã bỏ theo dõi tác giả này"
      );
    } catch (err) {
      showToast(err.response?.data?.message || "Không cập nhật được theo dõi");
    }
  };

  const filterChips = ["Tất cả", ...TOPICS];

  return (
    <section aria-label={t(lang, "shareTitle")}>
      <div className="greeting">
        <h1>{t(lang, "shareTitle")}</h1>
        <p>{t(lang, "shareSub")}</p>
      </div>

      <div
        className="chips"
        style={{ marginTop: 12 }}
        role="group"
        aria-label="Phạm vi thư viện"
      >
        {[
          { id: "all", label: t(lang, "shareAll") },
          { id: "bookmarked", label: "Đã lưu" },
          { id: "following", label: t(lang, "shareFollowing") },
          { id: "circle", label: t(lang, "shareCircle") },
        ].map((s) => (
          <button
            key={s.id}
            type="button"
            className="chip"
            aria-pressed={scope === s.id ? "true" : "false"}
            onClick={() => setScope(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div
        className="chips filter-row"
        role="group"
        aria-label="Lọc thư viện theo chủ đề"
      >
        {filterChips.map((chip) => (
          <button
            key={chip}
            type="button"
            className="chip"
            aria-pressed={topicFilter === chip ? "true" : "false"}
            onClick={() => setTopicFilter(chip)}
          >
            {chip}
          </button>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          marginTop: 12,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <input
          type="text"
          placeholder={t(lang, "shareSearchPlaceholder")}
          aria-label={t(lang, "shareSearchPlaceholder")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            flex: 1,
            minWidth: 180,
            border: "1px solid var(--line)",
            borderRadius: 999,
            background: "var(--surface)",
            padding: "8px 14px",
            minHeight: 38,
          }}
        />
        <select
          aria-label="Sắp xếp thư viện"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            border: "1px solid var(--line)",
            borderRadius: 999,
            background: "var(--surface)",
            padding: "8px 12px",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <option value="newest">{t(lang, "sortNewest")}</option>
          <option value="top">{t(lang, "sortTop")}</option>
        </select>
      </div>

      <div style={{ marginTop: 16 }}>
        {loading ? (
          <div className="card empty-state">Đang mở Thư viện kinh nghiệm…</div>
        ) : cards.length === 0 ? (
          <div className="card empty-state">
            {topicFilter === "Tất cả"
              ? "Chưa có thẻ “lần đầu” nào được bật chia sẻ. Bạn có thể bật công tắc chia sẻ ở mục Cảm xúc để mở đầu thư viện nhé."
              : `Chưa có thẻ chia sẻ nào thuộc chủ đề “${topicFilter}”.`}
          </div>
        ) : (
          cards.map((card) => (
            <SharedLibraryCard
              key={card._id}
              card={card}
              lang={lang}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
              onToggleFollow={handleToggleFollow}
              onReplyAdded={handleReplyAdded}
              showToast={showToast}
            />
          ))
        )}
      </div>

      {hasMore && !loading && (
        <div style={{ display: "flex", justifyContent: "center", marginTop: 14 }}>
          <button
            type="button"
            className="btn-subtle"
            disabled={loadingMore}
            onClick={() => fetchShared(page + 1, true)}
          >
            {loadingMore ? "Đang tải thêm…" : "Tải thêm thẻ chia sẻ"}
          </button>
        </div>
      )}

      <p className="lib-note">
        Mọi thẻ ở đây đều do chủ nhân tự bật chia sẻ. Phần còn lại — nhật kí,
        chi tiêu và những thẻ chưa bật — vẫn chỉ mình họ thấy.
      </p>
    </section>
  );
}
