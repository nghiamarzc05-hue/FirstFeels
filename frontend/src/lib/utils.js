export function currencySymbol(currency = "JPY") {
  if (currency === "VND") return "₫";
  if (currency === "USD") return "$";
  return "¥";
}

export function formatCurrency(amount, currency = "JPY") {
  const n = Number(amount) || 0;
  if (currency === "VND") {
    return Math.round(n).toLocaleString("vi-VN") + "₫";
  }
  if (currency === "USD") {
    const hasDecimal = Math.abs(n % 1) > 0.001;
    return (
      "$" +
      n.toLocaleString("en-US", {
        minimumFractionDigits: hasDecimal ? 2 : 0,
        maximumFractionDigits: 2,
      })
    );
  }
  return "¥" + Math.round(n).toLocaleString("ja-JP");
}

export function formatYen(amount) {
  return formatCurrency(amount, "JPY");
}

export function strangeLabel(pct) {
  const v = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  if (v <= 20) return `${v}% — gần như quen thuộc`;
  if (v <= 40) return `${v}% — hơi lạ`;
  if (v <= 65) return `${v}% — khá lạ`;
  if (v <= 85) return `${v}% — rất lạ`;
  return `${v}% — lạ hoắc`;
}

const parseDateValue = (input) => {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    const [y, m, d] = input.slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(input);
};

export function formatShortDate(dateInput) {
  if (!dateInput) return "";
  const d = parseDateValue(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

export function formatDateDDMMYYYY(dateInput) {
  if (!dateInput) return "";
  const d = parseDateValue(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export function formatDayMonth(dateInput) {
  if (!dateInput) return "";
  const d = parseDateValue(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export function formatVietnameseToday(date = new Date()) {
  const days = [
    "Chủ Nhật",
    "Thứ Hai",
    "Thứ Ba",
    "Thứ Tư",
    "Thứ Năm",
    "Thứ Sáu",
    "Thứ Bảy",
  ];
  return `${days[date.getDay()]}, ${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}

export function greetingByHour(date = new Date()) {
  const h = date.getHours();
  if (h < 11) return "Chào buổi sáng";
  if (h < 14) return "Chào buổi trưa";
  if (h < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "vừa xong";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return "hôm qua";
  if (diffDay < 7) return `${diffDay} ngày trước`;
  const diffWeek = Math.floor(diffDay / 7);
  if (diffWeek < 5) return `${diffWeek} tuần trước`;
  return formatShortDate(d);
}

export function toLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function avatarColorForName(name = "") {
  const palette = ["var(--accent)", "var(--teal)", "var(--amber)", "var(--rose)"];
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return palette[sum % palette.length];
}

export function compressImageFile(file, maxDim = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Định dạng ảnh không hợp lệ"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
