# TableSnap — Chrome Web Store Listing & Deployment Kit

Bộ tài liệu và hình ảnh hoàn chỉnh theo quy chuẩn chính thức của **Google Chrome Web Store** để triển khai tiện ích **TableSnap**.

---

## 1. Thông tin tổng quan (Store Metadata)

| Trường thông tin | Quy định Google | Nội dung khuyến nghị (Tiếng Anh & Tiếng Việt) |
| :--- | :--- | :--- |
| **Extension Name** | Tối đa 45 ký tự | `TableSnap - Web Table to CSV & Schema` (38 ký tự) |
| **Short Description** | Tối đa 132 ký tự | `Inspect rendered web tables, validate columns against your schema, and export clean, formula-safe CSV reports 100% locally.` (122 ký tự) |
| **Primary Category** | Danh mục chính | `Developer Tools` (Công cụ cho nhà phát triển) hoặc `Productivity` (Năng suất) |
| **Secondary Category**| Danh mục phụ | `Workflow & Planning` |
| **Language** | Ngôn ngữ | `English` (Mặc định toàn cầu) |
| **Pricing** | Giá | `Free` (Miễn phí) |

---

## 2. Mô tả chi tiết (Detailed Description)

### Bản tiếng Anh (English - Khuyên dùng làm mô tả chính):

```markdown
Turn recurring web tables into reliable, schema-validated CSV reports with one click — 100% locally and privately.

Tired of copying messy tables from web dashboards, losing leading zeros (e.g., SKU "000184" turning into "184"), or dealing with broken nested headers? TableSnap gives you a lightweight, developer-grade inspector to extract, validate, and clean web tables on the fly.

✦ KEY FEATURES

1. One-Click Table Inspector:
• Hover over any rendered HTML table or ARIA data grid to inspect rows and columns instantly.
• Handles complex nested headers (rowspan & colspan) without duplicating labels.
• Supports modern dynamic SPAs (React, Vue, Angular, AG Grid, MUI DataGrid).

2. Reusable Schema Validation:
• Define expected columns and data types (Text, Number, Date, Boolean, Custom Regex).
• Instantly detect column drift: warns you if a column is missing, extra, or renamed.
• Preserves leading zeros for SKUs, phone numbers, and product codes.

3. Clean, Formula-Safe CSV Export:
• Generates UTF-8 RFC 4180 compliant CSV files ready for Excel, Google Sheets, or Pandas.
• Built-in CSV Injection Guard: automatically sanitizes formula triggers (=, +, -, @) to prevent spreadsheet security exploits.

4. 100% Local-First Privacy:
• Table capture and processing happen exclusively inside your browser memory.
• ZERO data uploaded to external servers. No cookies, session tokens, or query parameters are ever read or transmitted.

✦ HOW TO USE IN 3 EASY STEPS

1. Navigate to any webpage containing a table you need to capture.
2. Click the TableSnap extension icon and click "Select a table".
3. Click the target table to inspect, validate against your saved schema, and hit "Export CSV".

✦ PRIVACY & PERMISSIONS
TableSnap only operates when you explicitly click the extension:
• activeTab: Used solely to detect and inspect the visible table element when requested.
• storage: Used to save your schema definitions and preferences locally on your computer.
• downloads: Used to save the generated CSV file directly to your downloads folder.
• scripting: Used to calculate the bounding box for table selection.

Website: https://hipppo.vercel.app/tablesnap
Support & Source: https://github.com/conghiep1997/TableSnap
```

---

## 3. Thư mục hình ảnh chuẩn Chrome Web Store (Graphic Assets)

Toàn bộ hình ảnh đã được tạo sẵn với độ phân giải và tỉ lệ chuẩn xác trong thư mục:
`platform-frontend/public/assets/tablesnap-store/`

### A. Bộ Icons tiện ích (Extension Icons)
- **`icon16.png`** (16 x 16 px) — Hiển thị trên thanh Favicon và danh sách tiện ích.
- **`icon32.png`** (32 x 32 px) — Hiển thị trên màn hình Retina / Windows Taskbar.
- **`icon48.png`** (48 x 48 px) — Hiển thị trong trang quản lý tiện ích (`chrome://extensions`).
- **`icon128.png`** (128 x 128 px) — Hiển thị trên trang chi tiết Chrome Web Store & lúc cài đặt.

