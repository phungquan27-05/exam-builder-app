# Soạn Đề Thi mobile

Ứng dụng React Native cho Soạn Đề Thi, dựa trên cấu trúc `app/`, `domains/`, `components/` và `lib/api/` của `exam-builder-fe`. Dùng Expo Router, TypeScript, NativeWind và [React Native Reusables](https://reactnativereusables.com/docs/components/toggle-group) cho bộ UI. Xem [AGENTS.md](./AGENTS.md) để kế thừa style và tổ chức code.

## Chạy dự án

Dùng Node.js 22.13 trở lên trong nhánh 22, 24.3 trở lên trong nhánh 24 hoặc 26 trở lên.

```sh
npm ci
npm start
```

- Mở Android hoặc iOS bằng Expo Go tương thích SDK 58. Trên iPhone thật, đăng nhập cùng tài khoản Expo trong CLI và Expo Go. Chạy `npm run android` hoặc `npm run ios` để mở máy ảo.
- Khi cần kiểm tra cấu hình quyền hoặc tạo bản native, chạy `npx expo run:android` hoặc `npx expo run:ios`. Dùng `npx expo start --dev-client` để mở lại bản phát triển đã cài.
- Khi build trong Xcode, mở `ios/SoanDJeThi.xcworkspace` sau khi cài Pods để Xcode build cả app và các thư viện native.
- Chạy `npm run web` để xem trước bố cục trên trình duyệt.
- Mặc định dùng môi trường Soạn Đề Thi. Sao chép `.env.example` thành `.env.local` để đổi môi trường. Android Emulator truy cập máy phát triển qua `10.0.2.2` khi backend chạy tại máy cục bộ.

## Cấu hình base URL

Đặt các biến trong `.env.local` tại gốc repo app, theo mẫu `.env.example`. Khởi động lại Metro khi thay đổi.

| Biến | Giá trị |
| --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | Origin của backend Soạn Đề Thi, mặc định `https://api.soandethi.com`. App tự thêm `/api`. |
| `EXPO_PUBLIC_SITE_URL`, `EXPO_PUBLIC_STUDENT_ORIGIN` | Origin trang web chính sách và cổng học sinh. Đặt theo môi trường khi dùng UAT hoặc backend cục bộ. |

Khi backend chạy cục bộ ở cổng 8080, dùng `http://10.0.2.2:8080` cho Android Emulator. Thiết bị thật dùng IP LAN của máy chạy backend. Khi chạy bản web, thêm origin Expo vào `HTTP_CORS_ORIGINS` của backend.

## Đăng nhập và chính sách

App lấy Google Web Client ID từ `GET /api/auth/providers` và gửi ID token qua `POST /api/auth/oauth/google/token`, dùng chung hai API với web. Backend cung cấp Web Client ID qua `OAUTH_GOOGLE_CLIENT_ID`. Giữ secret Google trên backend và tạo các client Android/iOS trong cùng Google Cloud project với Web Client ID của môi trường tương ứng.

- Android đăng ký OAuth Client ID kiểu Android với package `com.soandethi.mobile` và SHA-1 của chứng chỉ ký bản app đang kiểm thử. Xem fingerprint bằng `./gradlew signingReport` từ thư mục `android` sau khi tạo bản native. Đăng ký SHA-1 tương ứng của từng bản debug, release hoặc Play App Signing. [Cấu hình Google Cloud](https://react-native-nitro-google-sign-in.github.io/docs/setup/google-cloud/)
- iOS tạo OAuth Client ID kiểu iOS cho bundle `com.soandethi.mobile`. Đặt ID đó trong `GOOGLE_IOS_CLIENT_ID` ở `.env.local` trước khi build. `app.config.js` đăng ký URL scheme từ ID này.
- Chạy `npx expo run:android` hoặc `npx expo run:ios` để build và thử Google Sign-In. Expo Go và bản xem trước web hiển thị luồng email/mật khẩu. [Google Sign-In trong Expo](https://docs.expo.dev/guides/google-authentication/)

Màn Đăng nhập, Đăng ký và Hồ sơ có mục **Điều khoản và chính sách** dẫn đến nội dung công bố trên web. Mục **Yêu cầu xoá tài khoản** mở thư nháp gửi bộ phận hỗ trợ, theo quy trình đã công bố trong chính sách bảo mật.

Khi chuẩn bị phát hành, điền URL chính sách bảo mật ở App Store Connect và Play Console. Kiểm tra luồng xoá tài khoản trước khi nộp. Khi bật Google trên iOS, kiểm tra điều kiện về lựa chọn đăng nhập tương đương ở mục 4.8. [Apple App Review](https://developer.apple.com/app-store/review/guidelines/) · [Chính sách dữ liệu Google Play](https://support.google.com/googleplay/android-developer/answer/10144311)

## Tính năng

| Khu vực | Trong app | Mở trên web |
| --- | --- | --- |
| Phòng thi | Danh sách phòng, bộ đề, lớp; mở phòng ngay từ bộ đề sẵn sàng; mở lại/đóng phòng; chia sẻ mã; theo dõi bài làm. | Soát đề, quản lý lớp, chấm tự luận và luồng làm bài của học sinh. |
| Chấm trắc nghiệm | Tạo kỳ thi A–D, chụp/chọn ảnh, đọc OMR trên máy chủ, soát số báo danh/mã đề/đáp án và lưu kết quả kèm ảnh theo API web. | In mẫu phiếu, cấu hình và xuất kết quả. |
| Phân tích trò chơi | Danh sách lượt chơi, thống kê theo câu, học sinh, đội và câu cần ôn. | Tạo/chơi trò chơi, xuất Excel và tạo phiếu ôn. |
| Hồ sơ | Đăng nhập email/mật khẩu và Google trên bản native đã cấu hình, đăng ký, khôi phục mật khẩu, số dư điểm, hồ sơ và bảo mật. | Đăng nhập Facebook, tài liệu và lịch sử điểm. |

Nút QR nổi ở giữa thanh tab 2–1–2. Nút mở camera chuyên quét QR và hỗ trợ dán link hoặc nhập mã khi cần. QR của phòng thi, trò chơi, bàn điều khiển và nộp phiếu mở đúng luồng web. Link quản lý phòng, kỳ thi và báo cáo hợp lệ mở màn tương ứng trong app. Tài khoản đăng nhập xã hội có thể đặt mật khẩu từ Hồ sơ trên web để dùng luồng email/mật khẩu trong app.

## Kiểm tra

```sh
npm run typecheck
npm run lint
npm test
npx expo-doctor
```

UI lấy từ registry NativeWind của React Native Reusables và điều chỉnh theo palette của Soạn Đề Thi. [Giấy phép React Native Reusables](./licenses/react-native-reusables.txt).
