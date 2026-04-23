# 🏠 Real Estate Management Dashboard

Hệ thống quản trị và giao dịch Bất động sản toàn diện, được thiết kế theo hướng hiện đại, tích hợp chặt chẽ giữa Frontend siêu tốc và hệ thống Backend vững chắc.

---

## 🛠 Công Nghệ Sử Dụng

* **Frontend:** ReactJS (Vite), React Router DOM (Single Page Application, UI Glassmorphism hiện đại).
* **Backend:** Java Spring Boot, Spring JDBC (RESTful API hiệu năng cao).
* **Database:** Microsoft SQL Server (Transact-SQL).
* **Cơ chế bảo mật:** System Roles (Phân quyền Admin/Customer), LocalStorage Token giả lập, Mã hóa kết nối (CORS enabled).

---

## ✨ Các Tính Năng Nổi Bật (Version 1.3 Mới nhất)

### 🧑‍💻 Dành cho Khách Hàng (Customer) & Chuyên Viên (Agent)
1. **Bảng điều khiển Cá Nhân (Personal Dashboard):** 
   - Thống kê trực quan `Bộ đếm Glassmorphism` hiển thị: Tổng tài sản, Hợp đồng Mua/Bán, Số hiệu Hợp đồng Môi giới định tuyến.
   - Theo dõi **Chi tiết Hợp Đồng**: Quản lý song song hợp đồng Mua/Thuê (Khách hàng), Bán/Cho Thuê (Chủ nhà) và Môi giới thành công (Agent). 
   - Lịch sử **Thanh toán Tiền tệ (Payments)** gắn liền với từng hoạt động giao dịch.
2. **Quản lý Tài khoản (Auth):** Đăng ký tự động cấp ID, Đăng nhập và tự động nhận diện Vai trò (Role).
3. **Danh mục Bất động sản & Hình ảnh (Media):** Trưng bày trực quan bằng hình ảnh các BĐS (Đang mở bán, Đã bán, Cho thuê) với dữ liệu giá cả linh hoạt.
4. **Theo dõi Lịch sử Tài sản Truy xuất Sâu (Property History Modal):**
   - **Lịch sử Qua Tay:** Tra cứu nhanh chóng ai đã từng sở hữu BĐS trong những niên khóa nào.
   - **Lịch sử Giao dịch & Thanh toán:** Bóc tách chuyên sâu lịch sử giao dịch gắn liền với đích danh chủ sở hữu gốc và người mua/nhận.
5. **💖 Wishlist & Booking System (Đặt Lịch Theo Dõi):** Lưu trữ những BĐS quan tâm, lên danh sách đặt lịch hẹn với Agent kèm ghi chú / đánh giá (Feedback) sau chuyến đi thực tế.
6. **Hệ thống Tìm kiếm Người dùng:** Tra cứu tức thời thông tin liên lạc (Email/SĐT) để kết nối giao dịch dựa trên Stored Procedures `sp_LookupUser`.

### 👑 Dành cho Quản Trị Viên (Admin) / Tự Quản Trị (C2C)
1. **Quản lý Tài sản cá nhân (C2C):** Chủ sở hữu dễ dàng thay đổi giá bán, địa chỉ, diện tích.
2. **🔥 Agent Management (CRUD hoàn chỉnh):** Phân quyền chỉ Admin mới được thêm, xóa dữ liệu nhân viên với tính năng `Safe-Delete` (báo chặn xóa khi mắc Ràng buộc lịch hẹn / hợp đồng).
3. **Quản trị Thông tin Mở rộng:** Admin có quyền can thiệp vào bất kỳ sửa đổi BĐS nào trong khu vực.

---

## 📜 Changelog

* **v1.0:** Hoàn thiện Database (Mô hình Entity-Relationship) và API cơ bản.
* **v1.1:** Nâng cấp React xử lý Đăng ký tự động thay cho cứng ID. Xử lý khóa ngoại (Foreign Key) và thiết kế giao diện bảo mật phân quyền.
* **v1.2:** Tích hợp CRUD đa luồng cho chức năng **Quản trị Agent** dành riêng cho Admin; Cập nhật Stored Procedure đa bảng đổi Địa chỉ; Cập nhật Wishlist đa dụng.
* **v1.3 (Bản hiện tại):** 
  - Khai phá hoàn toàn hệ lưu trữ dữ liệu Backend để mang lên Frontend thông qua các tab **Lịch sử hợp đồng**, **Quản lý Lịch sử Qua Tay** và **Lịch sử Thanh toán Tiền tệ**.
  - Thiết kế và triển khai thanh Thống kê thông minh (Trang Cá Nhân) chia nhỏ dữ liệu cho Agent & Khách Hàng.
  - Tích hợp tính năng Tra cứu người dùng cho đại trà hệ thống (thông qua phone/email).
  - Tích hợp Media hình ảnh vào Properties sinh động và mượt mà hơn với Data test khu vực Hà Nội.
