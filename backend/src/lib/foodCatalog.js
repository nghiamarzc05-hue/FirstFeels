export const FOOD_CATALOG = [
  { name: "Trứng gà (2 quả)", protein: 12, price: 60 },
  { name: "Ức gà 100g", protein: 22, price: 130 },
  { name: "Cá ngừ hộp", protein: 20, price: 150 },
  { name: "Đậu hũ 1 hộp", protein: 10, price: 70 },
  { name: "Sữa 200ml", protein: 7, price: 60 },
  { name: "Whey 1 muỗng", protein: 24, price: 160 },
  { name: "Thịt heo 100g", protein: 20, price: 140 },
  { name: "Cá hồi 100g", protein: 22, price: 290 },
  { name: "Natto 1 gói", protein: 8, price: 60 },
  { name: "Sữa chua Hy Lạp", protein: 10, price: 130 },
  { name: "Cá thu hộp", protein: 18, price: 140 },
  { name: "Sữa đậu nành 200ml", protein: 8, price: 55 },
];

export const suggestForProtein = (catalog, proteinLeft, budgetLeft, limit = 3) => {
  const need = Math.max(0, Number(proteinLeft) || 0);
  const budget = Number(budgetLeft);
  if (need <= 0) return [];
  if (!Number.isFinite(budget) || budget <= 0) return [];
  const cap = budget;
  const pool = catalog
    .filter((f) => Number(f.price) <= cap)
    .sort(
      (a, b) =>
        b.protein / Math.max(1, b.price) - a.protein / Math.max(1, a.price)
    );
  const picks = [];
  let spent = 0;
  let got = 0;
  for (const item of pool) {
    if (picks.length >= limit) break;
    if (spent + Number(item.price) > cap) continue;
    picks.push({ name: item.name, protein: item.protein, price: item.price });
    spent += Number(item.price);
    got += Number(item.protein);
    if (got >= need) break;
  }
  return picks;
};
