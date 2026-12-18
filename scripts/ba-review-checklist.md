# DriveX — Checklist rà soát nghiệp vụ và truy vết

Checklist hỗ trợ BA review thủ công. Các ô chưa đánh dấu là công việc cần xác minh, không phải defect đã xác nhận. File này không thay đổi yêu cầu, trạng thái nghiệm thu hoặc quy trình chạy dự án.

## 1. Bối cảnh và bằng chứng vấn đề

- [ ] Xác định actor, vấn đề, tác động và workaround từ Product Vision/Personas.
- [ ] Phân biệt giả định, bằng chứng proxy, kết quả QA và dữ liệu người dùng thật.
- [ ] Kiểm tra các khoảng trống bằng chứng được ghi trong `problem-validation.md`.

Nguồn: [Vision](../docs/product/product-vision.md), [Problem Validation](../docs/product/problem-validation.md).

## 2. Mục tiêu và phạm vi release

- [ ] Mỗi mục tiêu có target và cách đo; không trình bày target như kết quả đã đạt.
- [ ] Tách phạm vi v1.0, v1.1, v2.0 và các mục deferred của v2.1.
- [ ] Đối chiếu thay đổi phạm vi với `DEC-*`, không suy ra phạm vi được duyệt chỉ từ template.
- [ ] Phân biệt escrow sandbox với thanh toán tiền thật và thanh toán toàn bộ xe.

Nguồn: [Goals & Scope](../docs/product/product-goals-scope.md), [Decision Log](../docs/product/decision-log.md).

## 3. PRD, phân quyền và vòng đời

- [ ] Dùng mã BR/FR/NFR trong PRD chính thức, không dùng mã ví dụ từ template.
- [ ] Kiểm tra role và ownership riêng biệt cho mỗi thao tác được xem xét.
- [ ] Với mỗi transition, xác định trạng thái đầu/cuối, actor, guard và side effect.
- [ ] Đối chiếu các quy tắc đã làm rõ: năm từ 1990, booking chỉ `AVAILABLE`, một lịch active/buyer/xe, sale cascade huỷ cả `PENDING` và `CONFIRMED`.
- [ ] Ghi lại khác biệt giữa PO/design cũ và PRD; xem bảng xử lý xung đột trước khi kết luận code sai.

Nguồn: [PRD](../docs/planning/prd.md), [Implementation Plan — mục 3.4](../docs/implementation/implementation-plan.md).

## 4. Journey, backlog và AC

- [ ] Journey có hành động, touchpoint, pain point và cơ hội hệ thống cho actor liên quan.
- [ ] Backlog item có liên kết feature/story, ưu tiên, effort và target release.
- [ ] Không đếm dòng superseded như một item triển khai mới độc lập.
- [ ] Story nêu rõ actor, nhu cầu và giá trị; AC có kết quả quan sát được.
- [ ] Rà cả happy path, validation, wrong role/owner, trạng thái không hợp lệ và retry nếu áp dụng.
- [ ] Phân biệt AC của một story với Definition of Done chung của phần triển khai.

Nguồn: [Journey](../docs/planning/user-journey-map.md), [Backlog](../docs/product/product-backlog.md), [Stories](../docs/product/user-stories.md), [Engineering Standards](../docs/implementation/engineering-standards.md).

## 5. Truy vết từ Goal đến Test

- [ ] Chạy `node scripts/ba-audit.mjs` và đọc từng lỗi/cảnh báo kèm vị trí.
- [ ] Với item được chọn, lần theo Goal → FT → BL → US → FR/BR/NFR → SCR/MODAL.
- [ ] Kiểm tra UI đã có trong đặc tả và route/page thực tế, kể cả khi RTM còn ghi `pending`.
- [ ] Tìm controller/service/constraint thực thi quy tắc và đọc đúng nhánh xử lý.
- [ ] Tìm test tương ứng và đọc assertion; tên test hoặc sự tồn tại file chưa đủ chứng minh coverage.
- [ ] Phân biệt test đã chạy trong lượt review với kết quả lịch sử trong báo cáo.
- [ ] Với NFR, ghi rõ môi trường, mẫu đo, giới hạn và tiêu chí đạt.

