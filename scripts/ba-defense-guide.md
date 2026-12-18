# DriveX — Hướng dẫn trình bày phần Business Analyst

Tài liệu hỗ trợ chuẩn bị bảo vệ, không thay thế các đặc tả chính thức trong `docs/`. Các nội dung dưới đây là gợi ý trình bày dựa trên tài liệu dự án; không xác nhận KPI đã đạt hoặc bổ sung phạm vi sản phẩm.

## 1. Problem Statement

Trình bày theo thứ tự: người gặp vấn đề → vấn đề hiện tại → tác động → cách giải quyết tạm thời.

- Buyer gặp tin xe cũ hoặc thiếu tin cậy, khó đánh giá ODO/pháp lý và tổng chi phí sở hữu.
- Seller/Dealer quản lý thông tin xe và yêu cầu xem xe qua nhiều kênh rời rạc.
- Admin cần kiểm duyệt, xử lý báo cáo và theo dõi quyết định một cách có cấu trúc.
- v2.0 mở rộng sang rủi ro đặt cọc, kiểm định và phối hợp giao dịch.

Nguồn: [Product Vision](../docs/product/product-vision.md), [Personas](../docs/product/user-personas.md), [Problem Validation](../docs/product/problem-validation.md).

Khi nói về khảo sát hoặc thị trường, phân biệt bằng chứng nội bộ/proxy với nghiên cứu người dùng thật. Không diễn giải persona thành người đã được phỏng vấn.

## 2. Business Goal & Expected Outcome

Phân biệt **output** (chức năng được xây dựng) với **outcome** (thay đổi mong muốn trong hành vi hoặc hiệu quả kinh doanh).

| Phiên bản | Output tiêu biểu                                 | Outcome/target trong tài liệu                                                                 |
| --------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| v1.0      | Tìm kiếm, dự toán lăn bánh, đặt lịch, kiểm duyệt | Tìm xe → đặt lịch dưới 3 phút; 100% tin mới/chỉnh sửa quan trọng được kiểm duyệt              |
| v1.1      | So sánh, report, alert giảm giá                  | So sánh dưới 2 phút; ít nhất 80% report được xử lý trong 24 giờ                               |
| v2.0      | Escrow sandbox, kiểm định, KYC, chat             | Không release trước kiểm định hoàn tất; ít nhất 30% lịch lái thử đã xác nhận chuyển thành cọc |

Nguồn: [Goals & Scope](../docs/product/product-goals-scope.md), [Roadmap](../docs/product/roadmap.md).

Các con số trên là mục tiêu. Muốn nói “đã đạt” phải có kết quả đo phù hợp, nêu rõ mẫu, thời điểm và môi trường; test PASS không tự chứng minh outcome kinh doanh.

## 3. PRD

Giải thích PRD chuyển mục tiêu và phạm vi thành yêu cầu có thể thiết kế, triển khai và kiểm thử:

- Actors và RBAC: ai được làm gì, với tài nguyên của ai.
- Functional Requirements (FR): hệ thống phải cung cấp hành vi nào.
- Business Rules (BR): điều kiện và ràng buộc chi phối hành vi.
- Non-Functional Requirements (NFR): tiêu chí chất lượng và cách xác minh.
- State machines: trạng thái hợp lệ, actor, guard và tác động khi chuyển trạng thái.

Nguồn chính thức: [PRD](../docs/planning/prd.md). [Template BA](../.agents/skills/ba-skill/references/prd-template.md) chỉ là khung tham khảo; mã và luồng mẫu có thể khác bản đã chốt.

## 4. User Journey Map

Chọn một actor và trình bày xuyên suốt các giai đoạn, thay vì chỉ liệt kê màn hình.

Ví dụ Buyer v1.0: khám phá/lọc xe → đánh giá thông số và chi phí → lưu xe/đăng nhập/đặt lịch → theo dõi xác nhận và đi xem xe.

Ở mỗi giai đoạn, giải thích hành động, touchpoint, suy nghĩ/cảm xúc, pain point và cơ hội hệ thống. Các cảm xúc trong journey là mô hình phân tích, không phải trích dẫn phỏng vấn đã được chứng thực.

Nguồn: [User Journey Map](../docs/planning/user-journey-map.md). Dùng [User Story Map](../docs/planning/user-story-map.md) để giải thích cách cắt release theo hành trình; hai loại bản đồ phục vụ mục đích khác nhau.

## 5. Product Backlog

Giải thích mỗi item thông qua giá trị, mức ưu tiên, effort, phụ thuộc và phiên bản mục tiêu. Backlog hiện dùng MoSCoW, mức High/Medium/Low và priority rank; không tự chuyển các mức này thành story points hoặc velocity.

