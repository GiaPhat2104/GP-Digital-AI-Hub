# GP Digital AI Assistant Hub

Trung tâm **AI Assistant Hub** độc lập của **GP DIGITAL (Nguyễn Phan Gia Phát)** — tích hợp:
- **Chat Hub**: Trợ lý AI song ngữ (VI/EN) với kiến trúc 3 tầng (**Qdrant RAG + Gemini → Gemini Direct → Local Engine**).
- **Knowledge RAG**: Quản lý tài liệu Markdown/Text, tải lên `.md/.txt`, đồng bộ vector 768 chiều lên Qdrant.
- **Leads CRM**: Lưu trữ khách hàng tiềm năng ngay từ hội thoại, đổi trạng thái, xuất CSV.
- **Analytics**: Thống kê lượt chat, độ trễ trung bình, tỷ lệ trúng RAG và chủ đề nổi bật.
- **Settings & Embed Widget**: Cấu hình thương hiệu trợ lý AI và sinh mã nhúng `<iframe>` cho mọi website.

---

## Kiến trúc thư mục

```text
gp-digital-ai-hub/
├── api/                 # Vercel Serverless Functions (wrapper nhẹ)
├── knowledge/           # Tài liệu tri thức Markdown dùng cho RAG
├── public/              # Assets tĩnh (logo, avatar, banner, _redirects)
├── scripts/             # Script ingest vector lên Qdrant
├── server/              # HTTP server production Node.js (zero-dependency)
├── src/                 # Giao diện React 19 + Vite 6 + Tailwind v4
├── Dockerfile           # Multi-stage Node 22 build
├── docker-compose.yml   # Chạy Hub + tuỳ chọn Qdrant local
├── vercel.json          # Cấu hình rewrite & cache header cho Vercel
└── .env.example         # Mẫu biến môi trường
```

---

## Cấu hình biến môi trường

Sao chép `.env.example` thành `.env.local` (chạy local) hoặc `.env` (Docker / VPS):

| Biến | Bắt buộc | Mô tả |
| --- | --- | --- |
| `GEMINI_API_KEY` | Khuyến nghị | API key từ Google AI Studio (`gemini-2.0-flash` + `gemini-embedding-001`) |
| `QDRANT_URL` | Tuỳ chọn | URL cluster Qdrant Cloud hoặc `http://qdrant:6333` khi dùng Docker |
| `QDRANT_API_KEY` | Tuỳ chọn | API key của Qdrant Cloud (bỏ trống nếu Qdrant local) |
| `QDRANT_COLLECTION` | Tuỳ chọn | Tên collection vector (mặc định: `gp_digital_knowledge`) |
| `PORT` | Tuỳ chọn | Cổng chạy server Node (`3001` khi dev, `3000` trong Docker) |
| `ADMIN_PIN` | Tuỳ chọn | Mã PIN quản trị nếu muốn bảo vệ cấu hình |

> **Lưu ý:** Ngay cả khi chưa cấu hình `GEMINI_API_KEY` hoặc `QDRANT_URL`, hệ thống vẫn hoạt động hoàn chỉnh nhờ **Local Engine** trả lời thông minh theo tri thức GP DIGITAL.

---

## 1. Chạy phát triển Local

Yêu cầu: **Node.js >= 20**.

```bash
npm install
cp .env.example .env.local
```

Mở **2 terminal**:
- Terminal 1 — Backend API (`http://localhost:3001`):
  ```bash
  npm start
  ```
- Terminal 2 — Frontend Vite (`http://localhost:5173`, tự proxy `/api` về `3001`):
  ```bash
  npm run dev
  ```

Kiểm tra nhanh dữ liệu chunk trước khi đẩy lên Qdrant:
```bash
npm run ingest:dry
```

Đẩy tài liệu tri thức lên Qdrant:
```bash
npm run ingest
```

---

## 2. Triển khai Node.js / VPS (PM2 hoặc systemd)

```bash
npm ci
npm run build
PORT=3000 NODE_ENV=production npm start
```

Server `node server/index.mjs` tự phục vụ cả static build (`dist/`) lẫn toàn bộ API (`/api/*`) trên cùng một cổng và tự tạo thư mục `data/` để lưu leads, tài liệu tuỳ chỉnh, cài đặt và thống kê.

Ví dụ chạy bằng PM2:
```bash
pm2 start server/index.mjs --name gp-digital-ai-hub
pm2 save
```

---

## 3. Triển khai bằng Docker Compose (kèm tuỳ chọn Qdrant local)

### Chế độ A — Chỉ chạy Hub (dùng Qdrant Cloud hoặc Local Engine)
```bash
cp .env.example .env
# Điền GEMINI_API_KEY / QDRANT_URL / QDRANT_API_KEY nếu có
docker compose up -d --build
```
Truy cập: `http://localhost:3000`.

### Chế độ B — Chạy Hub + Qdrant tự host trên cùng máy
1. Trong `.env`, đặt:
   ```env
   QDRANT_URL=http://qdrant:6333
   QDRANT_API_KEY=
   QDRANT_COLLECTION=gp_digital_knowledge
   ```
2. Khởi chạy kèm profile `qdrant`:
   ```bash
   docker compose --profile qdrant up -d --build
   ```
3. Nạp tài liệu tri thức vào Qdrant:
   ```bash
   docker compose exec hub npm run ingest
   ```

Dữ liệu hội thoại/leads được lưu bền vững trong Docker volume `hub_data`, dữ liệu vector trong `qdrant_storage`.

---

## 4. Triển khai lên Vercel

1. Push thư mục `gp-digital-ai-hub` lên Git repository (GitHub/GitLab).
2. Vào **Vercel → New Project**, chọn repo.
3. Cấu hình Build:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Thêm Environment Variables (`GEMINI_API_KEY`, `QDRANT_URL`, `QDRANT_API_KEY`, `QDRANT_COLLECTION`).
5. Nhấn **Deploy**. File `vercel.json` đã định tuyến sẵn `/api/*` tới `api/*.ts` và SPA fallback về `index.html`.

---

## 5. Triển khai lên Netlify (Static + Local Fallback)

1. Push repo lên Git và kết nối vào **Netlify**.
2. Cấu hình:
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
3. File `public/_redirects` đã có quy tắc `/* /index.html 200` cho SPA routing.
4. Khi triển khai thuần static trên Netlify (không có backend `/api/*`), giao diện tự động chuyển sang **client-side Local Engine** lưu bằng `localStorage` để vẫn chat, quản lý tri thức, leads và cài đặt mượt mà.

---

## Liên hệ GP DIGITAL

- **Founder:** Nguyễn Phan Gia Phát
- **Hotline / Zalo:** [0915 478 788](https://zalo.me/0915478788)
- **Email:** [phatgia210406@gmail.com](mailto:phatgia210406@gmail.com)
- **Facebook:** [GP DIGITAL](https://www.facebook.com/share/1Fe2fcXYem/?mibextid=wwXIfr)
- **LinkedIn:** [Nguyễn Phan Gia Phát](https://www.linkedin.com/in/gia-ph%C3%A1t-212229449/)