Nguồn: [BA RTM](../docs/planning/traceability-matrix.md), [Screen Spec](../docs/design/screen-spec.md), [Router](../apps/web/src/app/router.tsx), [QA RTM](../docs/quality/test-traceability-matrix.md), [Release Gate](../docs/quality/release-gate.md).

## 6. Cách ghi nhận một finding

Khi cần ghi nhận kết quả review, dùng các trường sau trong ghi chú hoặc issue được phép tạo; checklist này không tự tạo issue hay cập nhật tài liệu chính thức.

| Trường          | Nội dung cần ghi                                                        |
| --------------- | ----------------------------------------------------------------------- |
| Phạm vi         | Release, actor và luồng đang xem xét                                    |
| Yêu cầu         | ID và file nguồn chính thức                                             |
| Mong đợi        | Hành vi được yêu cầu, kèm điều kiện áp dụng                             |
| Quan sát        | File/symbol/assertion đã đọc hoặc kết quả tái hiện                      |
| Loại bằng chứng | Static inspection, test execution, báo cáo lịch sử hoặc dữ liệu thực tế |
| Khoảng lệch     | Mô tả cụ thể; chưa kết luận khi bằng chứng chưa đủ                      |
| Tác động        | Actor và quy tắc có thể bị ảnh hưởng                                    |
| Bước tiếp theo  | Cần làm rõ yêu cầu, bổ sung xác minh hay chuyển cho vai trò phụ trách   |

## 7. Hoàn tất review

- [ ] Chỉ đánh dấu mục đã có bằng chứng; ghi rõ phần chưa xác minh.
- [ ] Không gọi QA PASS là đã đạt tất cả KPI kinh doanh hoặc kiểm chứng production.
- [ ] Không khẳng định dự án vận hành đầy đủ Scrum nếu chỉ có backlog, milestone và sign-off.
- [ ] Mọi đề xuất thay đổi yêu cầu được tách khỏi nội dung baseline đã duyệt.

Hai file hỗ trợ BA và script audit trong `scripts/` đều sử dụng thủ công. Checklist này không bổ sung bước bắt buộc cho CI hoặc release gate hiện có.

## 8. Chuẩn bị PR cho leader

- [ ] Branch chứa thay đổi nội dung thực tế so với `main`, không chỉ là bản sao của các file đã merge.
- [ ] Diff chỉ gồm file trong phạm vi review; không dùng `git add .` khi workspace có thay đổi khác.
- [ ] Ghi mục đích và hành vi trước/sau của công cụ hoặc tài liệu được sửa.
- [ ] Kiểm tra tham chiếu `COMP-*` và `MODAL-*` bên cạnh `SCR-*`; một màn hình tồn tại chưa chứng minh mọi thành phần đã được đặc tả.
- [ ] Chạy audit mặc định; nếu dùng `--strict`, phân biệt exit code `2` do warning với exit code `1` do error.
- [ ] Dùng `--scope=docs`, `code`, `tests` để tìm bằng chứng theo lớp; nhớ unit test đặt cạnh source thuộc `code`.
- [ ] Kiểm tra lệnh cũ vẫn chạy được, input sai báo lỗi và các liên kết tài liệu còn hợp lệ.
- [ ] PR ghi rõ lệnh đã chạy, kết quả và phần chưa kiểm chứng; không tự đánh dấu checklist là PASS khi chưa làm.
- [ ] Leader quyết định merge; không coi PR đang mở là nội dung đã được duyệt.

Tham khảo lệnh và exit code trong [README BA](README.ba.md). Checklist này hướng dẫn cách review, không tự thay đổi branch protection hoặc quyền trên GitHub.
