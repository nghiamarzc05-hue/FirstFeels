import { useEffect } from "react";
import { formatShortDate } from "@/lib/utils";

export function MemoryBookModal({ user, cards, yearReview, onClose }) {
  const year = yearReview?.year || new Date().getFullYear();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="book-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Cuốn sổ Lần đầu"
    >
      <div className="book-inner">
        <div
          className="no-print"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginBottom: 14,
          }}
        >
          <button type="button" className="btn-subtle" onClick={onClose}>
            ← Quay lại app
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => window.print()}
          >
            In / Lưu thành PDF
          </button>
        </div>

        <section className="book-cover">
          <div className="tag tag-first">FirstFeels · Kỷ niệm {year}</div>
          <h1>Cuốn sổ “Lần đầu” của {user?.displayName || "bạn"}</h1>
          <p className="meta" style={{ margin: "6px 0 0" }}>
            “Ghi lại cảm giác lần đầu, trước khi nó bị quên mất sau khi đã quen.”
          </p>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 16,
              marginTop: 14,
              fontSize: 13.5,
              fontWeight: 700,
              flexWrap: "wrap",
            }}
          >
            <span>{cards.length} lần đầu đã ghi</span>
            {yearReview && (
              <span>{yearReview.completedPairs} cặp Trước / Sau hoàn thành</span>
            )}
          </div>
        </section>

        {cards.length === 0 ? (
          <div className="card empty-state">
            Chưa có thẻ cảm xúc nào để đóng thành cuốn sổ kỷ niệm.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            {cards.map((card, idx) => (
              <article className="card" key={card._id}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 8,
                  }}
                >
                  <span className="meta">
                    #{cards.length - idx} · {formatShortDate(card.createdAt)}
                  </span>
                  {card.topic && (
                    <span className="tag tag-topic">{card.topic}</span>
                  )}
                </div>

                <h3
                  style={{
                    fontFamily: '"Lora", serif',
                    fontSize: 18.5,
                    margin: "8px 0 10px",
                  }}
                >
                  {card.title}
                </h3>

                <div className="pair-cols">
                  <div className="pair-col before">
                    <div className="when">
                      <span>Trước đó tưởng</span>
                      <span>Độ lạ {card.strangeLevel}%</span>
                    </div>
                    <p>{card.imagined}</p>
                    {card.actualFeeling && (
                      <div className="sub-block">
                        <span className="sub-label">Thật ra cảm giác là:</span>
                        <p style={{ marginTop: 4 }}>{card.actualFeeling}</p>
                      </div>
                    )}
                  </div>

                  {card.afterFeeling ? (
                    <div className="pair-col after">
                      <div className="when">
                        <span>Sau khi quen · {formatShortDate(card.afterAt)}</span>
                        <span>Còn {card.afterStrangeLevel}%</span>
                      </div>
                      <p>{card.afterFeeling}</p>
                    </div>
                  ) : (
                    <div className="pair-col after pending">
                      <div className="when">
                        <span>Sau khi đã quen</span>
                      </div>
                      <p>Đang chờ viết tiếp phần Sau…</p>
                    </div>
                  )}
                </div>

                {card.photos && card.photos.length > 0 && (
                  <div className="diary-photos" style={{ marginTop: 10 }}>
                    {card.photos.map((src, i) => (
                      <img key={i} src={src} alt={`${card.title} (${i + 1})`} />
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
