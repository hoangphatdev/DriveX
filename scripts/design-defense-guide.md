# DriveX · Hướng dẫn bảo vệ Design Skill (UI/UX)

**Phần của bạn là thiết kế trải nghiệm và giao diện.** Từ yêu cầu của PO, bạn phải giải thích được người dùng cần làm gì, nhìn thấy gì, bấm ở đâu, chuyện gì xảy ra sau đó và cách kiểm tra thiết kế bằng prototype. Trong đề cương VKU, phần này gắn trực tiếp với **Week 2 – Define & Design**, đầu ra **UI/UX Prototype**.

**Nếu chỉ có 10 phút**, đọc bài nói, làm thử demo ở mục 4, rồi tự trả lời câu hỏi ở mục 7. Có thể mở bản xem trước Markdown trong VS Code bằng `Ctrl + Shift + V` để xem sơ đồ và ảnh.

## 1. Bài nói mở đầu khoảng 40 giây

> Em phụ trách UI/UX của DriveX. Em dùng Design Skill để chuyển yêu cầu của PO thành luồng thao tác, giao diện và bản mẫu có thể bấm thử. Ví dụ, người mua muốn biết chiếc xe có vừa ngân sách sau khi cộng các khoản phí hay không. Trên danh sách, em dùng giá rút gọn để người mua dễ xem nhiều xe. Khi mở chi tiết, họ thấy giá đầy đủ, có thể chọn tỉnh đăng ký và xem từng khoản phí cùng tổng dự toán. Em sẽ mở yêu cầu US-09, chỉ ra cách thiết kế trong tài liệu và thao tác trực tiếp trên prototype.

Lời nói mẫu này dùng để giải thích thiết kế hiện có. Khi nói về đóng góp cá nhân, hãy chỉ ra phần bạn thật sự làm, rà soát hoặc đề xuất sửa.

## 2. Đầu vào của skill đến từ đâu?

- [SKILL.md](../.agents/skills/design-skill/SKILL.md) quy định quy trình, giới hạn và các bước cần con người xác nhận.
- [references/](../.agents/skills/design-skill/references/) chứa bốn mẫu Markdown. Mẫu quy định cấu trúc tài liệu.
- [docs/design/](../docs/design/) lưu các quyết định giao diện cụ thể của DriveX. [apps/prototype/](../apps/prototype/) cho phép thử những quyết định đó trên giao diện.

