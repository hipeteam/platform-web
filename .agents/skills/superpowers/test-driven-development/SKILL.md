---
name: test-driven-development
description: Dùng khi triển khai tính năng hoặc sửa lỗi UI, trước khi viết code triển khai.
---

# Test-Driven Development (Frontend)

Viết kiểm thử trước. Chạy xem fail. Viết code tối thiểu để pass.

**Nguyên lý cốt lõi:** Nếu bạn không xem kiểm thử fail, bạn không biết nó kiểm thử thứ đúng.

**Vi phạm nguyên tắc là vi tinh thần của nguyên tắc.**

## Khi sử dụng

**Luôn:**
- Tính năng UI mới
- Sửa lỗi giao diện
- Refactor thành phần
- Thay đổi hành vi UI

**Ngoại lệ (hỏi người đồng nghiệp):**
- Nguyên mẫu ném bỏ
- Code được tạo ra
- Tệp cấu hình

Suy nghĩ "bỏ qua TDD chỉ lần này"? Dừng lại. Đó là lý luận próprio.

## Luật sắt

```
KHÔNG CODE PRODUCTION TRƯỚC KIỂM THỬ FAIL ĐẦU TIÊN
```

Viết code trước kiểm thử? Xóa nó. Bắt đầu lại.

**Không ngoại lệ:**
- Đừng giữ nó làm "tham chiếu"
- Đừng "thích ứng" nó trong khi viết kiểm thử
- Đừng xem nó
- Xóa nghĩa là xóa

Triển khai mới từ kiểm thử. Luôn.

## Chu kỳ RED-GREEN-REFACTOR

### RED — Viết kiểm thử fail

Viết một kiểm thử tối thiểu cho thấy điều gì đó sẽ xảy ra.

**Yêu cầu:**
- Một hành vi
- Tên rõ ràng
- Code thực (không dùng mock trừ khi không thể tránh)

Chạy: `npm test -- tests/duong-dan/test.test.ts::tenHam -v`
Xác nhận:
- Kiểm thử fail (không phải lỗi)
- Thông báo fail là dự kiến
- Fail vì tính năng thiếu (không phải lỗi chính tả)

**Kiểm thử pass?** Bạn đang kiểm thử hành vi hiện có. Sửa kiểm thử.
**Kiểm thử lỗi?** Sửa lỗi, chạy lại cho đến khi nó fail đúng cách.

### GREEN — Code tối thiểu

Viết code đơn giản nhất để pass kiểm thử.

Không thêm tính năng, không refactor code khác, hoặc "cải thiện" quá mức kiểm thử.

### Verify GREEN — Xem pass

**BẮT BUỘC.**

Chạy: `npm test -- tests/duong-dan/test.test.ts::tenHam -v`
Xác nhận:
- Kiểm thử pass
- Các kiểm thử khác vẫn pass
- Đầu ra tinh sạch (không lỗi, cảnh báo)

**Kiểm thử fail?** Sửa code, không phải kiểm thử.
**Các kiểm thử khác fail?** Sửa ngay.

**"Các kiểm thử khác" nghĩa là toàn bộ bộ kiểm thử của dự án, không chỉ tệp bạn viết.** Một chạy xanh của kiểm thử bạn viết không phải là một bộ chạy xanh. Trước khi gọi sự thay đổi là xong, hãy chạy lệnh kiểm thử của dự án (`npm test`, `npm run test:e2e` cho E2E) ngay cả khi nhiệm vụ của bạn chỉ đặt ra một tệp kiểm thử. Mọi thất bại cái chạy đó cho thấy — kể cả cái bạn không gây ra — phải đi vào báo cáo của bạn theo tên; một kiểm thử fail bạn xem cuộn qua và không nhắc là một báo cáo bị giả mạo bởi sự thiếu sót.

### REFACTOR — Dọn dẹp

Sau khi xanh mới:
- Loại bỏ sự trùng lặp
- Cải thiện tên
- Trích xuất helper

