
sw.js
۱۰۰٪
// Service Worker با پشتیبانی آفلاین — یک نسخه از خودِ اپ (پوستهٔ اصلی) را روی گوشی ذخیره می‌کند
// تا وقتی اینترنت قطع است، به‌جای پیام خطای مرورگر، خودِ اپ باز شود.
// نکته: قابلیت‌هایی که به اینترنت نیاز دارند (همگام‌سازی Supabase، تلگرام، بله، پیامک، Google Calendar)
// طبیعتاً بدون اینترنت کار نمی‌کنند، اما خودِ صفحات و فرم‌ها باز می‌شوند.
//
// مهم: این Service Worker فقط درخواست‌های مربوط به خودِ همین سایت (فایل‌های اپ) را مدیریت می‌کند.
// درخواست‌های به سایت‌های دیگر (Supabase، تلگرام، بله، Google، بررسی اتصال اینترنت و ...)
// دست‌نخورده و طبیعی رها می‌شوند تا رفتار درست (از جمله شکست‌خوردن واقعی هنگام قطعی اینترنت) حفظ شود.
//
// نسخهٔ ۴ — تغییرها نسبت به نسخهٔ ۳:
//  • آنلاین: هر بار با سرور «تطبیق» می‌دهد (cache: 'no-cache')؛ در GitHub Pages فایل‌ها تا ۱۰ دقیقه در کش مرورگر می‌ماند
//    و بدون این، اصلاح‌های امنیتی دیرتر به گوشی‌ها می‌رسید.
//  • فقط پاسخ‌های سالم (۲۰۰) در کش ذخیره می‌شود؛ پاسخ خطا (۴۰۴/۵۰۰) کش نمی‌شود تا نسخهٔ سالمِ آفلاین را خراب نکند.
//  • اگر فایلی کش نبود، فقط برای «باز کردن صفحه» (navigate) صفحهٔ اصلی برگردانده می‌شود، نه برای عکس/اسکریپت و ...
//  • فایل اختیاریِ supabase.js (نسخهٔ محلی کتابخانه) هم کش می‌شود؛ نبودنِ آن نصب را خراب نمی‌کند.
//  • هیچ داده‌ای از Supabase/ربات‌ها اینجا کش نمی‌شود (آن‌ها درخواست به سایت دیگرند).

const CACHE_NAME = 'clinic-app-v4';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png',
  './supabase.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // تک‌تک اضافه می‌شود تا نبودنِ یک فایل (مثلاً supabase.js) کل نصب را لغو نکند
      .then((cache) => Promise.allSettled(APP_SHELL.map((u) => cache.add(new Request(u, { cache: 'reload' })))))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    // درخواست به سایت دیگری است (Supabase, gstatic, api.telegram.org, tapi.bale.ai,
    // script.google.com, accounts.google.com, ...) — دست نمی‌زنیم، بگذار طبیعی رفتار کند
    return;
  }

  event.respondWith(
    fetch(new Request(event.request, { cache: 'no-cache' }))
      .then((res) => {
        // آنلاین: نسخهٔ تازه را می‌گیریم و فقط اگر سالم بود کش را به‌روز می‌کنیم
        if (res && res.ok && res.type === 'basic') {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        // آفلاین: از کش؛ اگر آن درخواست کش نشده بود و کاربر «صفحه» را باز کرده، صفحهٔ اصلی اپ
        caches.match(event.request).then((cached) =>
          cached || (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())
        )
      )
  );
});
در حال نمایش sw.js.
