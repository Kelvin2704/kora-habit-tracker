# KORA HABIT TRACKER — DESIGN, UI & UX CONTENT GUIDELINES (PERSISTENT)

Tài liệu này lưu các quy chuẩn cố định về giao diện, cấu trúc màn hình và nội dung UX để áp dụng xuyên suốt mọi phiên bản phát triển tiếp theo.

---

## 1. Hệ thống Badge & Card Thói quen (UI Consistency)
- **Badge XS chuẩn duy nhất:** Tất cả badge trạng thái / số đếm / nhãn ngắn (`Chưa đến giờ`, `Hôm nay`, `Về hôm nay`, `Hiện tại`, `1/4`, `Ngày nghỉ`, badge đếm thói quen, nút pill phụ) dùng chung một chuẩn kích thước **XS cao 25px** (`height: 25`, `paddingHorizontal: 10`, `borderRadius: 999`, `fontSize: 11.5`, `fontFamily: FONTS.semiBold`).
- **Card thói quen đồng bộ & gọn nhẹ:**
  - Áp dụng thống nhất ở mọi màn hình có danh sách thói quen (`TodayScreen`, `HabitsScreen`...).
  - Padding gọn (`padding: 11px`, compact `< 380px`: `10px`), icon box `36×36`.
  - Nút action trên card kích thước **`34px–38px`** (không dùng nút quá lớn `44px` gây thô).
  - Nếu một card có từ **2 hành động trở lên**, chỉ giữ tối đa 1 thao tác nhanh chính (nếu cần) và gom các hành động còn lại (Sửa, Lưu trữ/Khôi phục, Xóa, Ngày nghỉ...) vào nút **More (`⋮`)**.
  - Ở màn hình **Thói quen**: luôn hiển thị rõ số lượng thói quen đang theo dõi và hỗ trợ xóa thói quen qua menu More (`⋮`).
- **Tag / Chip đang active & Nút action phụ:** Nền trắng (`#FFFFFF` ở Light mode, `theme.card` ở Dark mode) kèm viền màu thương hiệu (`theme.brand`), dùng chung `getOutlinedBrandStyle(theme)` (`Thử nhắc`, `Xuất`, `Về hôm nay`, `+ Thêm`, `Chỉnh sửa`, `Sao lưu Cloud`, `+ Tạo thói quen đầu tiên`), không tô nền xanh nhạt (`brandLight`).
- **Toggle Switch:** Khi bật (`active`), nút tròn giữ màu trắng `#FFFFFF` nổi bật trên nền track xanh (`KoraSwitch`).

## 2. Danh sách Borderless, Lịch, Timeline & Chuyển động
- **Padding chuẩn toàn app (`16px`):** Mọi màn hình chính (`paddingHorizontal: 16`) và mọi Bottom Sheet (`padding: 16`, `paddingBottom: 24`) dùng chuẩn `16px` thay vì `20–24px` để giữ không gian thoáng mà không bị hẹp trên di động.
- **Thẻ Tổng quan hôm nay:**
  - Chỉ dùng **1** biểu đồ tiến độ là **Circle Progress** (hiển thị `x/x` + `%` ngay trong vòng tròn), không đặt thêm thanh progress ngang ở đáy thẻ và không nhét `(x/x)` vào câu truyền động lực.
  - **Không dùng badge pill trạng thái (`Hôm nay` / `Lịch sử` / `Sắp tới`)** ở dòng đầu thẻ Tổng quan — chỉ dùng text gọn nhẹ (`Hôm nay · Thứ 6, 18 Thg 12`, hoặc chỉ ngày nếu là ngày khác) và giữ duy nhất 1 dòng ghi chú `Chỉ xem` / `Xem trước` ở dưới khi cần.
- **Nguyên tắc thiết kế sạch (Zero Visual Noise):**
  - Không lặp lại cùng một thông tin ở 2 vị trí gần nhau (ví dụ: đã có icon check bên phải thì không gắn thêm badge tick trên icon bên trái; đã có `Lịch sử chỉ xem` ở dòng dưới thì không gắn thêm pill `Lịch sử` ở dòng trên).
  - Không dùng pill/badge hoặc viền bao quanh khi text thuần hoặc thay đổi nền nhẹ đã đủ rõ ràng; ưu tiên thao tác tối giản (`Check` tròn viền mảnh, nút `⋮` trần không khung).
- **Timeline Hôm nay (Trái = Thời gian, Phải = Thao tác):**
  - Cột **trái** hiển thị mốc giờ (`HH:MM` / `Hiện tại`) chạy dọc theo trục nối liền **node icon pastel** của thói quen; bỏ giờ lặp lại khỏi dòng phụ trong card. Khi hoàn thành, node icon giữ màu chủ đạo của thói quen ở sắc độ pastel đậm vừa (`pastel.bgStrong`, ~16–18% Light / ~25–26% Dark, icon 100%) để phân biệt rõ với trạng thái chưa làm (`#FFFFFF` nổi bóng).
  - Cột **phải** là vùng ngón tay cái: nút Check-in tròn và nút `+` Counter dùng chung kích thước vòng tròn **`24×24`** trong vùng chạm **`32×32`** để thẳng hàng tuyệt đối với nhau, đặt cạnh nút `⋮` More gọn gàng.
