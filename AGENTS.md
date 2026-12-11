# Soạn Đề Thi trên React Native

Repo nguồn là `../exam-builder-fe` (mốc đối chiếu `ab9077e`). Đọc `AGENTS.md`, `app/globals.css` và một trang danh sách như Kho tài liệu trong repo web trước khi thay đổi layout hoặc giao diện.

## Kiến trúc

| Thư mục | Trách nhiệm |
| --- | --- |
| `app/` | Route và layout Expo Router. Route lấy tham số rồi giao cho domain. |
| `domains/<tính năng>/` | Màn hình, hooks riêng và nghiệp vụ. Giữ cấu trúc của web khi phù hợp, ví dụ `grading/omr` và `games/report`. |
| `components/ui/` | Component gốc React Native Reusables cho NativeWind. Dùng trước khi viết thêm primitive. |
| `components/common/`, `components/navigation/` | Giao diện dùng chung và khung điều hướng. |
| `hooks/` | Hook dùng lại qua các domain. |
| `lib/api/`, `lib/auth/` | HTTP JSON, ConnectRPC, hợp đồng dữ liệu và phiên đăng nhập. |
| `proto/`, `lib/api/gen/` | Schema và mã sinh từ protobuf chung với web và backend. Đồng bộ lại từ nguồn khi hợp đồng thay đổi. |

Logic chỉ một domain dùng thì đặt trong domain đó. `components/`, `hooks/` và `lib/` không import `domains/`. Khi cần dùng một domain từ domain khác, xuất API công khai qua `index.ts`. Dùng `@/` khi import ngoài thư mục tính năng. Dùng import tương đối cho các file cạnh nhau.

Giữ các API và kiểu dữ liệu theo web. Khi đổi logic đọc phiếu hoặc tổng hợp báo cáo, đối chiếu với `domains/grading/omr/`, `domains/games/report/` ở web và backend tương ứng. Dùng SecureStore cho phiên giáo viên trên iOS/Android. Dùng biến môi trường trong `.env.example` để đổi đồng bộ API, web và cổng học sinh.

## Style

- Giao diện theo tông Notion của web. Nền trắng, chữ chính và nút chính `#37352f`, chữ phụ `#5f5e5b` hoặc `#787774`, nền tương tác nhạt `#f7f6f3`, viền mảnh `#e9e9e7`. Token tập trung ở `app/globals.css` và `tailwind.config.js`.
- Xanh `#2383e2` dùng cho lựa chọn, focus và link. Dùng nền xanh nhạt `#e7f3f8` với chữ `#0b6bcb`. Dùng token `success`, `warning`, `destructive` cho trạng thái. Thanh tiến độ màu than.
- Tiêu đề trang Newsreader Medium (`font-display`), tiêu đề mục Inter Semibold (`font-body-semibold`). Chữ thường Inter 14–15, chữ phụ 12–13. Dùng `tabular-nums` cho số đo và định dạng số theo `vi-VN`.
- Dùng `Screen` để thống nhất safe area, gutter và chiều rộng trên tablet. Danh sách gom bằng `Rows` và `Row`, hoặc dùng `ItemCard` (`components/common/Surface.tsx`) cho danh sách thẻ độc lập thoáng, không gắn mũi tên chevron bên phải; khi cần hiển thị trạng thái (như Phòng thi / Bộ đề ở Trang chủ và Phòng thi), đặt phụ đề ở góc trái dưới và `StatusPill` ở góc phải dưới. `Empty` ưu tiên hướng dẫn hành động tiếp theo.
- Cụm màn **Cá nhân / cài đặt / pháp lý** (và mọi màn con đi sâu bên trong) dùng nền `PROFILE_SURFACE` (`bg-[#f6f6f5]`) kết hợp `SectionCard` và `MenuRow` trong `components/common/Surface.tsx`. Mọi dòng `MenuRow` bắt buộc có icon Lucide thống nhất, chữ ngắn gọn nằm trên **1 hàng** (`numberOfLines={1}`), và đồng nhất chiều cao tối thiểu (`min-h-[52px]`), kể cả nút hành động như **Đăng xuất**.
- Các thao tác xác nhận quan trọng (như **Đăng xuất**, **Đóng phòng**) dùng hộp thoại popup `ConfirmModal` (`components/common/ConfirmModal.tsx`) thay vì mở rộng hộp xác nhận chen ngang vào layout màn hình.
- Dùng `Button`, `Input`, `Text`, `Alert`, `Badge`, `Skeleton`, `Progress` và `ToggleGroup` từ `components/ui/`. Nút mặc định (`Button`), ô nhập (`Input`), ô tìm kiếm (`SearchField` trong `components/common/Form.tsx`, luôn có `placeholder` gợi ý) thống nhất chiều cao `50px` (`h-[50px]`) theo chuẩn thanh tìm kiếm ở Trang chủ; các form đăng nhập gọn dùng `FloatingInput` (`components/common/Form.tsx`, nhãn nổi liền viền trên). Thêm component mới từ registry NativeWind của React Native Reusables, rồi chỉnh token theo bảng màu. Giữ phần tuỳ biến khi cập nhật component đã có.
- Dùng `Segmented` (và `SegmentedPanel` cho hiệu ứng chuyển nội dung giữa các tab) cho nhóm lựa chọn một giá trị. Nhóm lựa chọn có nhãn trợ năng. Nút cùng hàng có chung chiều cao và cỡ icon. Mỗi cụm tác vụ có một nút chính, nút phụ dùng outline/ghost.
- Lưới công cụ ở Trang chủ (`domains/home/ToolGrid.tsx`, danh sách ở `shortcuts.ts`) không đổi nền khi bấm: biểu tượng co lại rồi tràn ra toàn màn hình qua `launchZoom` (`components/navigation/ZoomLaunch.tsx`), màn đích được đẩy không trượt dưới lớp phủ. Bật Giảm chuyển động thì mở thẳng. Thêm công cụ thì thêm vào `shortcuts.ts` kèm màu trong `shortcutColors`.
- Tab đáy theo thứ tự **Phòng thi · Chấm bài | Quét QR | Phân tích · Hồ sơ**. QR là nút mở màn quét, nằm cao hơn các tab. Vạch quét Lottie dùng chung `assets/qr-scan.json` trên web, iOS và Android. Giữ icon tĩnh khi bật Giảm chuyển động, vùng bấm tối thiểu 44dp và nhãn trợ năng.
- Dùng Lucide, tiếng Việt ngắn, nhãn tác vụ cụ thể và thông báo lỗi có hướng xử lý. Giữ màu riêng của nội dung giáo viên.

## Kiểm tra

Chạy `npm run typecheck`, `npm run lint`, `npm test`. Kiểm tra màn rộng 390px và layout tablet, thao tác tab, trạng thái đăng xuất, cùng camera/quyền truy cập và lưu phiếu trên thiết bị khi sửa các luồng đó. Dùng API giả lập hoặc tài khoản kiểm thử cho thao tác ghi dữ liệu.