Theo [mục 2 của skill](../.agents/skills/design-skill/SKILL.md#L19), Design bắt đầu sau khi PO chốt phạm vi. Năm tệp bắt buộc đều nằm trong `docs/product/`.

| Đầu vào của PO | Bạn cần tìm gì? | Áp dụng vào DriveX |
|---|---|---|
| [Product Goals & Scope](../docs/product/product-goals-scope.md#L6) | Người dùng cần đạt điều gì? | Mục tiêu MVP là tìm xe, xem chi phí và gửi yêu cầu lái thử dưới 3 phút. Đây là chỉ tiêu cần đo. |
| [User Personas](../docs/product/user-personas.md#L3) | Thiết kế cho ai? Họ gặp khó khăn gì? | Người mua muốn biết tổng chi phí trước khi đi xem xe và tránh liên hệ nhầm xe đã bán. |
| [Feature List](../docs/product/feature-list.md#L15) | Tính năng nào thuộc phiên bản này? | FT-06 gồm chi tiết xe và ước tính chi phí lăn bánh theo tỉnh. |
| [User Stories & Acceptance Criteria](../docs/product/user-stories.md#L141) | Thao tác nào phải cho kết quả gì? | US-09 yêu cầu đổi tỉnh, cập nhật từng khoản, tổng tiền và hiển thị lưu ý đây là ước tính. |
| [Decision Log](../docs/product/decision-log.md#L8) | Nhóm đã chọn hoặc hoãn gì, vì sao? | DEC-02 giữ tính phí và đặt lịch. DEC-05 hoãn so sánh và chat khỏi MVP. |

**Sơ đồ bàn giao của dự án**

```mermaid
flowchart TD
    P["PO · 5 tài liệu sản phẩm"] --> D["Design · Đề xuất giao diện và luồng"]
    D --> R{"Nhóm duyệt phương án"}
    R -->|Cần sửa| D
    R -->|Đồng ý| O["4 tài liệu thiết kế và prototype"]
    O --> T["Thử thao tác, rà phạm vi, xin Design Sign-off"]
    T --> B["BA · Đối chiếu prototype với yêu cầu và viết PRD"]
    B -->|Phát hiện điểm lệch| D
    T --> A["Architect · Tham khảo màn hình và luồng"]
    B --> A
    A --> V["Dev · Xây ứng dụng thật"]
```

## 3. Workflow gồm 4 phase và 5 đầu ra

| Phase | Agent làm gì? | Bạn làm gì? |
|---|---|---|
| [1 · Context Audit & Visual Direction](../.agents/skills/design-skill/SKILL.md#L42) | Đọc 5 đầu vào, tóm tắt màn hình theo vai trò, hỏi 4–5 câu về phong cách, mật độ thông tin, công nghệ và dữ liệu mẫu. | Chọn hướng thiết kế và giải thích lý do. **Dừng để người dùng xác nhận.** |
| [2 · Design System & Information Architecture](../.agents/skills/design-skill/SKILL.md#L54) | Đề xuất màu, chữ, khoảng cách, thành phần tái sử dụng, sơ đồ điều hướng, luồng và danh sách màn hình. | Rà các trạng thái trống, bị chặn, thành công và cách dùng trên điện thoại. **Duyệt phương án trước khi tạo tệp.** |
| [3 · Design Documentation](../.agents/skills/design-skill/SKILL.md#L65) | Đọc đủ 4 mẫu rồi viết 4 tài liệu thiết kế bằng tiếng Anh. | Đối chiếu mã tính năng, thành phần, màn hình và hành vi giữa các tệp. |
| [4 · Interactive UI Prototype & Self-Check](../.agents/skills/design-skill/SKILL.md#L74) | Dựng bản mẫu tương tác bằng dữ liệu mô phỏng, kiểm tra màn hình với đặc tả và phạm vi PO. | Chạy thử nhiều vai trò ở 1440 px và 375 px, ghi các điểm lệch. Xem danh mục đầu ra, cách chạy và xác nhận bàn giao. |

**Quy trình trong skill yêu cầu hai lần dừng giữa các phase và một lần Design Sign-off cuối.** Tài liệu mô tả quy trình chưa đủ để khẳng định nhóm đã thực hiện từng lần duyệt. Khi cần bằng chứng, mở [biên bản v1.1](../docs/design/screen-spec.md#L138) và [v2.0](../docs/design/screen-spec.md#L189), đúng phiên bản được hỏi.

| Đầu ra | Câu hỏi mà tệp trả lời | Ví dụ em có thể mở ngay |
|---|---|---|
| 1. [Design Tokens](../docs/design/design-tokens.md) · [mẫu](../.agents/skills/design-skill/references/design-tokens-template.md) | Quy ước hiển thị dùng chung là gì? | Nền sáng, xanh navy `#1E3A8A`, font Inter, khoảng cách theo bội số 4 px, [cách ghi giá](../docs/design/design-tokens.md#L52). |
| 2. [Component Library](../docs/design/component-library.md) · [mẫu](../.agents/skills/design-skill/references/component-library-template.md) | Mỗi thành phần gồm gì và hoạt động ra sao? | COMP-03 là thẻ xe, COMP-04 là nhãn trạng thái, COMP-06 là bộ tính chi phí, COMP-07 là hộp thoại đặt lịch. |
| 3. [User Flow](../docs/design/user-flow.md#L27) · [mẫu](../.agents/skills/design-skill/references/user-flow-template.md) | Người dùng đi qua bước nào, khi nào rẽ nhánh? | Tìm xe → có kết quả thì mở chi tiết, không có thì cho đặt lại bộ lọc. |
| 4. [Screen Specification](../docs/design/screen-spec.md#L20) · [mẫu](../.agents/skills/design-skill/references/screen-spec-template.md) | Màn hình cụ thể đặt thành phần ở đâu, có trạng thái nào? | SCR-02 gồm ảnh, thông số, giá đầy đủ, chi phí dự tính và nút đặt lịch. |
| 5. [Interactive Prototype](../apps/prototype/README.md) | Người dùng có thể thực hiện luồng đó thế nào? | [React + Vite + Tailwind CSS](../apps/prototype/package.json), dữ liệu mẫu và công cụ chuyển vai trò. |

**Mẹo nhớ** · Token là quy ước như màu và cỡ chữ. Component là thành phần dùng lại như thẻ xe. Screen là nơi ghép các thành phần. Flow là đường đi giữa các màn hình. Prototype là phiên bản có thể bấm thử.

## 4. Demo chính trong 90 giây

Chạy trong PowerShell từ thư mục gốc DriveX. Nếu đã cài thư viện trong `apps/prototype`, có thể bỏ qua `npm.cmd ci`.

```powershell
Set-Location apps/prototype
npm.cmd ci
npm.cmd run dev
```

Mở địa chỉ Vite in trên terminal. Nhấn `Ctrl + C` để dừng sau khi trình bày. Bản mẫu dùng dữ liệu trong [mockData.js](../apps/prototype/src/data/mockData.js) và trạng thái React trong [App.jsx](../apps/prototype/src/App.jsx#L42). Có thể tải lại trang để làm lại demo.
