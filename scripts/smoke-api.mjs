// Smoke test API chạy in-memory, không cần Mongo, không ghi file.
// Dùng: node scripts/smoke-api.mjs  (hoặc npm run smoke)
process.env.VERCEL = "1";
process.env.MONGO_URI = "";
process.env.MONGODB_CONNECTIONSTRING = "";
process.env.GOOGLE_CLIENT_ID = "";
process.env.JWT_SECRET = process.env.JWT_SECRET || "smoke-local-secret";

const { default: app } = await import("../backend/src/server.js");

const server = app.listen(0);
await new Promise((resolve) => server.once("listening", resolve));
const base = `http://127.0.0.1:${server.address().port}/api`;

const results = [];
const check = (name, ok, info = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} - ${name}${info ? " :: " + info : ""}`);
};

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
};

const today = new Date();
const dstr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
  today.getDate()
).padStart(2, "0")}`;
const month = dstr.slice(0, 7);
const yesterday = new Date(today.getTime() - 86400000);
const ystr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(
  yesterday.getDate()
).padStart(2, "0")}`;

const register = async (label) => {
  const email = `${label.toLowerCase()}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)}@smoke.local`;
  const password = "matkhau123";
  const res = await call("POST", "/auth/register", {
    body: { displayName: label, email, password },
  });
  if (res.status !== 202 || res.data?.accepted !== true || res.data?.token) {
    return null;
  }
  const loginRes = await call("POST", "/auth/login", {
    body: { email, password },
  });
  return loginRes.data?.token || null;
};

const A = await register("SmokeA");
const B = await register("SmokeB");
check("Đăng ký 2 user", Boolean(A) && Boolean(B));

const login = await call("POST", "/auth/login", { body: { email: "khong-ton-tai@smoke.local", password: "matkhau123" } });
check("Đăng nhập email lạ trả 401", login.status === 401);
const cfg = await call("GET", "/auth/config");
check(
  "auth/config: tắt Google đúng khi chưa cấu hình OAuth",
  cfg.status === 200 &&
    cfg.data?.googleEnabled === false &&
    cfg.data?.googleMode === "disabled" &&
    cfg.data?.oauthConfigured === false,
  JSON.stringify(cfg.data)
);
process.env.GOOGLE_CLIENT_ID = "smoke-test-client.apps.googleusercontent.com";
const cfgOauth = await call("GET", "/auth/config");
process.env.GOOGLE_CLIENT_ID = "";
check(
  "auth/config: bật Google OAuth khi có GOOGLE_CLIENT_ID",
  cfgOauth.status === 200 &&
    cfgOauth.data?.googleEnabled === true &&
    cfgOauth.data?.googleMode === "oauth" &&
    cfgOauth.data?.oauthConfigured === true &&
    cfgOauth.data?.googleClientId === "smoke-test-client.apps.googleusercontent.com",
  JSON.stringify(cfgOauth.data)
);

const me = await call("GET", "/auth/me", { token: A });
check("auth/me với token", me.status === 200 && Boolean(me.data?.user));

const w = await call("POST", "/life/health/workouts", { token: A, body: { type: "Gym", date: dstr, minutes: 40 } });
await call("POST", "/life/health/sleeps", { token: A, body: { date: dstr, hours: 7.5 } });
await call("POST", "/life/health/weights", { token: A, body: { date: dstr, kg: 63 } });
const health = await call("GET", `/life/health?date=${dstr}`, { token: A });
check(
  "Sức khoẻ: tuần đúng số liệu",
  w.status === 201 && health.data?.week?.workouts === 1 && health.data?.week?.minutes === 40 && health.data?.week?.sleepAvg === 7.5
);
check(
  "Sức khoẻ: số âm / ngày sai bị từ chối",
  (await call("POST", "/life/health/workouts", { token: A, body: { type: "Gym", date: dstr, minutes: -1 } })).status === 400 &&
    (await call("POST", "/life/health/workouts", { token: A, body: { type: "Gym", date: "12/12/2026", minutes: 10 } })).status === 400
);
const deletedWorkout = await call("DELETE", `/life/health/workouts/${w.data.workout._id}`, { token: A });
const afterDelete = await call("GET", `/life/health?date=${dstr}`, { token: A });
check("Sức khoẻ: xoá bản ghi hoạt động", deletedWorkout.status === 200 && afterDelete.data?.week?.workouts === 0);

const quick = await call("POST", "/life/health/quick", { token: A, body: { date: dstr } });
check("Nút Tập xong dùng mặc định", quick.status === 201 && quick.data?.workout?.minutes === 40);

const tzTask = await call("POST", "/life/tasks", { token: A, body: { title: "Việc 8h sáng", dueAt: `${dstr}T08:00` } });
const tzList = await call(
  "GET",
  `/life/tasks?filter=all&date=${dstr}&now=${dstr}T09:00&tz=540`,
  { token: A }
);
const tzItem = (tzList.data?.open || []).find((t) => t._id === tzTask.data?.task?._id);
check(
  "Quá hạn tính đúng theo múi giờ client gửi (JST +9)",
  tzItem?.overdue === true,
  JSON.stringify(tzItem && { overdue: tzItem.overdue, dueAt: tzItem.dueAt })
);

const task = await call("POST", "/life/tasks", {
  token: A,
  body: { title: "Việc smoke", dueAt: `${dstr}T20:00`, impact: 5, urgency: 4, fit: 3 },
});
const overdueTask = await call("POST", "/life/tasks", { token: A, body: { title: "Việc quá hạn", dueAt: `${ystr}T09:00` } });
check("Việc: điểm theo trọng số 50/30/20", task.data?.task?.score === 4.3);
check(
  "Việc: boolean sai kiểu bị từ chối",
  (await call("PATCH", `/life/tasks/${task.data.task._id}`, { token: A, body: { done: "false" } })).status === 400
);
const list = await call("GET", `/life/tasks?filter=today&date=${dstr}&now=${dstr}T21:00`, { token: A });
check(
  "Việc: quá hạn nằm trong danh sách hôm nay",
  list.data?.open?.some((t) => t._id === overdueTask.data.task._id && t.overdue === true)
);
await call("PATCH", `/life/tasks/${task.data.task._id}`, { token: A, body: { done: true } });
check("Việc: đếm còn lại", (await call("GET", "/life/tasks/count", { token: A })).data?.open === 2);

await call("PUT", "/life/settings", { token: A, body: { proteinGoal: 100, foodBudget: 1500 } });
await call("POST", "/life/meals", { token: A, body: { date: dstr, meal: "sang", name: "Trứng", protein: 30, price: 200 } });
const day = await call("GET", `/life/meals?date=${dstr}`, { token: A });
const suggested = day.data?.suggestions || [];
check("Ăn uống: còn thiếu protein đúng", day.data?.summary?.proteinLeft === 70);
check(
  "Ăn uống: gợi ý nằm trong ngân sách còn lại",
  suggested.length > 0 && suggested.reduce((s, i) => s + i.price, 0) <= 1300
);
check(
  "Ăn uống: protein sai kiểu bị từ chối",
  (await call("POST", "/life/meals", { token: A, body: { date: dstr, meal: "sang", name: "x", protein: true, price: 100 } })).status === 400
);

const dash = await call("GET", `/dashboard?date=${dstr}&month=${month}&now=${dstr}T21:00`, { token: A });
check(
  "Dashboard: số liệu của chính user",
  dash.status === 200 &&
    dash.data?.tasks?.openCount === 2 &&
    dash.data?.health?.workouts === 1 &&
    dash.data?.food?.protein === 30
);
check("Dashboard: thiếu token trả 401", (await call("GET", "/dashboard")).status === 401);

check("Riêng tư: B không thấy sức khoẻ của A", (await call("GET", `/life/health?date=${dstr}`, { token: B })).data?.week?.workouts === 0);
check("Riêng tư: B không thấy việc của A", (await call("GET", "/life/tasks?filter=all", { token: B })).data?.open?.length === 0);
check("Riêng tư: B không thấy bữa ăn của A", (await call("GET", `/life/meals?date=${dstr}`, { token: B })).data?.meals?.length === 0);
check(
  "Riêng tư: B sửa/xoá dữ liệu A trả 404",
  (await call("PATCH", `/life/health/workouts/${w.data.workout._id}`, { token: B, body: { minutes: 10 } })).status === 404
);

const oldFeelings = await call("GET", "/feelings", { token: A });
const oldMoney = await call("GET", "/money", { token: A });
const oldDiary = await call("GET", "/diary", { token: A });
check("3 mục cũ vẫn trả 200", oldFeelings.status === 200 && oldMoney.status === 200 && oldDiary.status === 200);
check(
  "Cảm xúc: query topic dạng mảng không gây 500",
  (await call("GET", "/feelings?topic=a&topic=b", { token: A })).status === 200
);

check(
  "Query sai bị từ chối 400 (không fallback im lặng)",
  (await call("GET", "/life/health?date=abc", { token: A })).status === 400 &&
    (await call("GET", "/life/meals?date=2026-13-01", { token: A })).status === 400 &&
    (await call("GET", "/life/tasks?filter=sai", { token: A })).status === 400 &&
    (await call("GET", "/life/tasks?tz=9999", { token: A })).status === 400 &&
    (await call("GET", "/dashboard?month=2026-13", { token: A })).status === 400
);
check(
  "Query hợp lệ vẫn chạy",
  (await call("GET", `/life/health?date=${dstr}`, { token: A })).status === 200 &&
    (await call("GET", `/life/tasks?filter=week&date=${dstr}&now=${dstr}T09:00&tz=540`, { token: A })).status === 200 &&
    (await call("GET", `/dashboard?date=${dstr}&month=${month}`, { token: A })).status === 200
);

const failed = results.filter((r) => !r.ok);
console.log(`\nTỔNG: ${results.length - failed.length}/${results.length} PASS`);
server.close();
process.exit(failed.length ? 1 : 0);
