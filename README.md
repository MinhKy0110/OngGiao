# Hệ thống Đặt vé xem phim và Cộng đồng người yêu điện ảnh

## 1. Mục tiêu đề tài

Xây dựng một hệ thống web hỗ trợ:

- Quản lý phim, lịch chiếu, phòng chiếu, ghế ngồi.
- Cho phép người dùng tìm phim, chọn suất chiếu, đặt vé và thanh toán.
- Hỗ trợ nhân viên kiểm vé bằng mã QR.
- Tạo cộng đồng đánh giá, chấm điểm và thảo luận về phim.
- Cung cấp báo cáo doanh thu, khuyến mãi và quản trị hệ thống.

## 2. Vai trò người dùng

### Admin

- Quản lý phim: tên phim, mô tả, thể loại, trailer, poster, thời lượng, độ tuổi.
- Quản lý rạp, phòng chiếu, sơ đồ ghế.
- Quản lý lịch chiếu, suất chiếu.
- Quản lý tài khoản, vai trò và phân quyền.
- Quản lý khuyến mãi, mã giảm giá.
- Theo dõi thống kê doanh thu, số vé bán, suất chiếu đông khách.

### User

- Đăng ký, đăng nhập, cập nhật hồ sơ cá nhân.
- Xem danh sách phim đang chiếu, sắp chiếu.
- Tìm kiếm và lọc phim theo thể loại, thời gian, đánh giá.
- Chọn suất chiếu, chọn ghế trực quan và đặt vé.
- Thanh toán và nhận vé điện tử.
- Xem lịch sử đặt vé, tích điểm thành viên.
- Viết đánh giá, chấm điểm và tham gia thảo luận.

### Staff

- Tra cứu vé.
- Quét mã QR để xác nhận vé.
- Hỗ trợ khách mua vé tại quầy.

## 3. Chức năng cốt lõi cần có

### Nhóm quản lý hệ thống

- Quản lý người dùng và phân quyền `ADMIN`, `USER`, `STAFF`.
- Quản lý phim, thể loại, banner, trailer.
- Quản lý rạp, phòng chiếu, ghế ngồi.
- Quản lý suất chiếu và giá vé.
- Quản lý khuyến mãi.

### Nhóm đặt vé

- Hiển thị sơ đồ ghế theo từng suất chiếu.
- Khóa ghế tạm thời trong lúc người dùng thanh toán.
- Xác nhận đặt vé thành công.
- Sinh vé điện tử có mã QR.
- Hủy vé trước giờ chiếu theo chính sách hoàn tiền.

### Nhóm cộng đồng

- Viết đánh giá phim.
- Chấm điểm phim.
- Bình luận và thảo luận.
- Gợi ý phim theo sở thích người dùng.

### Nhóm báo cáo

- Thống kê doanh thu theo ngày, tháng, phim, suất chiếu.
- Báo cáo số vé bán, ghế trống, hiệu suất phòng chiếu.

## 4. Yêu cầu nâng cao quan trọng

### Tránh trùng ghế

Đây là chức năng quan trọng nhất về mặt kỹ thuật. Hệ thống cần:

- Khóa ghế tạm thời trong một khoảng thời gian ngắn khi người dùng chọn ghế.
- Không cho hai người cùng thanh toán một ghế tại cùng một suất chiếu.
- Dùng transaction và ràng buộc unique trong cơ sở dữ liệu.

### Hủy vé và hoàn tiền

- Chỉ cho hủy vé trước giờ chiếu theo cấu hình, ví dụ trước 60 phút.
- Ghi nhận trạng thái hoàn tiền.
- Lưu lịch sử xử lý hoàn tiền.

### Gợi ý phim

Phiên bản đầu:

- Gợi ý theo thể loại đã xem nhiều.
- Gợi ý theo phim có điểm đánh giá cao.

Phiên bản nâng cao:

- Gợi ý theo lịch sử chấm điểm của người dùng.

## 5. Đề xuất công nghệ

Vì đây là đề tài kiểu J2EE, hướng làm thực tế và dễ bảo vệ là:

- Backend: `Spring Boot`
- Frontend: `Thymeleaf` hoặc `React`
- Database: `MySQL`
- Authentication: `Spring Security` + `JWT` hoặc session
- ORM: `Spring Data JPA`
- Thanh toán: mô phỏng hoặc tích hợp `VNPay`
- QR Code: thư viện sinh và đọc QR

