import { Component } from "react";

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("[ui] Lỗi giao diện:", error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="app" style={{ paddingTop: 32 }}>
        <div className="card">
          <h1 style={{ fontFamily: "Lora, serif", fontSize: 21, marginTop: 0 }}>
            Có lỗi khi mở giao diện
          </h1>
          <p className="meta">
            Gửi mình đúng dòng chữ trong khung dưới đây (hoặc chụp màn hình) là
            mình tìm ra chỗ hỏng ngay.
          </p>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              fontSize: 12,
              background: "var(--surface-2)",
              border: "1px solid var(--line)",
              padding: 10,
              borderRadius: 10,
              maxHeight: 220,
              overflow: "auto",
            }}
          >
            {String(error?.message || error)}
          </pre>
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn"
              onClick={() => window.location.reload()}
            >
              Tải lại trang
            </button>
            <button
              type="button"
              className="btn-subtle"
              onClick={() => {
                localStorage.removeItem("firstfeels-token");
                localStorage.removeItem("firstfeels-user");
                window.location.reload();
              }}
            >
              Xoá phiên đăng nhập rồi tải lại
            </button>
          </div>
        </div>
      </div>
    );
  }
}