- **Hạn chế lồng khối trong nền trắng:**
  - Trong **Cài đặt → Dữ liệu của bạn** (đã nằm trong card trắng), các dòng thao tác hiển thị dạng **borderless nhẹ** ngăn cách bằng đường kẻ mảnh (tương tự phần Ngôn ngữ/Nhắc nhở phía trên), không đóng khung xám/kem từng dòng.
  - Trong **Thông báo (`NotificationsModal`)**, các item cũng để **borderless**, chỉ hiện nền nhấn nhẹ khi `hover` hoặc `pressed` / click.
- **Calendar:**
  - Dưới mỗi ngày hiển thị **Mini Progress Ring (`18px`)** thể hiện tỷ lệ hoàn thành ngày đó thay cho dấu chấm/icon stack.
  - Dải lịch tuần hỗ trợ **vuốt/cuộn ngang** để chuyển tuần.
  - Khi bấm mở rộng lịch tháng, hiển thị dạng **Bottom Sheet Modal cuộn ngang từng tháng**: tiêu đề gọn (`Tháng M/YYYY`) kèm `< >` ở **bên trái**, còn `Về hôm nay` và nút `X` tách riêng ở **bên phải**.
- **Motion & Transitions:** Mọi chuyển động (progress, lịch, hover/press, modal, chuyển màn hình) đều sử dụng transition/easing mượt (`ease` / `cubic-bezier` trên web, `Easing.out(Easing.cubic)` trên React Native).

## 3. Cấu trúc Tài khoản, Header & Giao diện 3 chế độ
- **Tách riêng Tài khoản & Cài đặt (Ưu tiên Tài khoản có Avatar):**
  - **Tài khoản / Hồ sơ cá nhân** là một màn hình/trang thông tin riêng có **Avatar**, tên, trọng tâm, tiến độ/trạng thái Khách hoặc đồng bộ Cloud, liên kết trực tiếp tới trang **Cài đặt**.
  - **Cài đặt** là trang thiết lập riêng biệt (Ngôn ngữ, Giao diện, Haptics, Nhắc nhở, Dữ liệu).
- **Header tối giản:**
  - Không đặt nút `+` tạo mới và nút chuyển đổi giao diện Sáng/Tối lên Header (tạo mới đã có FAB `+` ở thanh điều hướng).
  - Header chỉ giữ logo/lời chào bên trái và **Thông báo (Chuông) + Avatar Tài khoản** bên phải.
- **Chuyển đổi giao diện (Theme Mode):** Chỉ đặt trong trang **Cài đặt** với 3 lựa chọn: **Theo hệ thống (`System`) | Sáng (`Light`) | Tối (`Dark`)**.

## 4. Giọng điệu & Nội dung UX (UX Content & Sự tận tâm)
- **Thân thiện, tự nhiên, tận tâm (Human, Warm & Caring):** Tránh văn phong máy móc kiểu AI hoặc quá trang trọng/dài dòng; viết ngắn gọn, gần gũi như một người bạn đồng hành thực sự quan tâm đến thói quen của người tập.
- **Cá nhân hóa bằng tên người dùng (`state.profile.name`):** Khi người dùng đã nhập tên, các thông điệp chúc mừng (`CelebrationOverlay`, thông báo chuỗi ngày/trọn ngày), tiêu đề động lực ở `TodayScreen`, lời nhắc đúng giờ, thông báo toast, hộp thoại xác nhận xóa và hỏi thăm ngày nghỉ đều xưng hô thân mật bằng tên của họ (fallback tự nhiên khi chưa đặt tên).
- **Xác nhận xóa mang tính níu giữ & nuối tiếc (`HabitCareModal`):**
  - Không bao giờ xóa thẳng tay không hỏi; hộp thoại xác nhận nhắc lại chuỗi ngày/công sức đã xây để tạo động lực giữ lại, ưu tiên CTA **"Giữ lại, mình tập tiếp"** và gợi ý **"Chỉ tạm dừng thôi"** trước khi cho phép xóa hẳn.
- **Thuật ngữ rõ nghĩa ("Tạm dừng" thay vì "Lưu trữ"):** Không dùng chữ *"Lưu trữ"* (dễ gây hiểu nhầm với "lưu lại để dùng tiếp"); dùng **"Tạm dừng thói quen"** / tab **"Tạm dừng"** và **"Tiếp tục tập lại"** để người dùng hiểu rõ thói quen tạm rời khỏi `Đang tập` nhưng vẫn giữ nguyên lịch sử.
- **Hỏi thăm khi chọn Ngày nghỉ (`HabitCareModal`):** Khi người dùng chọn nghỉ hôm nay, Kora hỏi thăm trạng thái (mệt / bận / nghỉ chủ động / tâm trạng) kèm lời động viên dịu dàng tương ứng và khẳng định chuỗi ngày vẫn được bảo toàn.
- **Tạo động lực & Kỷ luật thay vì chỉ báo cáo con số:**
  - Thay câu khô khan kiểu *"Đã xong x/x thói quen"* bằng thông điệp truyền động lực theo từng mức tiến độ.
  - Các lời chúc mừng (`CelebrationOverlay`, thông báo streak) nhấn mạnh vào **sự kiên trì, kỷ luật và chiến thắng bản thân mỗi ngày** chứ không chỉ thông báo đã tick xong.
