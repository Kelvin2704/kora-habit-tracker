# MASTER BRIEF v2.0: KORA HABIT TRACKER
## Value-First Onboarding, Local-to-Cloud Sync & Community Module

---

## 1. Bối cảnh & Mục tiêu (Context & Goal)
Ứng dụng **Kora** (`kora-habit-tracker.vercel.app`) là web app rèn luyện thói quen với giao diện tối giản (tông teal/cream, bo góc mềm mại). 
Cấu trúc một thói quen hiện tại trong màn hình **"Thói quen mới"** bao gồm:
- `icon`: Biểu tượng đại diện
- `title`: Tên thói quen
- `trackingType`: `"checkbox"` (Check-in 1 chạm) | `"counter"` (Đếm số lượng)
- `timeOfDay`: `"all_day"` (Cả ngày) | `"morning"` (Buổi sáng) | `"afternoon"` (Buổi chiều) | `"evening"` (Buổi tối)
- `isDistributed`: Boolean (`Chia đều trong ngày` thành các mốc giờ cụ thể)
- `repeatDays`: Mảng các thứ trong tuần (`M, T, W, T, F, S, S`)
- `note`: `Ghi chú / Lý do` (Ghi chú động lực - tùy chọn)

**Mục tiêu mở rộng:**
1. **Không ép đăng nhập (Value-First Onboarding):** Cho phép dùng ngay ở chế độ Khách (Guest Mode), chỉ mời tạo tài khoản khi đã có thành quả hoặc khi muốn kết nối cộng đồng.
2. **Xây dựng cộng đồng nhẹ nhàng (Low-Noise Community):** Cho phép chia sẻ thói quen dưới dạng **Blueprint (công thức có thể Clone 1 chạm)** và **Micro-Pods (nhóm nhỏ 3–5 người check-in im lặng cùng nhau)**, tuyệt đối tránh biến app thành mạng xã hội ồn ào.

---

## 2. Quy tắc nghiệp vụ cốt lõi (Business Logic)

### Module A: Chế độ Khách (Guest Mode) & Đồng bộ dữ liệu (Local-to-Cloud)
- **Mặc định khi mở app:** Vào thẳng màn hình chính, lưu toàn bộ dữ liệu tại Local (`localStorage` / `IndexedDB`).
- **Soft Limit (Giới hạn mềm):** Cho phép tạo tối đa **3–5 thói quen** ở chế độ Khách (không giới hạn số ngày dùng thử).
- **Thời điểm vàng mời tạo tài khoản (Smart Triggers):**
  - *Cột mốc cá nhân:* Hoàn thành check-in đủ **3 ngày** (streak 3 ngày) hoặc vừa tạo thói quen thứ **3**.
  - *Cột mốc giới hạn:* Khi bấm tạo thói quen vượt quá giới hạn **5 thói quen**.
  - *Cột mốc cộng đồng (Tự nhiên nhất):* Khi người dùng bấm vào nút **"Chia sẻ lên cộng đồng"**, **"Tìm bạn tập chung"** hoặc **"Áp dụng (Clone)"** một thói quen từ cộng đồng.
- **Quy tắc UI/UX lời mời:** Dùng banner nhỏ hoặc bottom sheet nhẹ nhàng (có nút **"Để sau / Not now"** rõ ràng). Nếu người dùng bỏ qua, ẩn lời mời ít nhất **3–5 ngày**.
- **Seamless Local-to-Cloud Merge:** Khi người dùng đăng ký/đăng nhập (ưu tiên OAuth 1 chạm Google/Apple), hệ thống **tự động gộp toàn bộ thói quen, cấu hình và lịch sử check-in từ Local lên Cloud** mà không làm mất dữ liệu cũ, sau đó thông báo: *"Đã sao lưu thành công [X] thói quen và tiến độ của bạn!"*.

### Module B: Chia sẻ Blueprint & Clone 1 chạm (Cộng đồng không rác)
Tận dụng chính cấu trúc màn hình **"Thói quen mới"** để biến mỗi thói quen thành một thẻ công thức chuẩn:
- **Mặc định riêng tư (Opt-in):** Mọi thói quen tạo ra mặc định là `visibility: "private"`.
- **Tích hợp ngay vào form "Thói quen mới" (và màn hình chỉnh sửa):**
  - Bổ sung một mục tùy chọn gọn gàng bên dưới phần `Ghi chú / Lý do`:
    - Toggle / Segmented control: **Chế độ hiển thị** (`Riêng tư` | `Chia sẻ cộng đồng`).
  - Khi bật `Chia sẻ cộng đồng`, trường `Ghi chú / Lý do` sẽ trở thành *"Mẹo hoặc lý do thói quen này hiệu quả với bạn"* để người khác đọc và học hỏi.
- **Cơ chế Clone (Adopt 1 chạm):**
  - Ở tab **Cộng đồng (Khám phá)**, hiển thị các thẻ thói quen (Blueprint Card) gồm: *Icon, Tên, Hình thức (`1 chạm`/`Đếm`), Buổi/Mốc giờ, Tần suất, Ghi chú của tác giả, Số người đang tập cùng*.
  - Nút hành động chính: **"Áp dụng vào lịch của tôi"**. Khi bấm, mở sẵn Bottom Sheet **"Thói quen mới"** đã điền đầy đủ mọi thông số từ Blueprint (người dùng có thể sửa lại giờ/tần suất cho hợp lịch rồi bấm Lưu).

### Module C: Nhóm nhỏ tập chung (Micro-Pods)
- **Quy mô nhỏ:** Mỗi thói quen cộng đồng cho phép tạo/tham gia phòng tập chung (Pod) tối đa **3–5 người** để tạo sự kết nối gần gũi, tránh loãng.
- **Check-in im lặng (Low-friction Social):** Không làm tính năng chat/bình luận dài dòng. Chỉ hiển thị danh sách thành viên trong Pod kèm trạng thái hôm nay (ví dụ: *"A Lộc • Đã hoàn thành • Streak 5 ngày"*) và **1 nút tương tác cổ vũ** (đập tay 👏 / thả lửa 🔥).

---

## 3. Yêu cầu đầu ra (Deliverables)
Dựa trên giao diện Kora (tông màu teal/cream, tối giản) và tech stack hiện tại (**[điền stack của bạn, ví dụ: Next.js + Tailwind + Supabase]**), hãy giúp tôi:
1. **Cập nhật Schema dữ liệu:**
   - Bảng `habits` (bổ sung `visibility`, `source_blueprint_id`, `sync_status`).
   - Bảng `habit_blueprints` (dữ liệu thói quen công khai để cộng đồng clone).
   - Bảng `pods` và `pod_members` (quản lý nhóm nhỏ 3–5 người, streak chung, trạng thái check-in hôm nay).
   - Bảng `pod_cheers` (lưu lượt cổ vũ trong ngày).
2. **Thiết kế UI component bổ sung cho Bottom Sheet "Thói quen mới":**
   - Giữ đúng style hiện tại của Kora (`rounded-2xl`, nền `#F5F2EB`, nút active `#116A63`...).
   - Thêm toggle `Chia sẻ với cộng đồng` gọn gàng, không làm form bị dài/rối.
3. **Viết logic cốt lõi:**
   - Hàm `syncLocalToCloud(userId)` an toàn (chống trùng lặp dữ liệu).
   - Hàm `cloneBlueprintToHabit(blueprintId)` đổ dữ liệu sẵn vào form "Thói quen mới".
   - Hàm `sendCheer(podId, targetUserId)` gửi thông báo cổ vũ 1 chạm.