Nguồn: [Product Backlog](../docs/product/product-backlog.md), [Feature List](../docs/product/feature-list.md), [Decision Log](../docs/product/decision-log.md).

Chú ý các dòng superseded: giữ ID để truy vết lịch sử, không tính thành chức năng mới độc lập.

## 6. User Stories & Acceptance Criteria

User Story giải thích actor, nhu cầu và giá trị qua cấu trúc **As a / I want / So that**. Acceptance Criteria diễn tả kết quả quan sát được qua **Given / When / Then**, gồm cả thành công và tình huống bị chặn.

Ví dụ diễn giải từ `FR-09` và `BR-07`: Given Buyer có một lịch `PENDING` hoặc `CONFIRMED` trên xe X, When Buyer đặt thêm lịch cho xe X, Then hệ thống từ chối lịch đang hoạt động bị trùng, kể cả khi đổi ngày/slot.

Nguồn: [User Stories](../docs/product/user-stories.md), [PRD](../docs/planning/prd.md). Ví dụ trên là diễn giải quy tắc đã chốt, không phải trích nguyên văn AC cũ trong `US-11`.

## 7. Traceability Matrix

Dùng một ví dụ để giải thích toàn bộ chuỗi:

`Goal 1 → FT-10 → BL-09 → US-11 → FR-09 / BR-07 / NFR-03 → SCR-02 / SCR-05 / MODAL-01 → Implementation → Test`.

Các đầu mối để mở khi trình bày:

- [RTM nghiệp vụ](../docs/planning/traceability-matrix.md): quan hệ mục tiêu, feature, backlog, yêu cầu và UI.
- [Bookings module delivery](../docs/implementation/modules/bookings.md): mô tả triển khai và bằng chứng.
- [BookingsService](../apps/api/src/modules/bookings/bookings.service.ts): kiểm tra điều kiện đặt lịch.
- [API test](../apps/api/test/m4-transactions-admin.e2e-spec.ts), [Browser test](../e2e/bookings-admin.spec.ts): các tình huống cần đọc và đối chiếu assertion.
- [QA RTM](../docs/quality/test-traceability-matrix.md): truy vết kiểm thử và trạng thái được ghi nhận.

Một đường liên kết có đủ ID chưa đồng nghĩa với bao phủ đủ mọi AC. Cần đọc hành vi và assertion thực tế.

## Trước buổi bảo vệ

Chạy thủ công `node scripts/ba-audit.mjs`, đọc cảnh báo và dùng [checklist BA](ba-review-checklist.md) để chuẩn bị bằng chứng. Script chỉ kiểm tra sự tồn tại của ID và một số marker, không tự kiểm định nghiệp vụ hay thay thế QA.

## Thực hành truy vết một quy tắc khi được hỏi

Với câu hỏi “Làm sao ngăn Buyer đặt trùng lịch cho cùng xe?”, có thể lần theo ba lớp bằng chứng:

1. **Yêu cầu:** mở `BR-07` và `FR-09` trong PRD; giải thích “một lịch active/buyer/xe”, không phải chỉ trùng ngày và slot.
2. **Triển khai:** đọc `BookingsService.create` cùng partial unique index `uq_appt_active_per_buyer_car` trong [migration constraints](../apps/api/prisma/migrations/20261211103700_constraints/migration.sql). Kiểm tra điều kiện API và ràng buộc DB là hai lớp khác nhau.
3. **Kiểm thử:** đọc assertion về duplicate và parallel booking trong [M4 API test](../apps/api/test/m4-transactions-admin.e2e-spec.ts). Nếu chưa chạy lại, nói rõ đây là bằng chứng từ mã test và báo cáo lịch sử.

Lệnh hỗ trợ tìm vị trí, không thay thế việc đọc bằng chứng:

```sh
node scripts/ba-find-references.mjs BR-07 --scope=docs
node scripts/ba-find-references.mjs BR-07 --scope=code
node scripts/ba-find-references.mjs BR-07 --scope=tests
```

Phạm vi `tests` chỉ tìm API/browser test; unit test đặt cạnh source nằm trong `code`. Một file không ghi mã BR vẫn có thể triển khai hoặc kiểm thử quy tắc đó.

## Khi leader review phần BA

Trình bày thay đổi, lý do, file liên quan, bằng chứng kiểm tra và giới hạn. Phân biệt “đã tạo branch”, “đã mở PR”, “đã được review” và “đã merge”; không coi chúng là một trạng thái duy nhất. Branch rule và số commit không thay thế chất lượng nội dung hoặc sự phê duyệt yêu cầu.
