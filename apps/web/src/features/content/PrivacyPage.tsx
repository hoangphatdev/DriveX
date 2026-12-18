import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { ContentPageLayout, ContentSection } from './ContentPageLayout';

export function PrivacyPage(): ReactElement {
  return (
    <ContentPageLayout
      eyebrow="Pháp lý"
      title="Chính sách bảo mật"
      intro="DriveX tôn trọng dữ liệu cá nhân của bạn. Chính sách này giải thích chúng tôi thu thập, sử dụng và bảo vệ thông tin như thế nào khi bạn dùng nền tảng."
      updatedAt="19/12/2026"
    >
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <ContentSection title="1. Dữ liệu chúng tôi thu thập">
          <ul className="list-disc space-y-2 pl-5">
            <li>Thông tin tài khoản: họ tên, email, số điện thoại, vai trò và ảnh hồ sơ.</li>
            <li>Thông tin tin đăng: thông số xe, ảnh, giá và nội dung bạn nhập.</li>
            <li>Dữ liệu giao dịch: yêu cầu đặt cọc, lịch lái thử, lịch sử trò chuyện trên nền tảng.</li>
            <li>Dữ liệu kỹ thuật: loại thiết bị, trình duyệt, nhật ký truy cập và thiết lập giao diện sáng/tối.</li>
          </ul>
        </ContentSection>

        <ContentSection title="2. Mục đích sử dụng">
          <ul className="list-disc space-y-2 pl-5">
            <li>Vận hành tài khoản, tin đăng và các tính năng mua bán, đặt cọc.</li>
            <li>Kiểm duyệt nội dung, ngăn chặn gian lận và bảo vệ người dùng.</li>
            <li>Gửi thông báo giao dịch và hỗ trợ khách hàng khi bạn yêu cầu.</li>
            <li>Cải thiện trải nghiệm sản phẩm dựa trên dữ liệu tổng hợp, đã ẩn danh.</li>
          </ul>
        </ContentSection>

        <ContentSection title="3. Chia sẻ dữ liệu">
          <p>
            DriveX không bán dữ liệu cá nhân. Thông tin chỉ được chia sẻ với đối tác vận hành cần
            thiết để cung cấp dịch vụ (thanh toán, hạ tầng, chống gian lận), hoặc khi có yêu cầu của cơ
            quan nhà nước có thẩm quyền theo pháp luật Việt Nam.
          </p>
        </ContentSection>

        <ContentSection title="4. Lưu trữ và bảo mật">
          <p>
            Dữ liệu được lưu trong thời gian cần thiết cho mục đích đã nêu hoặc theo quy định pháp luật.
            Chúng tôi áp dụng phân quyền truy cập, mã hoá đường truyền và nhật ký kiểm tra để bảo vệ
            thông tin người dùng.
          </p>
        </ContentSection>

        <ContentSection title="5. Quyền của bạn">
          <ul className="list-disc space-y-2 pl-5">
            <li>Xem, cập nhật hoặc chỉnh sửa thông tin tài khoản bất kỳ lúc nào.</li>
            <li>Yêu cầu xoá tài khoản và dữ liệu liên quan, trừ dữ liệu phải giữ theo quy định pháp luật.</li>
            <li>Từ chối nhận thông báo marketing mà không ảnh hưởng tới thông báo giao dịch.</li>
          </ul>
        </ContentSection>

        <ContentSection title="6. Cookie và thiết lập giao diện">
          <p>
            DriveX dùng localStorage/cookie để ghi nhớ phiên đăng nhập và lựa chọn giao diện sáng/tối
            của bạn. Bạn có thể xoá dữ liệu này trong cài đặt trình duyệt bất kỳ lúc nào.
          </p>
        </ContentSection>

        <ContentSection title="7. Liên hệ">
          <p>
            Nếu có câu hỏi hoặc yêu cầu liên quan đến dữ liệu cá nhân, vui lòng gửi email tới
            hotro@drivex.vn hoặc{' '}
            <Link className="font-semibold text-primary-600 hover:underline dark:text-primary-300" to="/contact">
              liên hệ với chúng tôi
            </Link>
            .
          </p>
        </ContentSection>
      </div>
    </ContentPageLayout>
  );
}
