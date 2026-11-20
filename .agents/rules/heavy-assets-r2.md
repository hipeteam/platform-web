---
trigger: always_on
---

# Heavy Assets → Cloudflare R2 Convention (`platform-web`)

1. **Không commit file nặng trực tiếp vào Git.** Bất kỳ file nào > 1 MB thuộc nhóm media
   (images: `.png/.jpg/.webp/.avif`, videos: `.mp4/.webm`, 3D: `.glb/.gltf/.fbx/.blend`,
   audio: `.mp3/.wav/.ogg`) phải được đặt vào `public/assets/` (đã `.gitignore`) và
   đồng bộ lên Cloudflare R2 qua `npm run assets:sync`.
2. **Trước khi tạo/tải về/thêm file nặng**, chạy `npm run assets:check` (`--dry-run`) để
   kiểm tra dung lượng R2 và quota ngưỡng 8.5 GB.
3. **Nếu script báo vượt ngưỡng 8.5 GB**, dừng lại và hỏi xác nhận user mới dùng
   `--force-over-limit`; không bao giờ ép upload quá hạn mức mà không được phép.
4. **Luôn tham chiếu asset trong code qua `getAssetUrl(...)`** (`src/lib/assets.ts`), không
   hardcode `/assets/...` trực tiếp cho file nặng.
5. Manifest `src/data/assets-manifest.json` được commit vào Git; nhịp binary (`.glb`, ảnh
   nặng, video...) không được commit.
