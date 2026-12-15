# App Firewall (MVP)

Tường lửa **theo từng ứng dụng** cho Windows, viết bằng Rust. Mọi tiến trình muốn kết nối mạng (đi/đến) phải được người dùng cho phép; ứng dụng chưa biết sẽ bị chặn/hỏi cho đến khi có quyết định; quyết định được lưu thành quy tắc.

> **Thư mục này độc lập** với mã Next.js trong repo. Không cần Node để build phần firewall.

## Kiến trúc

```
app-firewall/
  crates/
    core/             # Rule engine (đa nền tảng): rule, store, event, decision
    ai-advisor/       # Lớp phòng thủ AI: anomaly scorer offline + trait LLM (tắt mặc định)
    windows-backend/  # Windows Filtering Platform (WFP)
    cli/              # Giao diện dòng lệnh (sẵn sàng gắn tray/Tauri sau)
```

Luồng quyết định:

1. `windows-backend` quan sát kết nối (filter ALE + subscription sự kiện mạng).
2. `core::DecisionEngine` khớp quy tắc theo đường dẫn/hash ứng dụng, hướng, host/port → **Allow / Block / Ask**.
3. CLI hỏi người dùng: Allow / Block / Always remember; quy tắc lưu SQLite.
4. `ai-advisor` chỉ **đề xuất** (điểm + lý do); tự động chặn là tùy chọn, **mặc định tắt**.

### Tradeoff quan trọng (WFP)

**Chặn thật sự cho đến khi người dùng trả lời** cần **callout driver** WFP (kernel) để `FWP_ACTION_BLOCK` / pend classify. MVP này dùng **block-then-prompt**:

- Filter ALE (`ALE_AUTH_CONNECT` / `ALE_AUTH_RECV_ACCEPT`) + `FWPM_CONDITION_ALE_APP_ID` chặn app lạ.
- Subscription sự kiện mạng phát hiện drop/connect mới → UI hỏi.
- Khi Allow, thêm filter permit (và có thể lưu rule).

**Hướng tương lai:** callout driver để pend quyết định trong kernel cho đến khi user-mode trả lời.

## Thành phần

| Crate | Vai trò |
|-------|---------|
| `afw-core` | Rule (path/hash, hướng, host/port, allow/block/ask), SQLite/JSON store, event log, decision flow |
| `afw-ai-advisor` | Scorer bất thường offline (baseline theo app: đích, port, dung lượng, giờ); trait `ReputationProvider` / LLM stub (metadata only, off by default) |
| `afw-windows-backend` | `FwpmEngineOpen`, filter ALE, mô hình net event |
| `afw-cli` (`afw`) | Prompt CLI + `rules` / `log` / `advise` / `run` |

## Build trên Windows

Yêu cầu:

- Rust toolchain ổn định (stable)
- Target `x86_64-pc-windows-msvc` hoặc `x86_64-pc-windows-gnu`
- Quyền **Administrator** khi chạy backend WFP thật

```powershell
cd app-firewall
rustup target add x86_64-pc-windows-msvc
cargo build --release
# binary: target\release\afw.exe
```

Kiểm tra biên dịch cross từ Linux (không chạy được WFP):

```bash
cd app-firewall
rustup target add x86_64-pc-windows-gnu
# Cần mingw-w64 linker, ví dụ: apt install gcc-mingw-w64-x86-64
cargo check --target x86_64-pc-windows-gnu -p afw-windows-backend
```

## Chạy

Dữ liệu mặc định: `%LOCALAPPDATA%\app-firewall` (Windows) hoặc `~/.config/app-firewall` / `$XDG_CONFIG_HOME/app-firewall` (Unix). Ghi đè bằng `--data-dir` hoặc biến môi trường `AFW_DATA_DIR`.

```bash
cd app-firewall

# Prompt một kết nối (chạy được trên Linux để demo quyết định)
cargo run -p afw-cli -- prompt --app /usr/bin/curl --host example.com --port 443

# Quản lý quy tắc
cargo run -p afw-cli -- rules add --app "C:\\Program Files\\App\\app.exe" --action allow
cargo run -p afw-cli -- rules list
cargo run -p afw-cli -- rules remove <id>

# Nhật ký kết nối
cargo run -p afw-cli -- log list
cargo run -p afw-cli -- log clear

# Gợi ý AI (scorer cục bộ; LLM off)
cargo run -p afw-cli -- advise --app /usr/bin/curl --host evil.test --port 4443 --bytes 99999

# Vòng lặp runtime (trên Linux: simulation; trên Windows: mở WFP engine)
cargo run -p afw-cli -- run
# Bật LLM stub + auto-block (không khuyến nghị trừ khi hiểu rõ):
cargo run -p afw-cli -- run --enable-llm --auto-block
```

Biến môi trường LLM (khi bật): `AFW_LLM_ENDPOINT`, `AFW_LLM_API_KEY` — MVP **không** gọi HTTP thật; chỉ khung pluggable.

## Kiểm thử

Đã chạy / kỳ vọng trên Linux:

```bash
cd app-firewall
cargo test -p afw-core -p afw-ai-advisor -p afw-windows-backend
```

| Thành phần | Trên Linux | Trên Windows thật |
|------------|------------|-------------------|
| `afw-core` unit tests | **Đã kiểm thử** | Giống Linux |
| `afw-ai-advisor` scorer / settings / provider stub | **Đã kiểm thử** | Giống Linux |
| `windows-backend` FilterPlan / event mapping / simulation | **Đã kiểm thử** (stub) | Cần máy Windows + Admin |
| `FwpmEngineOpen` / `FwpmFilterAdd` / net subscribe thật | **Không chạy được** — chỉ `cargo check` target Windows | **Chưa kiểm thử runtime trong CI** |
| Callout driver block-until-answer | Chưa có | Future work |

## Giới hạn (MVP)

- Không có callout driver → không pend kết nối trong kernel đến khi user trả lời; có thể có race (drop trước, allow sau).
- Subscription net event trên Windows còn stub callback (cần hoàn thiện trampoline `FwpmNetEventSubscribe`).
- CLI trước; chưa có tray/Tauri.
- LLM/reputation chỉ là interface + stub, mặc định tắt.
- Hash binary tùy chọn; chưa giám sát đổi file liên tục.
- Chưa hỗ trợ quy tắc theo publisher certificate / AppContainer đầy đủ.

## Bảo mật & quyền riêng tư

- AI/remote provider **chỉ được nhận metadata kết nối** (path, hash, host, port, hướng, protocol, bytes) — **không** payload, header body, hay nội dung file.
- Remote provider **tắt mặc định**.
- `auto_block_on_recommend` **tắt mặc định** — AI chỉ khuyến nghị.
- Rule store và log nằm local trên máy người dùng.
- Chạy WFP cần quyền cao; phân quyền Admin phải được giải thích rõ cho người dùng cuối.
- Không gửi telemetry trong MVP.

## Lộ trình

1. Hoàn thiện callback `FwpmNetEventSubscribe` và gắn filter condition `ALE_APP_ID` đầy đủ trên Windows.
2. WFP **callout driver** cho block-until-user-answers.
3. Tray / Tauri GUI dùng lại `prompt` / `decide_with_advice`.
4. HTTP client thật cho `LlmReputationProvider` (opt-in, metadata-only).
5. Giám sát thay đổi hash binary + quy tắc theo chữ ký số.
6. Import/export policy, chế độ silent allowlist doanh nghiệp.

## License

MIT
