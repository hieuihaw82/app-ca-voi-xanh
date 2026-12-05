# Triển khai lên cavoixanhkontum.com/hanh-trinh/

App chạy dưới đường dẫn con `/hanh-trinh/` của website. Website (Astro) vẫn ở Cloudflare Pages project `cavoixanhkontum`; app là một **Cloudflare Worker chỉ có static assets**, gắn route `cavoixanhkontum.com/hanh-trinh/*`. Việc tạo Worker và route do repo/phiên quản lý Cloudflare làm; repo này chỉ build ra thư mục tĩnh.

## Build

```bash
npm run verify     # kiểm tra kiểu + test + build thường
npm run build:cf   # build cho Cloudflare
```

`build:cf` cho ra:

```
dist-cf/                 ← thư mục assets của Worker
├── _headers             ← chép từ cloudflare/_headers
└── hanh-trinh/
    ├── index.html
    ├── assets/          ← JS/CSS có mã băm trong tên
    └── audio/voiceover/ ← WAV + manifest.json
```

File nằm sẵn dưới tiền tố `hanh-trinh/` nên Worker phục vụ đúng `/hanh-trinh/...` mà không cần viết lại đường dẫn.

## Đường dẫn gốc

- `vite.config.ts`: `base: '/hanh-trinh/'`. Dev: http://localhost:3000/hanh-trinh/
- Mọi đường dẫn tới tệp tĩnh đi qua `import.meta.env.BASE_URL` (`appBaseUrl()` trong `src/utils/storageKeys.ts`). Test `src/utils/subpath.test.ts` chặn việc viết cứng `/audio/...`, `/assets/...`.
- Xem thử bản build như trên Cloudflare: `python3 -m http.server 3001 --directory dist-cf` rồi mở http://localhost:3001/hanh-trinh/

## Cache (`cloudflare/_headers`)

| Đường dẫn | Cache |
|---|---|
| `/hanh-trinh/assets/*` | 1 năm, immutable (tên có mã băm) |
| `/hanh-trinh/audio/*` | 1 ngày (tên WAV cố định, nội dung đổi khi thu lại giọng) |
| `/hanh-trinh/`, `/hanh-trinh/index.html` | `no-cache` (luôn nhận bản build mới) |

## Dữ liệu trên máy người chơi

App dùng chung origin với website, nên mọi khoá localStorage có tiền tố `cvx-hanh-trinh:` (xem `STORAGE_KEYS`). Không dùng cookie.

## Trước khi gắn vào tên miền thật

Nội dung an toàn (lời thoại, câu hỏi, mẹo) phải được giáo viên duyệt theo `docs/noi-dung-loi-thoai.md`. Trước đó chỉ deploy bản xem thử (workers.dev).
