/* Service worker của enquei.com/projects/ (phạm vi /projects/).
 * Mục tiêu: đủ để cài thành ứng dụng Android (TWA), và AN TOÀN:
 * - Trang HTML luôn lấy từ mạng trước, không bao giờ phục vụ bản cũ khi còn mạng.
 * - Chỉ khi mất mạng mới hiện trang offline.html.
 * - Không lưu sẵn các trang ứng dụng (có trang nặng vài MB); chỉ lưu trang offline và biểu tượng.
 * Đổi số phiên bản CACHE khi sửa danh sách bên dưới. */
const CACHE = 'enquei-projects-v1';
const OFFLINE_URL = '/projects/offline.html';
const PRECACHE = [
	OFFLINE_URL,
	'/projects/assets/icons/icon-192.png',
	'/projects/assets/icons/icon-512.png',
	'/projects/assets/icons/icon-maskable-512.png',
	'/projects/assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim()),
	);
});

self.addEventListener('fetch', (event) => {
	const req = event.request;
	if (req.method !== 'GET') return;
	const url = new URL(req.url);
	if (url.origin !== self.location.origin) return; // Google Fonts... đi thẳng ra mạng

	// Trang HTML: mạng trước, mất mạng mới dùng trang offline.
	if (req.mode === 'navigate') {
		event.respondWith(
			fetch(req).catch(() => caches.match(OFFLINE_URL).then((r) => r || Response.error())),
		);
		return;
	}

	// Biểu tượng đã lưu: dùng bản trong bộ nhớ. Mọi thứ khác: để trình duyệt tự xử lý.
	if (PRECACHE.includes(url.pathname)) {
		event.respondWith(caches.match(req).then((r) => r || fetch(req)));
	}
});
