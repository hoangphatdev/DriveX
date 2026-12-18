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
