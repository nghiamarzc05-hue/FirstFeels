const CACHE_NAME = "firstfeels-shell-v7";
const PRECACHE_ASSETS = [];
const SHELL_URLS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png",
];

const extractBundleAssetsFromHtml = (html) => {
  if (typeof html !== "string" || !html) return [];
  const matches = html.match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g);
  return matches ? Array.from(new Set(matches)) : [];
};

const offlineFallbackHtml = () =>
  new Response(
    `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FirstFeels — Đang ngoại tuyến</title>
<style>body{font-family:system-ui,-apple-system,sans-serif;background:#fbf6f4;color:#2f2226;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center}.box{max-width:360px;background:#fff;border-radius:20px;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,.06)}button{margin-top:14px;padding:10px 18px;border-radius:999px;border:none;background:#d27586;color:#fff;font-weight:600;cursor:pointer}</style></head>
<body><div class="box"><h2>FirstFeels đang ngoại tuyến</h2><p>Chưa thể tải lại trang lúc này. Khi có mạng trở lại, bạn bấm thử lại nhé.</p><button onclick="location.reload()">Thử tải lại</button></div></body>
</html>`,
    {
      status: 503,
      statusText: "Service Unavailable",
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        const baseUrls = Array.from(new Set([...SHELL_URLS, ...PRECACHE_ASSETS]));
        const discoveredBundles = new Set();

        await Promise.allSettled(
          baseUrls.map(async (url) => {
            try {
              const res = await fetch(url, { cache: "reload" });
              if (!res || !res.ok || res.status !== 200) return;
              if (url === "/index.html" || url === "/") {
                try {
                  const html = await res.clone().text();
                  for (const assetUrl of extractBundleAssetsFromHtml(html)) {
                    if (!baseUrls.includes(assetUrl)) {
                      discoveredBundles.add(assetUrl);
                    }
                  }
                } catch {
                  // Bỏ qua lỗi đọc HTML
                }
              }
              await cache.put(url, res);
            } catch (err) {
              console.warn(
                "[FirstFeels SW] Không cache được tài nguyên shell:",
                url,
                err?.message || err
              );
            }
          })
        );

        if (discoveredBundles.size > 0) {
          await Promise.allSettled(
            Array.from(discoveredBundles).map(async (assetUrl) => {
              try {
                const res = await fetch(assetUrl, { cache: "reload" });
                if (res && res.ok && res.status === 200) {
                  await cache.put(assetUrl, res);
                }
              } catch (err) {
                console.warn(
                  "[FirstFeels SW] Không cache được bundle:",
                  assetUrl,
                  err?.message || err
                );
              }
            })
          );
        }
      })
      .catch((err) => {
        console.warn(
          "[FirstFeels SW] Không mở được cache khi cài đặt:",
          err?.message || err
        );
      })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .catch((err) => {
        console.warn("[FirstFeels SW] Dọn cache cũ thất bại:", err?.message || err);
      })
  );
  self.clients.claim();
});

const isDevAsset = (pathname) =>
  pathname.startsWith("/@") ||
  pathname.startsWith("/src/") ||
  pathname.startsWith("/node_modules/");

const isStaticAsset = (pathname) =>
  pathname.startsWith("/assets/") ||
  /\.(?:js|css|png|jpg|jpeg|webp|svg|woff2?|webmanifest|ico)$/i.test(pathname);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) {
    return;
  }
  if (isDevAsset(url.pathname)) {
    return;
  }

  // HTML navigation: Network-first with guaranteed offline app-shell / HTML fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const contentType = response?.headers?.get("content-type") || "";
          if (
            response &&
            response.ok &&
            response.type === "basic" &&
            contentType.includes("text/html")
          ) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put("/", copy))
              .catch((err) =>
                console.warn(
                  "[FirstFeels SW] Cache put '/' failed:",
                  err?.message || err
                )
              );
          }
          return response;
        })
        .catch(() =>
          caches
            .match("/")
            .catch(() => null)
            .then((cached) => cached || caches.match("/index.html").catch(() => null))
            .then((cached) => cached || offlineFallbackHtml())
        )
    );
    return;
  }

  // Static shell & build assets: Stale-While-Revalidate (tolerant of cache errors)
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches
        .match(request)
        .catch(() => undefined)
        .then((cached) => {
          const networkFetch = fetch(request)
            .then((response) => {
              if (
                response &&
                response.ok &&
                response.status === 200 &&
                (response.type === "basic" || response.type === "cors")
              ) {
                const copy = response.clone();
                caches
                  .open(CACHE_NAME)
                  .then((cache) => cache.put(request, copy))
                  .catch((err) =>
                    console.warn(
                      "[FirstFeels SW] Cache asset failed:",
                      err?.message || err
                    )
                  );
              }
              return response;
            })
            .catch(() => cached || new Response("", { status: 503 }));
          return cached || networkFetch;
        })
    );
    return;
  }

  event.respondWith(
    fetch(request).catch(() =>
      caches
        .match(request)
        .catch(() => undefined)
        .then((cached) => cached || new Response("", { status: 503 }))
    )
  );
});

self.addEventListener("push", (event) => {
  let payload = {
    title: "FirstFeels",
    body: "Bạn có một thẻ Lần đầu đang chờ viết phần Sau.",
    url: "/",
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    }
  } catch (err) {
    console.warn("[FirstFeels SW] Push payload không phải JSON:", err?.message || err);
    if (event.data) {
      payload.body = event.data.text();
    }
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { url: payload.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = new URL(
    event.notification.data?.url || "/",
    self.location.origin
  ).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (clients) => {
        for (const client of clients) {
          if (client.url.startsWith(self.location.origin)) {
            if (client.url !== targetUrl && "navigate" in client) {
              try {
                await client.navigate(targetUrl);
              } catch (err) {
                console.warn(
                  "[FirstFeels SW] Không chuyển được link thông báo:",
                  err?.message || err
                );
              }
            }
            if ("focus" in client) return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return null;
      })
  );
});
