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

| Thẻ xe trên điện thoại, rộng 375 px | Bộ tính phí trên màn hình rộng 1440 px |
|---|---|
| ![Thẻ Ford Everest với giá rút gọn và trạng thái Available](design-demo/ford.png) | ![Dự toán chi phí lăn bánh khi chọn Đà Nẵng](design-demo/cost.png) |

Hai ảnh chụp trực tiếp các thành phần trong prototype v1.0. Mức phí là dữ liệu mô phỏng của dự án.

1. **Mở yêu cầu** · Chỉ [US-09](../docs/product/user-stories.md#L141). Nói “Người mua cần biết tổng số tiền dự kiến trước khi đi xem xe”.
2. **Chỉ thẻ xe** · Chọn **Registered Buyer**, tìm **2022 Ford Everest Titanium 4x2**. Trên SCR-01, giá là **1,15 tỷ ₫**. Chỉ ra nhãn Available, đời xe, ODO, hộp số, nhiên liệu và địa điểm. Đây là [COMP-03](../docs/design/component-library.md#L38).
3. **Bấm Details** · SCR-02 hiển thị **1.150.000.000 ₫**. Giải thích người mua cần lướt nhanh khi xem nhiều xe và cần con số chính xác khi tính ngân sách.
4. **Đổi tỉnh** · Trong **Vietnam On-Road Cost Estimator**, đổi **Ho Chi Minh City** sang **Da Nang**. Tổng dự toán chuyển từ **1.195.380.700 ₫** xuống **1.176.380.700 ₫**. Giá xe giữ nguyên. [Dữ liệu mẫu](../apps/prototype/src/data/mockData.js#L40) đặt phí biển số lần lượt 20 triệu và 1 triệu đồng, nên chênh lệch đúng 19 triệu.
5. **Nối sang BA** · Mở [đặc tả COMP-06](../docs/design/component-library.md#L57), [mã prototype](../apps/prototype/src/components/OnRoadCalculator.jsx#L21) rồi [RTM-07](../docs/planning/traceability-matrix.md#L17). BA đã nối FT-06 và US-09 với SCR-02, COMP-06, FR-07 và BR-06. Đây là bằng chứng đầu ra Design được dùng tiếp.

**Câu hỏi tự kiểm tra** · Nếu chỉ còn 20 giây, bạn có thể chỉ ra vì sao tổng tiền thay đổi, tệp nào quy định cách hiển thị và ai xác định quy tắc tính phí không?

**Nếu giảng viên yêu cầu đổi vai trò**, dùng thanh Prototype Role Switcher. Chọn **Seller / Dealer** để mở [SCR-06](../docs/design/screen-spec.md#L64) và chỉ ra trạng thái tin đăng. Chọn **Platform Admin** để mở [SCR-08](../docs/design/screen-spec.md#L90) và giải thích vì sao người kiểm duyệt phải ghi lý do khi từ chối. Thanh chuyển vai trò giúp demo nhanh bằng dữ liệu giả lập. Việc này chưa kiểm tra xác thực hay phân quyền của ứng dụng thật.

## 5. Hai tình huống phản biện đáng luyện

### Xe Reserved có được đặt lịch hay không?

Trong bản mẫu, mở **2022 Toyota Corolla Cross 1.8V** có nhãn Reserved. Bấm **Book Test Drive / Viewing**. Hộp thoại vẫn mở và hiển thị thông báo cho phép yêu cầu dự phòng. Đây là hành vi có thể quan sát trên prototype v1.0.

| Nguồn | Kết quả đối chiếu |
|---|---|
| [US-11](../docs/product/user-stories.md#L180), [SCR-02](../docs/design/screen-spec.md#L31), [COMP-07](../docs/design/component-library.md#L74) và [prototype](../apps/prototype/src/screens/VehicleDetailScreen.jsx#L94) | Vẫn cho yêu cầu dự phòng với xe Reserved. |
| [PRD mục điều chỉnh](../docs/planning/prd.md#L64) và [BR-07](../docs/planning/prd.md#L241) | Chỉ được đặt mới khi xe Available. Người mua vẫn có thể xem tin Reserved. |

**Câu trả lời mẫu** · “Khi rà prototype với PRD, em thấy hai bản khác nhau. Theo quy tắc đã chốt, em sẽ giữ nhãn Reserved, khóa nút đặt lịch và giải thích xe đang được giữ chỗ. Em cần đồng bộ với PO và BA, rà [token](../docs/design/design-tokens.md#L33), [luồng B10](../docs/design/user-flow.md#L41), COMP-07, SCR-02 và MODAL-01. Sau đó em đề nghị QA kiểm tra trên cả máy tính và điện thoại. Khi demo em chỉ rõ đây là bản mẫu cũ.”

### Vì sao đặc tả có 14 màn hình mà prototype chỉ có 9?

| Phiên bản | Phạm vi thiết kế | Minh họa ở đâu? |
|---|---|---|
| MVP v1.0 | SCR-01–09, MODAL-01–03 | Prototype có thể bấm thử. |
| v1.1 | Thêm SCR-10 so sánh, MODAL-04 báo cáo tin | [Đặc tả bổ sung](../docs/design/screen-spec.md#L117). |
| v2.0 | Thêm SCR-11–14 và MODAL-05–06 cho cọc, kiểm định, chat và quản trị | [Đặc tả bổ sung](../docs/design/screen-spec.md#L148). |

[Quyết định bàn giao](../docs/design/screen-spec.md#L189) ghi rõ giữ prototype ở v1.0. Từng phiên bản có phạm vi riêng. Khi demo màn hình mới hơn, mở đúng đặc tả hoặc ứng dụng `apps/web/` tương ứng.

## 6. Dùng Design Skill trong Codex như thế nào?

### Khi giảng viên muốn xem cách dùng trên dự án hiện tại

Mở thư mục gốc DriveX. Dán prompt mẫu này vào Codex. Chế độ chỉ đọc phù hợp khi bạn đang giải thích thiết kế đã có.

```text
$drivex-design-skill
Chỉ đọc, không ghi tệp. Hãy giúp tôi rà UI/UX của MVP v1.0.
Đọc 5 đầu vào bắt buộc từ PO. Với US-09, lập bảng gồm nhu cầu,
tiêu chí chấp nhận, màn hình, component, design token và tệp prototype.
Chỉ ra chỗ nào cần kiểm tra ở 375px và 1440px.
Đối chiếu thêm hành vi đặt lịch xe Reserved trên prototype với BR-07
trong PRD đã duyệt. Tách hành vi hiện tại khỏi đề xuất sửa.
Dẫn đường dẫn cụ thể và trả lời bằng tiếng Việt.
```

**Cách đánh giá câu trả lời của AI** · Kiểm tra agent có tìm đúng FT-06, US-09, SCR-02, COMP-06 và `OnRoadCalculator.jsx` không. Yêu cầu chỉ ra chỗ hiển thị tổng tiền và lưu ý ước tính. Nếu agent nói “mọi màn hình đã đạt”, yêu cầu nó đưa ra kết quả kiểm tra theo từng màn hình.

### Khi bắt đầu một yêu cầu thiết kế mới

```text
$drivex-design-skill
Chỉ chạy Phase 1 cho [mã tính năng] thuộc [phiên bản đã được PO duyệt].
Đọc các đầu vào bắt buộc, xác định người dùng, tác vụ, màn hình và
phạm vi loại trừ. Hỏi 4–5 câu về hướng thiết kế, bố cục, công nghệ
và dữ liệu mẫu. Dừng chờ tôi trả lời, chưa tạo tài liệu hoặc code.
```

Sau khi trả lời, yêu cầu agent trình bày Phase 2. Ví dụ có thể chọn nền sáng, thẻ xe thoáng, giá rút gọn ở danh sách và giá đầy đủ ở chi tiết. Yêu cầu minh họa cả trường hợp không có xe phù hợp. Khi nhóm đã thống nhất, xác nhận phần được phép viết ở Phase 3–4. Nếu chỉ duyệt thay đổi đặc tả, nêu rõ giữ nguyên prototype.

## 7. Mười câu vấn đáp nên luyện

| Giảng viên có thể hỏi | Cách trả lời có căn cứ |
|---|---|
| **1. Design Skill có tác dụng gì nếu AI có thể vẽ giao diện từ một câu lệnh?** | Skill buộc agent đọc phạm vi, persona và tiêu chí trước. Nhóm có hai điểm duyệt, bốn mẫu chung và bước kiểm tra màn hình với tính năng. Mở [quy trình](../.agents/skills/design-skill/SKILL.md#L40) để minh họa. |
| **2. UI và UX khác nhau thế nào trong ví dụ này?** | UI là nhãn tỉnh, ô chọn, màu và kiểu chữ của tổng tiền. UX là việc người mua đổi tỉnh và hiểu ngay ngân sách thay đổi bao nhiêu mà không phải tự cộng phí. |
| **3. Vì sao phải có Design Tokens và Component Library riêng?** | Token quy định giá trị dùng chung. Component kết hợp chúng thành một phần giao diện có hành vi. Ví dụ màu trạng thái lấy từ [tokens](../docs/design/design-tokens.md#L29), còn [COMP-04](../docs/design/component-library.md#L46) quy định các dạng nhãn cho tin và lịch hẹn. |
| **4. User Flow khác Screen Spec ở đâu?** | User Flow trả lời “sau khi lọc không có xe, người dùng làm gì tiếp?”. [SCR-01](../docs/design/screen-spec.md#L7) trả lời “màn hình hiện thông báo gì và nút Reset Filters ở trạng thái đó dùng để làm gì?”. |
| **5. Responsive ở DriveX được thiết kế ra sao?** | [Quy ước responsive](../docs/design/design-tokens.md#L83) dùng cột lọc bên trái ở desktop, ngăn lọc mở theo nhu cầu trên di động. Demo bằng cách đổi chiều rộng 1440 → 375 px và mở Filters. |
| **6. BA nhận gì từ Design?** | [BA Skill](../.agents/skills/ba-skill/SKILL.md#L23) yêu cầu đọc user-flow, screen-spec và kiểm tra prototype cùng tài liệu PO. BA làm rõ điều kiện, ngoại lệ và truy vết. Chỉ RTM-07 nếu hỏi về tính phí hoặc [RTM-09](../docs/planning/traceability-matrix.md#L19) nếu hỏi đặt lịch. |
| **7. Design và Architect phân công thế nào?** | Design xác định nơi chọn tỉnh, cách hiển thị phí và trạng thái lỗi. Architect dùng màn hình và PRD để thiết kế dữ liệu, API. Ví dụ Design mô tả khi nào khóa nút đặt lịch, phía hệ thống phải kiểm tra điều kiện khi nhận yêu cầu. |
| **8. Cho một ví dụ thiết kế thay đổi sau khi đối chiếu.** | Commit `cfe1945` cập nhật [SCR-10](../docs/design/screen-spec.md#L125) khi API từ chối xe không công khai. Trước đó thiết kế định giữ cột xe Sold. Dòng quy tắc mới bỏ cột đó. Một số mô tả cũ còn cần đồng bộ. Đây là thay đổi có dấu vết Git, chưa xác định nó đến từ Sprint Review nào. |
| **9. Chứng minh trải nghiệm tốt bằng cách nào?** | Đề xuất cho người thử tự tìm xe, đổi tỉnh, đọc tổng tiền và đặt lịch. Đo số người làm đúng, thời gian, lần cần trợ giúp và bước bỏ cuộc. So với mục tiêu dưới 3 phút. Việc chạy được bản mẫu chưa chứng minh người dùng đạt mục tiêu. |
| **10. AI làm giao diện rồi em đóng góp gì cho Agile?** | Nêu việc thực sự làm như kiểm tra nhu cầu, so sánh phương án, phát hiện điểm lệch Reserved và đề xuất thay đổi. Khi có phản hồi, cùng PO và BA xem lại tiêu chí, điều chỉnh thiết kế, thử lại rồi ghi kết quả. Design là chuyên môn có thể do thành viên Developers đảm nhiệm trong Scrum. |

### Bài tập tự kiểm tra

Đóng hướng dẫn, mở [User Stories](../docs/product/user-stories.md#L141) rồi tự tìm đúng bốn tệp Design và component React cho US-09. Đổi tỉnh trên prototype, nói lý do giá thay đổi và tìm dòng BA đã dùng để ghi nhận yêu cầu. Làm được chuỗi này là bạn đã có một ví dụ xuyên suốt cho phần bảo vệ.
