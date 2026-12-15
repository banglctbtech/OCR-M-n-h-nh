# OCR màn hình

Ứng dụng Next.js đọc chữ từ camera / chia sẻ màn hình bằng **Tesseract.js** (`vie` + `eng`) ngay trên trình duyệt. Hỗ trợ nhiều vùng có tên, ghép cặp nhãn↔ID, realtime, lưu SQLite, và xem kết quả trên máy khác qua SSE.

> Repo này cũng chứa bản xem thử marketing/CMS TBTech; phần OCR là mục tiêu chính khi deploy Tailscale bên dưới.

## Tính năng

- **Camera** (`getUserMedia`) và **chia sẻ màn hình** (`getDisplayMedia`) — so sánh song song
- **Realtime OCR** (chu kỳ 1–3 giây), bỏ qua khung không đổi, overlay hộp chữ
- **Nhiều vùng có tên**: kéo/vẽ, đổi kích thước, xóa; whitelist charset, một dòng/khối, tiền xử lý xám/tương phản
- **Mẫu vùng**: lưu localStorage, export/import JSON, nút «Nạp mẫu Layering»
- **Ghép cặp** label ↔ value (vd. `2Layer` ↔ `C000000196`), regex, ổn định N lần đọc giống nhau
- **Cơ sở dữ liệu** SQLite (volume Docker) qua API; bảng `/ocr/data` (export CSV/JSON)
- **Relay SSE**: máy gửi đẩy chữ → máy nhận `/view` (cùng mã phòng + token)

## Trang chính

| Đường dẫn | Vai trò |
| --- | --- |
| `/ocr` | Máy gửi — capture + OCR multi-region + (tuỳ chọn) gửi relay / ghi DB |
| `/ocr/data` | Bảng bản ghi layer ↔ ID, làm mới, export, gửi sang `/view` |
| `/view` | Máy nhận — chỉ xem chữ live (không dùng camera) |

## Chạy local

```bash
npm install
cp .env.example .env.local
# Bắt buộc cho API OCR: đặt OCR_RELAY_TOKEN=... (để trống = API bị khóa)
# Tuỳ chọn CMS: ADMIN_PASSWORD=...
npm run dev
```

Mở [http://127.0.0.1:3847/ocr](http://127.0.0.1:3847/ocr).

Build production:

```bash
npm run build
npm run start
```

## Biến môi trường

| Biến | Bắt buộc? | Mô tả |
| --- | --- | --- |
| `OCR_RELAY_TOKEN` | **Có** (cho API OCR) | Shared secret cho `/api/ocr-relay/*` và `/api/ocr-records`. Không set → API khóa (fail closed). Máy gửi/nhận nhập cùng token trên UI. |
| `OCR_DB_PATH` | Không | Đường dẫn file SQLite (mặc định `data/ocr-records.sqlite`). |
| `ADMIN_PASSWORD` | Chỉ nếu dùng CMS/admin | Seed user admin khi chưa có user. |
| `DATABASE_URL` | Không | Postgres cho CMS; không có thì dùng file store. |
| `APP_PORT` | Không | Cổng host Docker (mặc định `3080`). |
| `PUBLIC_SITE_URL` | Không | URL công khai (MagicDNS sau Tailscale Serve). |

Không commit file `.env` / `.env.local` — chỉ dùng `.env.example` và `deploy/ocr-tailscale/.env.example`.

## Deploy Tailscale (Ubuntu + Docker)

Chi tiết tiếng Việt: **[deploy/ocr-tailscale/README.md](deploy/ocr-tailscale/README.md)**.

Tóm tắt:

```bash
cp deploy/ocr-tailscale/.env.example deploy/ocr-tailscale/.env
# Đặt OCR_RELAY_TOKEN (bắt buộc), APP_PORT, PUBLIC_SITE_URL

docker compose -f deploy/ocr-tailscale/docker-compose.yml \
  --env-file deploy/ocr-tailscale/.env up -d --build

# HTTPS trong tailnet (cần cho camera / getDisplayMedia ngoài localhost)
sudo tailscale serve --bg 3080
tailscale serve status
```

- Máy gửi: `https://<magicdns>/ocr`
- Dữ liệu: `https://<magicdns>/ocr/data`
- Máy nhận: `https://<magicdns>/view?room=default`

Có unit systemd thay thế Docker: `deploy/ocr-tailscale/ocr-web.service`.

Volume Docker `ocr_data` giữ file SQLite. Relay SSE chỉ ổn định với **một** instance Node.

## Ghi chú bảo mật

- API OCR **fail closed** khi thiếu `OCR_RELAY_TOKEN`.
- Host Cursor publish có thể không bền cho SQLite/SSE — nên self-host trong Tailscale cho realtime + DB.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Tesseract.js (browser)
- better-sqlite3 (bản ghi OCR; fallback JSON nếu native module lỗi)