Giữ kiểm thử xanh. Không thêm hành vi.

## Kiểm tra tốt

| Chất lượng | Tốt | Xấu |
|------------|-----|-----|
| **Tối thiểu** | Một thứ. "và" trong tên? Chia ra. | `test_kiem_tra_email_va_ten_mien_va_khoang_trang` |
| **Rõ ràng** | Tên mô tả hành vi | `test_test1` |
| **Thể hiện ý định** | Thể hiện API mong muốn | Lकिन đi ý định code nên làm |

Khi viết hoặc thay đổi bất kỳ kiểm thử nào, hãy đọc [writing-good-tests.md](writing-good-tests.md) để biết các quy tắc giữ kiểm thử trung thực:
- Đặt tên thay đổi production sẽ làm kiểm thử fail — trước khi viết nó
- Khẳng định trên hành vi thực, không bao giờ trên hành vi mock
- Giữ code chỉ dùng kiểm thử trong tiện ích kiểm thử, ra khỏi các lớp production
- Hiểu các phụ thuộc của phụ thuộc trước khi dùng mock

## Các lý luận propia phổ biến

| Lời solution | Thực tế |
|--------------|---------|
| "Quá đơn giản để kiểm thử" | Code đơn giản cũng hỏng. Kiểm thử mất 30 giây. |
| "Tôi sẽ kiểm thử sau" | Kiểm thử viết sau pass ngay — điều đó không chứng minh gì. Chúng có thể kiểm thử thứ sai, kiểm thử triển khai thay vì hành vi, hoặc bỏ qua trường hợp biên bạn quên. Bạn không xem nó fail, nên bạn không chứng minh nó có thể bắt lỗi. Viết kiểm thử trước buộc sự thất bại đó. |
| "Kiểm thử sau đạt cùng mục tiêu (tinh thần chứ không phải nghi thức)" | Kiểm thử sau trả lời "cái này làm gì?"; kiểm thử trước trả lời "cái này nên làm?" Kiểm thử viết sau bị thiên vị bởi code bạn đã viết — bạn xác minh các trường hợp bạn nhớ, không phải những trường hợp bạn đã khám phá. Phù hợp hợp lệ mà không có chứng minh các kiểm thử hoạt động. |
| "Đã kiểm thử thủ công" | Kiểm thử thủ công là ad-hoc: không có ghi nhận những gì bạn đã bao quát, không có cách chạy lại khi code thay đổi, dễ quên các trường hợp khi áp lực. "Hoạt động khi tôi thử" ≠ toàn diện. Kiểm thử tự động chạy cùng cách mọi lần. |
| "Xóa X tiếng là lãng phí" | Thiên phí chi phí sunk — thời gian đó đã được chi tiêu một cách hoặc cách khác. Lựa chọn thực: viết lại với TDD (tín nhiệm cao) vs. giữ nó và đính kèm kiểm thử sau (tín nhiệm thấp, có khả năng lỗi). Giữ code bạn không tin tưởng là lãng phí thực sự. |
| "Giữ làm tham chiếu, viết kiểm thử trước" | Bạn sẽ thích ứng nó. Đó là viết kiểm thử sau. Xóa nghĩa là xóa. |
| "Cần khám phá trước" | Được. Ném đi phần khám phá, bắt đầu bằng TDD. |
| "Kiểm thử khó = thiết kế không rõ" | Nghe kiểm thử. Khó kiểm thử = khó dùng. |
| "TDD sẽ làm chậm tôi" | TDD LÀ con đường thực tế: bắt lỗi trước khi commit, ngăn ngừa hồi quy, để bạn refactor không sợ. "Thực tế" lối tắt có nghĩa là gỡ lỗi trong sản xuất — chậm hơn, không nhanh hơn. |
| "Kiểm thử thủ công nhanh hơn" | Thủ công không chứng minh các trường hợp biên. Bạn sẽ kiểm thử lại mọi thay đổi. |
| "Code hiện có không có kiểm thử" | Bạn đang cải thiện nó. Thêm kiểm thử cho code hiện có. |