### B. Ảnh quảng bá (Promotional Tiles)
- **`promo-small-440x280.png`** (`440 x 280 px`) — **Bắt buộc**: Dùng khi Chrome Web Store hiển thị tiện ích trong kết quả tìm kiếm và mục gợi ý.
- **`promo-marquee-1400x560.png`** (`1400 x 560 px`) — Dùng làm banner nổi bật (Featured Banner) trên trang chủ Chrome Web Store.

### C. Ảnh chụp màn hình tính năng (Screenshots - 1280 x 800 px, chuẩn 16:10)
1. **`screenshot-1-select-table.png`**:
   *Nội dung:* Minh họa tính năng Hover & Snap bàn làm việc trên trang web bất kỳ, nhận diện cấu trúc hàng/cột và giữ nguyên số 0 đầu (leading zero).
2. **`screenshot-2-validate-schema.png`**:
   *Nội dung:* Minh họa kiểm tra chất lượng dữ liệu thời gian thực (Live Quality Check), khớp cột và phát hiện lệch cấu trúc.
3. **`screenshot-3-clean-csv-export.png`**:
   *Nội dung:* Minh họa file CSV chuẩn UTF-8, mã hóa an toàn chống tấn công Macro Formula Injection.
4. **`screenshot-4-local-first-privacy.png`**:
   *Nội dung:* Cam kết bảo mật 100% Local-First, không gửi dữ liệu ra máy chủ bên ngoài.

---

## 4. Giải trình quyền cho Google (Permissions Justification)

Khi gửi tiện ích lên Google Developer Console, bạn sẽ được yêu cầu giải trình mục đích sử dụng từng quyền trong tab **Privacy Practices**:

1. **`activeTab`**:
   > *"Required to temporarily access the currently visible tab only when the user invokes the extension to select a rendered table on the page. It does not monitor background browsing."*
2. **`storage`**:
   > *"Used to save user-defined table schemas, column aliases, and export preferences locally in the browser's chrome.storage API."*
3. **`downloads`**:
   > *"Used to deliver the clean, exported CSV file directly to the user's local Downloads directory."*
4. **`scripting`**:
   > *"Used to inject the temporary visual table inspector highlight box when the user triggers the 'Select Table' action."*

---

## 5. Hướng dẫn từng bước nộp lên Chrome Web Store (Deployment Walkthrough)

1. **Đóng gói file ZIP:**
   - Trong repository `TableSnap`, chạy:
     ```bash
     npm run build
     ```
   - Lấy file ZIP tạo ra trong thư mục `dist/` (ví dụ `tableschema-v1.0.1.zip`).
2. **Truy cập Google Chrome Developer Dashboard:**
   - Mở [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
   - Đăng nhập bằng tài khoản Google của bạn (nếu là tài khoản mới lần đầu, Google thu phí đăng ký 1 lần là $5 USD).
3. **Thêm tiện ích mới (New Item):**
   - Bấm nút **"+ New Item"** (Góc trên bên phải).
   - Kéo thả file `tableschema-v1.0.1.zip` vào.
4. **Điền thông tin Listing:**
   - **Product details:** Dán Name, Short description, Detailed description từ mục 1 & 2 ở trên.
   - **Graphic assets:**
     - Tải `icon128.png` lên mục Store Icon.
     - Tải 4 file `screenshot-1` đến `screenshot-4` lên mục Screenshots.
     - Tải `promo-small-440x280.png` lên mục Small promo tile.
     - Tải `promo-marquee-1400x560.png` lên mục Marquee promo tile.
5. **Điền Privacy practices:**
   - **Single purpose:** Dán câu tóm tắt ở mục 4.
   - **Permission justification:** Dán giải trình 4 quyền ở mục 4.
   - **Data usage:** Tích chọn *"I do not collect or use user data"* (Cam kết không thu thập dữ liệu).
6. **Submit for Review:**
   - Nhấn **Submit for Review**.
   - Thời gian xét duyệt của Google thông thường từ 24 đến 48 giờ làm việc. Khi được duyệt, tiện ích sẽ xuất hiện công khai trên Chrome Web Store!