### Khuyến nghị thực hiện

Nếu bạn muốn làm nhanh, dễ demo:

- Dùng `Spring Boot + Thymeleaf + MySQL`

Nếu bạn muốn tách frontend/backend rõ ràng:

- Dùng `Spring Boot REST API + React + MySQL`

## 6. Các module nên chia

- `auth-service`: đăng ký, đăng nhập, phân quyền
- `movie-service`: quản lý phim, thể loại, đánh giá
- `showtime-service`: lịch chiếu, phòng chiếu, ghế
- `booking-service`: giữ ghế, đặt vé, hủy vé
- `payment-service`: thanh toán, hoàn tiền
- `community-service`: bài viết, bình luận, chấm điểm
- `report-service`: thống kê và báo cáo

## 7. Phạm vi MVP nên làm trước

Để project không bị quá tải, nên hoàn thành theo thứ tự:

### Giai đoạn 1

- Đăng ký, đăng nhập, phân quyền
- Quản lý phim
- Quản lý phòng chiếu, ghế, suất chiếu
- Đặt vé, chọn ghế, sinh mã QR

### Giai đoạn 2

- Thanh toán
- Lịch sử đặt vé
- Đánh giá, chấm điểm phim
- Khuyến mãi

### Giai đoạn 3

- Hủy vé, hoàn tiền
- Gợi ý phim
- Báo cáo doanh thu
- Thảo luận cộng đồng

## 8. Hồ sơ nên có khi làm đồ án

- Đặc tả yêu cầu
- Use case diagram
- Activity diagram
- Sequence diagram
- ERD
- Thiết kế giao diện
- Kịch bản kiểm thử
- Báo cáo phân công công việc

## 9. Tài liệu trong project

- [Thiết kế hệ thống](./docs/system-design.md)

## 10. Hướng tiếp theo

Từ đây có 3 hướng làm:

1. Thiết kế đầy đủ tài liệu đồ án trước.
2. Dựng ngay project backend J2EE/Spring Boot.
3. Dựng cả backend và giao diện đặt vé cơ bản.

Nếu bạn muốn, tôi có thể làm tiếp ngay bước sau:

- tạo sơ đồ database chi tiết,
- tạo project Spring Boot mẫu,
- hoặc dựng luôn chức năng đăng nhập và đặt vé cơ bản.

## 11. Trạng thái project hiện tại

Workspace hiện đã có skeleton backend theo hướng:

- `Spring Boot`
- `Spring Data JPA`
- `MySQL`
- REST API cơ bản cho `auth`, `movie`, `showtime`, `booking`
- `schema.sql` và `data.sql` để tự khởi tạo database mẫu

## 12. Cách chạy project

### Bước 1. Tạo database MySQL

Project đang cấu hình:

- Database: `OngGiao`
- Username: `root`
- Password: `123456`

Bạn có thể đổi ở file:

- [application.properties](./src/main/resources/application.properties)

### Bước 2. Cấu hình Java và Maven

Máy hiện có Java 21, nhưng `JAVA_HOME` chưa cấu hình đúng nên `mvn` chưa chạy được.

Trên Windows, cần trỏ `JAVA_HOME` về thư mục JDK 21 rồi chạy:

```powershell
mvn spring-boot:run
```

### Bước 3. Database sẽ tự tạo

Khi ứng dụng khởi động:

- Spring sẽ chạy `schema.sql`
- Sau đó nạp `data.sql`

Các file:

- [schema.sql](./src/main/resources/schema.sql)
- [data.sql](./src/main/resources/data.sql)

## 13. Tài khoản mẫu

Mật khẩu mẫu hiện tại là: `password`

- Admin: `admin@cinema.com`
- Staff: `staff@cinema.com`
- User: `user@cinema.com`

## 14. API đã có

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/movies`
- `GET /api/movies/{id}`
- `POST /api/admin/movies`
- `PUT /api/admin/movies/{id}`
- `POST /api/admin/showtimes`
- `GET /api/showtimes/movie/{movieId}`
- `GET /api/showtimes/{showtimeId}/seats`
- `POST /api/bookings/hold-seats`
- `POST /api/bookings/checkout`
- `GET /api/health`
