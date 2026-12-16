export const CURRENCIES = {
  JPY: { code: "JPY", symbol: "¥", label: "Yên Nhật (¥)" },
  VND: { code: "VND", symbol: "₫", label: "Việt Nam Đồng (₫)" },
  USD: { code: "USD", symbol: "$", label: "Đô la Mỹ ($)" },
};

export const TOPICS = [
  "Học tập",
  "Đi làm",
  "Đời sống ở Nhật",
  "Du lịch",
  "Con người",
  "Cuộc sống",
  "Khác",
];

export const EXPENSE_CATEGORIES = [
  "Ăn uống",
  "Đi lại",
  "Nhà ở",
  "Học tập",
  "Giải trí",
  "Khác",
];

export const INCOME_CATEGORIES = ["Lương baito", "Lương chính", "Học bổng", "Thu nhập khác"];

export const CATEGORY_COLORS = {
  "Ăn uống": "var(--accent)",
  "Học tập": "var(--teal)",
  "Đi lại": "var(--amber)",
  "Nhà ở": "#9c7ec4",
  "Giải trí": "var(--rose)",
  "Khác": "var(--ink-3)",
};

export const SUGGESTION_REGIONS = [
  { code: "VN", label: "Việt Nam", short: "Việt Nam" },
  { code: "JP", label: "Nhật Bản", short: "Nhật Bản" },
  { code: "ABROAD", label: "Nước ngoài khác", short: "Nước ngoài" },
  { code: "GLOBAL", label: "Chung (mọi nơi)", short: "Mọi nơi" },
];

export const FIRST_SUGGESTIONS = [
  {
    topic: "Cuộc sống",
    title: "Lần đầu tự pha một ly cà phê hoặc trà tại nhà tỉ mỉ như ngoài quán",
    imagined: "Tưởng pha ở nhà mùi vị không thể nào ngon bằng tiệm được",
  },
  {
    topic: "Học tập",
    title: "Lần đầu tự tay làm hoàn chỉnh một món nhỏ bằng kiến thức mới học",
    imagined: "Tưởng phải đọc hết tài liệu mới dám bắt tay vào làm",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu đi một chuyến tàu địa phương không xem trước bản đồ",
    imagined: "Sợ lạc đường và mất cả buổi chiều",
  },
  {
    topic: "Con người",
    title: "Lần đầu chủ động bắt chuyện với một người lạ cùng lớp hoặc chỗ làm",
    imagined: "Sợ nói nhầm hoặc làm người ta thấy phiền",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu nấu một món ăn quê nhà từ nguyên liệu tự tìm mua",
    imagined: "Tưởng hương vị sẽ không giống ở nhà chút nào",
  },
];
