import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { ContentPageLayout, ContentSection } from './ContentPageLayout';

export function TermsPage(): ReactElement {
  return (
    <ContentPageLayout
      eyebrow="Pháp lý"
      title="Điều khoản sử dụng"
      intro="Các điều khoản dưới đây quy định việc bạn sử dụng nền tảng DriveX với vai trò người mua, người bán hoặc khách truy cập."
      updatedAt="19/12/2026"
    >
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <ContentSection title="1. Chấp nhận điều khoản">
          <p>
            Khi truy cập hoặc tạo tài khoản trên DriveX, bạn đồng ý tuân thủ các điều khoản này cùng
            chính sách bảo mật đi kèm. Nếu không đồng ý, vui lòng ngừng sử dụng nền tảng.
          </p>
        </ContentSection>

        <ContentSection title="2. Tài khoản người dùng">
          <ul className="list-disc space-y-2 pl-5">
            <li>Bạn chịu trách nhiệm bảo mật thông tin đăng nhập và mọi hoạt động dưới tài khoản của mình.</li>
            <li>Thông tin đăng ký phải chính xác, đầy đủ và được cập nhật khi có thay đổi.</li>
            <li>DriveX có thể tạm khoá tài khoản có dấu hiệu giả mạo, vi phạm pháp luật hoặc gây hại cho người dùng khác.</li>
          </ul>
        </ContentSection>

        <ContentSection title="3. Đăng tin và nội dung">
          <ul className="list-disc space-y-2 pl-5">
            <li>Tin đăng phải đúng sự thật về chiếc xe: tình trạng, số km, đời xe, giá và giấy tờ pháp lý.</li>
            <li>Người bán cần có quyền hợp pháp với chiếc xe được rao bán.</li>
            <li>Mọi tin đăng đều được kiểm duyệt trước khi công khai; DriveX có quyền từ chối hoặc gỡ tin không đủ điều kiện.</li>
            <li>Ảnh và nội dung bạn đăng phải do bạn sở hữu hoặc có quyền sử dụng.</li>
          </ul>
        </ContentSection>

        <ContentSection title="4. Giao dịch giữa người mua và người bán">
          <p>
            DriveX là nền tảng kết nối, không phải bên bán xe. Hợp đồng mua bán và việc chuyển giao xe,
            giấy tờ được thực hiện giữa người mua và người bán. Hai bên có trách nhiệm kiểm tra xe,
            giấy tờ và điều khoản thanh toán trước khi giao dịch.
          </p>
        </ContentSection>

        <ContentSection title="5. Đặt cọc giữ xe">
          <ul className="list-disc space-y-2 pl-5">
            <li>Khoản cọc mặc định là 5% giá xe, tối thiểu 1 triệu và tối đa 20 triệu đồng.</li>
            <li>Khoản cọc giữ xe trong tối đa 48 giờ và được trừ vào giá khi giao dịch hoàn tất.</li>
            <li>Việc hoàn cọc hoặc mất cọc tuỳ thuộc bên huỷ giao dịch và lý do huỷ, được hiển thị trước khi bạn xác nhận.</li>
          </ul>
        </ContentSection>

        <ContentSection title="6. Hành vi bị cấm">
          <ul className="list-disc space-y-2 pl-5">
            <li>Đăng tin giả, giá gây nhiễu hoặc giả mạo người bán khác.</li>
            <li>Dùng nền tảng để lừa đảo, quấy rối hoặc thu thập dữ liệu người dùng trái phép.</li>
            <li>Sao chép, dịch ngược hoặc gây quá tải hệ thống DriveX.</li>
          </ul>
        </ContentSection>

        <ContentSection title="7. Giới hạn trách nhiệm">
          <p>
            DriveX nỗ lực kiểm duyệt nội dung nhưng không bảo đảm tuyệt đối mọi thông tin do người
            dùng cung cấp. Trong phạm vi pháp luật cho phép, DriveX không chịu trách nhiệm cho thiệt
            hại phát sinh từ giao dịch giữa người mua và người bán.
          </p>
        </ContentSection>

        <ContentSection title="8. Thay đổi điều khoản">
          <p>
            DriveX có thể cập nhật điều khoản theo thời gian và sẽ thông báo các thay đổi quan trọng
            trên nền tảng. Việc tiếp tục sử dụng sau thời điểm cập nhật đồng nghĩa bạn chấp nhận điều
            khoản mới.
          </p>
        </ContentSection>

        <ContentSection title="9. Liên hệ">
          <p>
            Mọi thắc mắc về điều khoản, vui lòng gửi email tới hotro@drivex.vn hoặc xem{' '}
            <Link className="font-semibold text-primary-600 hover:underline dark:text-primary-300" to="/contact">
              trang liên hệ
            </Link>
            .
          </p>
        </ContentSection>
      </div>
    </ContentPageLayout>
  );
}
