export const TRANSLATIONS = {
  vi: {
    tagline: "Ghi lại cảm giác lần đầu của bạn.",
    navFeelings: "Cảm xúc",
    navDiary: "Nhật kí",
    navMoney: "Chi tiêu",
    navShare: "Chia sẻ",
    mainBadge: "MỤC CHÍNH",
    composerTitle: "Thẻ “Lần đầu” của hôm nay",
    composerSub:
      "Đóng băng cảm giác này lại — đã quen rồi là không còn nhớ nổi mình từng bỡ ngỡ ra sao.",
    saveCard: "Lưu thẻ lần đầu",
    shareTitle: "Thư viện “lần đầu”",
    moneyTitle: "Quản lí chi tiêu",
    diaryTitle: "Nhật kí",
  },
  ja: {
    tagline: "はじめての感覚を、そのまま残す。",
    navFeelings: "きもち",
    navDiary: "日記",
    navMoney: "家計簿",
    navShare: "みんな",
    mainBadge: "メイン",
    composerTitle: "今日の「はじめて」カード",
    composerSub:
      "慣れてしまうと忘れてしまう最初の戸惑いを、今のうちにそっと閉じ込めて。",
    saveCard: "カードを保存",
    shareTitle: "みんなの「はじめて」図書館",
    moneyTitle: "家計管理",
    diaryTitle: "日記",
  },
  en: {
    tagline: "Freeze your first-time feelings before they fade.",
    navFeelings: "Feelings",
    navDiary: "Diary",
    navMoney: "Money",
    navShare: "Library",
    mainBadge: "MAIN",
    composerTitle: "Today’s “First Time” Card",
    composerSub:
      "Capture how unfamiliar it feels right now — once you’re used to it, that feeling disappears.",
    saveCard: "Save first card",
    shareTitle: "First-Time Library",
    moneyTitle: "Expenses",
    diaryTitle: "Diary",
  },
};

export function t(lang, key) {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.vi[key] || key;
}
