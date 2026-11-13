---
name: superpowers
description: Framework kỹ năng agent (obra/superpowers): brainstorming → writing-plans → TDD → subagent-driven-development → requesting-code-review → finishing-a-development-branch. Gọi khi cần phương pháp phát triển có cấu trúc cho tính năng UI mới.
---

# Superpowers — Agentic Skills Framework (Frontend)

Nguồn: [obra/superpowers](https://github.com/obra/superpowers) — framework kỹ năng agent và phương pháp phát triển phần mềm.

## Quy trình cơ bản

Khi bắt đầu một tác vụ phi thường (tính năng UI mới, thay đổi thành phần, restructure frontend), agent **không nhảy thẳng vào code**. Thay vào đó:

1. **brainstorming** — Mở ra ý định thực sự trước khi xây dựng. Đặt câu hỏi mở, thu hẹp yêu cầu, thiết kế phương án, và cần được con người phê duyệt tài liệu thiết kế trước khi build.
2. **writing-plans** — Viết kế hoạch triển khai chi tiết, chia thành các task nhỏ, mỗi task có file, giao diện, kiểm thử, lệnh chạy, commit. Lưu tại `docs/superpowers/plans/YYYY-MM-DD-<tên-tính-năng>.md`.
3. **subagent-driven-development** — Thực hiện kế hoạch bằng cáchispatch subagent mới cho mỗi task, review sau mỗi task, rồi review toàn branch ở cuối.
4. **test-driven-development** — Viết kiểm thử trước (RED), chạy xem fail, viết code tối thiểu để pass (GREEN), sau đó refactor (REFACTOR). Dùng `vitest` cho kiểm thử đơn vị, `playwright` cho E2E.
5. **requesting-code-review** — Gửi reviewer subagent sau mỗi task, tính năng lớn, hoặc trước khi merge.
6. **finishing-a-development-branch** — Khi hoàn tất: chạy toàn bộ kiểm thử (`npm test`, `npm run test:e2e`), phát hiện môi trường, trình bày các lựa chọn (merge local, push PR, giữ nhánh), thực hiện lựa chọn, dọn dẹp worktree.

## Khi sử dụng

- Tính năng UI mới, thay đổi thành phần, restructure frontend, sửa bug giao diện.
- Khi tác vụ có nhiều bước và cần kế hoạch rõ ràng.

## Không sử dụng khi

- Nhỏ, một lệnh rõ ràng, có thể làm ngay trong tin nhắn duy nhất.
- Spike ném bỏ — spike không kiểm thử, không kế hoạch, không review.

## Kết nối với dự án này

- Frontend Vite React: kiểm thử bằng `npm test` (vitest), E2E bằng `npm run test:e2e` (playwright), build bằng `npm run build`, lint bằng `npm run lint`, typecheck bằng `npm run typecheck`.
- Stack: React 18, Vite, TypeScript, MUI, React Router, TanStack Query, Axios. Không thêm thư viện mới nếu không cần.
- API client tại `src/services/api.ts`, types tại `src/types/`, routes tại `src/routes/app-router.tsx`.

## Danh sách kỹ năng dưới-dev

| Kỹ năng | Mục đích |
|---------|----------|
| `using-superpowers` | Giới thiệu hệ thống kỹ năng |
| `brainstorming` | Khám phá ý định trước khi xây dựng UI |
| `writing-plans` | Viết kế hoạch triển khai chi tiết |
| `test-driven-development` | Chu kỳ RED-GREEN-REFACTOR (vitest/playwright) |
| `subagent-driven-development` | Thực hiện kế hoạch qua subagent riêng mỗi task |
| `requesting-code-review` | Gửi reviewer trước khi merge/tiếp tục |
| `finishing-a-development-branch` | Kết thúc nhánh phát triển, merge/PR, dọn dẹp |
| `systematic-debugging` | Quy trình 4 giai đoạn tìm gốc nguyên nhân UI |
| `verification-before-completion` | Đảm bảo thực sự đã sửa xong |

## Cách gọi

Trong phiên, nhắn: *"Tôi muốn dùng kỹ năng superpowers:brainstorming"* (hoặc tên kỹ năng con cần). Agent sẽ tải skill tương ứng trước khi thực hiện tác vụ.