## Cờ vàng — DỪNG và bắt đầu lại

- Code trước kiểm thử
- Kiểm thử sau triển khai
- Kiểm thử pass ngay lập tức
- Không thể giải thích tại sao kiểm thử fail
- Kiểm thử được thêm "sau"
- Lý luận propia "chỉ lần này"
- "Tôi đã kiểm thử thủ công rồi"
- "Kiểm thử sau đạt cùng mục đích"
- "Đó là về tinh thần chứ không phải nghi thức"
- "Giữ làm tham chiếu" hoặc "thích ứng code hiện có"
- "Đã dành X giờ, xóa là lãng phí"
- "TDD là教条, tôi đang thực tế"
- "Điều này khác vì..."

**Tất cả các điều này có nghĩa là: Xóa code. Bắt đầu lại bằng TDD.**

## Ví dụ: Sửa lỗi UI

**Lỗi:** Form chấp nhận email trống

**RED**
```typescript
test('rejects empty email', async () => {
  const result = await submitForm({ email: '' });
  expect(result.error).toBe('Email required');
});
```

**Xác minh RED**
```bash
$ npm test -- tests/test-form.test.ts::testRejectsEmptyEmail -v
FAIL: expected 'Email required', got undefined
```

**GREEN**
```typescript
function submitForm(data: FormData) {
  if (!data.email?.trim()) {
    return { error: 'Email required' };
  }
  // ...
}
```

**Xác minh GREEN**
```bash
$ npm test -- tests/test-form.test.ts::testRejectsEmptyEmail -v
PASS
```

**REFACTOR**
Trích xuất xác thực cho nhiều trường nếu cần.

## Danh sách kiểm tra xác minh

Trước khi đánh dấu công việc là hoàn tất:

- [ ] Mỗi hàm/phương thức mới có kiểm thử
- [ ] Xem mỗi kiểm thử fail trước khi triển khai
- [ ] Mỗi kiểm thử fail vì lý do dự kiến (tính năng thiếu, không phải lỗi chính tả)
- [ ] Viết code tối thiểu để pass mỗi kiểm thử
- [ ] Tất cả kiểm thử pass
- [ ] Đầu ra tinh sạch (không lỗi, cảnh báo)
- [ ] Các kiểm thử dùng code thực (mock chỉ nếu không thể tránh)
- [ ] Trường hợp biên và lỗi được bao quát
- [ ] E2E pass (nếu có): `npm run test:e2e`

Không thể đánh dấu tất cả các ô? Bạn đã bỏ qua TDD. Bắt đầu lại.

## Khi bị kẹt

| Vấn đề | Giải pháp |
|--------|-----------|
| Không biết cách kiểm thử | Viết API bạn mong muốn. Viết khẳng định trước. Hỏi người đồng nghiệp của bạn. |
| Kiểm thử quá phức tạp | Thiết kế quá phức tạp. Đơn giản hóa giao diện. |
| Phải dùng mock mọi thứ | Code quá dính liền. Sử dụng tiêm phụ thuộc. |
| Thiết lập kiểm thử lớn | Trích xuất helper. Vẫn phức tạp? Đơn giản hóa thiết kế. |

## Tích hợp gỡ lỗi

Tìm thấy lỗi? Viết kiểm thử fail tái lập nó. Làm theo chu kỳ TDD. Kiểm thử chứng minh bản sửa và ngăn chặn hồi quy.

Không bao giờ sửa lỗi mà không có kiểm thử.

## Quy tắc cuối cùng

```
Code production → kiểm thử tồn tại và fail trước
Ngược lại → không phải TDD
```

Không ngoại lệ nếu không có sự cho phép của người đồng nghiệp của bạn.
