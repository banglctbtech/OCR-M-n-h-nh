# OCR màn hình — tự host trong Tailscale

Hướng dẫn ngắn cho Ubuntu: chạy app Next.js (OCR + relay SSE) trong Docker **hoặc** systemd, rồi bật HTTPS bằng Tailscale Serve (bắt buộc nếu không phải localhost — trình duyệt chỉ cho `getUserMedia` / `getDisplayMedia` trên ngữ cảnh an toàn).

## Kiến trúc nhanh

| Máy | URL | Việc cần làm |
| --- | --- | --- |
| **Gửi** (có camera / chia sẻ màn hình) | `https://<magicdns>/ocr` | Vẽ nhiều vùng / nạp mẫu Layering → Realtime → cặp nhãn↔ID tự ghi DB |
| **Dữ liệu** | `https://<magicdns>/ocr/data` | Bảng SQLite, export CSV/JSON, gửi sang /view |
| **Nhận** | `https://<magicdns>/view?room=default` | Chỉ xem chữ live (không capture) |

### Multi-region + DB
- Kéo trên preview để tạo **nhiều vùng có tên** (label/value), whitelist (vd. `C`+số), PSM một dòng, preprocess.
- Lưu/nạp **mẫu vùng** (localStorage + export/import JSON). Nút «Nạp mẫu Layering» gần với ảnh mẫu 2Layer…5Layer.
- Ghép cặp label↔value, regex `^C\d{9}$`, chỉ ghi khi đọc giống nhau N lần liên tiếp.
- Bản ghi `{layer, id, time}` lưu **SQLite** tại `OCR_DB_PATH` (volume `ocr_data`). Nếu SQLite lỗi → fallback file JSON. Cursor-hosted preview có thể không bền — self-host trong Tailscale.

Relay dùng **SSE** (`/api/ocr-relay/stream`) + POST (`/api/ocr-relay/publish`), bộ nhớ trong process — **một instance** (`replicas=1`). Host Cursor publish thường không giữ relay/SQLite ổn định; nên self-host trong tailnet.

Biến môi trường quan trọng:

- `OCR_RELAY_TOKEN` — **bắt buộc** cho API relay + `/api/ocr-records`. Để trống = API bị khóa.
- `OCR_DB_PATH` — mặc định `/app/data/ocr-records.sqlite` (volume Docker).
- `APP_PORT` — cổng host (mặc định 3080).

## 1) Chuẩn bị server Ubuntu

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-v2 git
sudo usermod -aG docker $USER   # đăng nhập lại sau lệnh này
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

Clone repo và checkout nhánh có OCR:

```bash
cd /opt
sudo git clone <URL-repo> kickstart
sudo chown -R $USER:$USER /opt/kickstart
cd /opt/kickstart
```

## 2A) Chạy bằng Docker (khuyên dùng)

```bash
cp deploy/ocr-tailscale/.env.example deploy/ocr-tailscale/.env
nano deploy/ocr-tailscale/.env   # đặt OCR_RELAY_TOKEN, APP_PORT, PUBLIC_SITE_URL

docker compose -f deploy/ocr-tailscale/docker-compose.yml --env-file deploy/ocr-tailscale/.env up -d --build
docker compose -f deploy/ocr-tailscale/docker-compose.yml ps
curl -sI http://127.0.0.1:3080/ocr | head -n1
```

Dockerfile gốc của repo (`Dockerfile`) build Next **standalone** và chạy `node server.js` — route SSE relay hoạt động trong cùng process.

## 2B) Chạy bằng systemd (không Docker)

Cần Node.js 22+ trên host:

```bash
cd /opt/kickstart
cp deploy/ocr-tailscale/.env.example deploy/ocr-tailscale/.env
npm ci
npm run build
# Thử: PORT=3080 npm run start

sudo cp deploy/ocr-tailscale/ocr-web.service /etc/systemd/system/
# Sửa User= / WorkingDirectory= trong unit nếu đường dẫn khác
sudo systemctl daemon-reload
sudo systemctl enable --now ocr-web
sudo systemctl status ocr-web
```

## 3) HTTPS trong tailnet — Tailscale Serve

Camera / chia sẻ màn hình **không chạy** trên `http://100.x.y.z` (không phải localhost). Dùng Serve:

```bash
# Proxy HTTPS MagicDNS → app local
sudo tailscale serve --bg 3080

# Xem URL HTTPS
tailscale serve status
```

Mở URL dạng `https://ten-may.tailnet-xxxx.ts.net`.

Cập nhật `PUBLIC_SITE_URL` trong `.env` cho khớp, rồi recreate container nếu cần.

Chỉ cho máy trong tailnet (mặc định Serve). Nếu muốn Funnel công cộng: `tailscale funnel` — cân nhắc bảo mật và luôn đặt `OCR_RELAY_TOKEN`.

## 4) Cách dùng hai máy + nhiều vùng

1. **Máy gửi** (trình duyệt, HTTPS): mở `/ocr`  
   - Bật «Nhiều vùng» → **Nạp mẫu Layering** (hoặc tự kéo ô đỏ như ảnh mẫu)  
   - Chỉnh cặp nhãn/giá trị + regex + số lần ổn định  
   - Bật camera hoặc chia sẻ màn hình → **Realtime**  
   - Khi ID ổn định (`C000000196`…), bản ghi vào SQLite; xem `/ocr/data`  
2. **Máy nhận**: mở `/view?room=<cùng-mã>` → chữ/bảng live (nếu bật gửi relay).

## 5) Kiểm tra relay nhanh (curl)

```bash
# Terminal 1 — nghe SSE
curl -N "http://127.0.0.1:3080/api/ocr-relay/stream?room=test&token=DOI_TOKEN"

# Terminal 2 — đẩy một bản ghi
curl -s -X POST http://127.0.0.1:3080/api/ocr-relay/publish \
  -H 'Content-Type: application/json' \
  -H 'x-ocr-relay-token: DOI_TOKEN' \
  -d '{"room":"test","text":"Xin chào từ curl","confidence":90,"method":"screen"}'
```

## Gỡ / cập nhật

```bash
docker compose -f deploy/ocr-tailscale/docker-compose.yml pull   # nếu dùng image
cd /opt/kickstart && git pull
docker compose -f deploy/ocr-tailscale/docker-compose.yml --env-file deploy/ocr-tailscale/.env up -d --build
```
