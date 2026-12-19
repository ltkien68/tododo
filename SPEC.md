# Tododo: spec

Web to-do list tối giản, dùng tốt cả điện thoại và máy tính. Ảnh mẫu thô nằm trong `Mẫu/`. File này là nguồn sự thật để làm tiếp, không cần đọc lại đoạn chat.

## Đã chốt

| Mục | Quyết định |
|---|---|
| Stack | Next.js (App Router), TypeScript, Neon Postgres |
| UI | shadcn/ui + lucide-react (không emoji, không bộ icon khác). Tailwind đi kèm shadcn |
| Combo skill | A: `shadcn` + `unslop` (thẩm mỹ) + `emil-design-eng` (chuyển động). Không trộn `frontend-design` |
| Đã duyệt khởi tạo shadcn | Có (dự án trống, người dùng đồng ý) |
| Người dùng | Nhiều người, mỗi người dữ liệu riêng |
| Đăng nhập | Email + mật khẩu |
| Ngôn ngữ | Chỉ tiếng Việt |
| Giao diện | Tối giản, có dark mode (theo hệ thống) |
| Phạm vi v1 | Task + Lịch. Habits, Books, Notes, Diary, Finance chỉ là mục menu chờ, chưa làm |
| Lịch | Mỗi ô lịch chính là task có ngày/giờ. Không có bảng event riêng |
| Trường task | Gọn: tên, ghi chú, ngày, giờ bắt đầu/kết thúc, nhóm, xong, việc con, đính kèm (chỉ link, chưa có file) |
| Tính năng thêm | Việc con, lặp lại, ô tìm kiếm, kéo thả đổi ngày/giờ |

## Màn hình (theo `Mẫu/`)

Bố cục chung: sidebar trái (có ô tìm kiếm trên cùng), nội dung bên phải.

1. **Hôm nay** (`trang chủ.png`)
   - Tiêu đề "Hôm nay", ô "Thêm task mới" (dấu + lucide `Plus`), danh sách task.
   - Mỗi dòng: checkbox, tên, mũi tên (`ChevronRight`) mở chi tiết.
   - Sidebar nhóm "Task": Hôm nay, Lịch ngày, Lịch tuần, Lịch tháng. Dưới là Habits, Books, Notes, Diary, Finance (chưa làm: hiện mờ hoặc "Sắp có").
2. **Chi tiết task** (`xem-chi-tiet-task.png`)
   - Panel trượt từ phải trên máy tính, toàn màn hình trên điện thoại (shadcn `Sheet`).
   - Tiêu đề task + danh sách thuộc tính dạng Notion (nhãn trái, giá trị phải). Ảnh Notion chỉ để tham khảo kiểu hiển thị, chỉ làm các trường "Gọn" ở trên.
3. **Lịch ngày** (`lịch ngày.png`): cột giờ bên trái, khối task theo giờ, đường kẻ giờ hiện tại.
4. **Lịch tuần** (`lịch tuần.png`): 7 cột Thứ 2 đến Chủ nhật, cột hôm nay tô nhạt, khối theo giờ.
5. **Lịch tháng** (`lịch tháng.png`): lưới 7 cột, mỗi ngày là các thanh task màu.
   - Chung cho 3 lịch: tiêu đề ngày/tuần/tháng lớn, nút chuyển Ngày/Tuần/Tháng, nút `<` `>`, nút "Thêm" ở góc phải.
   - Màu khối = màu của **nhóm** (pastel xanh, đỏ, vàng như mẫu).

## Điện thoại

- Sidebar thành thanh tab dưới cùng (Hôm nay, Lịch, Tìm kiếm, Tài khoản). Mục chưa làm không hiện ở đây.
- Chi tiết task: toàn màn hình.
- Lịch tuần trên điện thoại: mặc định xem ngày, tuần cho cuộn ngang. Cần thử trên màn 375px.
- Vùng bấm tối thiểu 44px, ô nhập không gây zoom trên iOS (font >= 16px).

## Dữ liệu (Neon Postgres)

ORM: Drizzle + driver `@neondatabase/serverless`. Auth: Better Auth (bảng user/session/account do thư viện sinh). Mọi bảng dưới có `user_id`, mọi truy vấn lọc theo user đang đăng nhập.

- Nhóm không có bảng riêng: 5 nhóm cố định (màu + tên) lưu ở cột `group_key` của task. Muốn đặt tên nhóm riêng thì thêm bảng `group` sau.
- `subtask` (việc con: `task_id`, `title`, `done`) và `attachment` (link đính kèm: `task_id`, `url`, `title`), đều có `user_id`.
- `task`:
  - `id`, `user_id`, `title`, `notes`
  - `date` (date, null = chưa đặt ngày), `start_time`, `end_time` (time, null = cả ngày)
  - `group_id` (null được), `done_at` (timestamp, null = chưa xong)
  - `repeat` (`none` | `daily` | `weekly` | `monthly`)
  - `created_at`

Quy tắc:
- "Hôm nay" = task có `date` là hôm nay (theo múi giờ người dùng, mặc định `Asia/Ho_Chi_Minh`) và task quá hạn chưa xong.
- Tick xong task lặp lại: đánh dấu xong bản hiện tại, tạo bản kế tiếp theo `repeat`.
- Xóa task cha thì xóa luôn việc con.
- Tìm kiếm: `ILIKE` trên `title` và `notes` của chính user.

## Cấu trúc đề xuất

```
src/app/(auth)/dang-nhap, dang-ky
src/app/(app)/hom-nay
src/app/(app)/lich/[ngay|tuan|thang]
src/db/schema.ts            # Drizzle
src/lib/auth.ts             # Better Auth
```

Đọc/ghi dữ liệu bằng Server Actions, không dựng REST riêng. Kéo thả dùng `@dnd-kit`.

## Thứ tự làm

1. Khởi tạo Next.js + shadcn (preset tối giản), nối Neon, schema, migration.
2. Đăng ký / đăng nhập, bảo vệ route `(app)`.
3. Hôm nay: thêm, tick, sửa, xóa task.
4. Sheet chi tiết task: ghi chú, ngày, giờ, nhóm, việc con, lặp lại.
5. Lịch tháng, rồi tuần, rồi ngày. Sau cùng kéo thả đổi ngày/giờ.
6. Tìm kiếm.
7. Dark mode, chỉnh điện thoại, motion (skill `emil-design-eng`), rà thẩm mỹ (skill `unslop`).

## Tiến độ

Đã làm (bản đầu): đăng nhập email + mật khẩu, Hôm nay, chi tiết task (việc con, link, lặp lại), lịch ngày/tuần/tháng, tìm kiếm, dark mode, sidebar thu gọn với chấm màu, thanh tab dưới trên điện thoại.
Chưa làm: kéo thả đổi ngày/giờ, upload file, tên nhóm tùy chỉnh, task trùng giờ trên lịch chưa xếp cạnh nhau.

Chạy: điền `.env.local` (xem `.env.example`), `npm run db:push`, `npm run dev`.

## Chưa quyết (hỏi khi tới bước đó)

- Hosting (gợi ý Vercel, hợp Neon + Next.js).
- Có cần quên mật khẩu / xác minh email không (cần dịch vụ gửi mail).
- Màu pastel cụ thể cho nhóm và font (mẫu lịch dùng sans-serif đậm cho tiêu đề).
- Task lặp lại: tạo bản kế tiếp ngay khi tick, hay sinh trước một khoảng thời gian.
