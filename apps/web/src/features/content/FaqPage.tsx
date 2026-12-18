import { ChevronDown } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { ContentPageLayout } from './ContentPageLayout';

const FAQ_ITEMS = [
  {
    question: 'DriveX là gì?',
    answer:
      'DriveX là nền tảng mua bán xe đã qua sử dụng: người bán đăng tin, người mua tìm kiếm, so sánh, nhắn tin trực tiếp và đặt lịch lái thử. Mỗi tin đăng đều được kiểm duyệt trước khi hiển thị công khai.',
  },
  {
    question: 'Đăng tin bán xe có mất phí không?',
    answer:
      'Đăng tin cơ bản là miễn phí cho cả người bán cá nhân và đại lý. Một số tin có thể được ưu tiên hiển thị theo gói dịch vụ; mọi khoản phí (nếu có) đều được hiển thị rõ trước khi bạn xác nhận.',
  },
  {
    question: 'Làm sao biết một tin đăng đáng tin cậy?',
    answer:
      'Tin đăng trên DriveX đi qua bước kiểm duyệt nội dung và hồ sơ người bán. Bạn nên xem kỹ thông số, ảnh, thông tin người bán và luôn trao đổi qua kênh nhắn tin của DriveX để lưu lại lịch sử hội thoại.',
  },
  {
    question: 'Giá lăn bánh được tính như thế nào?',
    answer:
      'DriveX cộng giá niêm yết với các khoản ước tính theo tỉnh thành bạn chọn: phí trước bạ, phí biển số, phí đăng kiểm và bảo hiểm bắt buộc. Con số hiển thị là ước tính tham khảo, không thay thế báo giá chính thức của cơ quan chức năng.',
  },
  {
    question: 'Đặt cọc giữ xe hoạt động ra sao?',
    answer:
      'Khi người mua đồng ý đặt cọc, DriveX giữ khoản cọc (5% giá xe, tối thiểu 1 triệu và tối đa 20 triệu đồng) trong thời hạn 48 giờ để giữ xe. Giao dịch hoàn tất thì khoản cọc được trừ vào giá; hết hạn hoặc hai bên huỷ theo quy định thì được xử lý theo điều khoản cọc.',
  },
  {
    question: 'Tôi muốn đặt lịch lái thử thì làm thế nào?',
    answer:
      'Mở trang chi tiết xe bạn quan tâm và chọn "Đặt lịch lái thử", sau đó chọn ngày giờ phù hợp. Người bán sẽ xác nhận lịch hẹn và bạn có thể theo dõi trạng thái trong trang "Xe đã lưu" của tài khoản Người mua.',
  },
  {
    question: 'Tôi quên mật khẩu thì sao?',
    answer:
      'Tại trang Đăng nhập, chọn chức năng khôi phục mật khẩu và nhập email đã đăng ký. DriveX sẽ gửi hướng dẫn đặt lại mật khẩu; nếu không thấy email, hãy kiểm tra thư mục Spam hoặc liên hệ hotline để được hỗ trợ.',
  },
  {
    question: 'Làm sao báo cáo một tin đăng có dấu hiệu lừa đảo?',
    answer:
      'Mở tin đăng và chọn nút báo cáo, mô tả ngắn dấu hiệu bạn nghi ngờ. Đội ngũ kiểm duyệt sẽ xem xét và ẩn tin nếu cần. Bạn cũng có thể gửi email tới hotro@drivex.vn kèm đường dẫn tin đăng.',
  },
];

export function FaqPage(): ReactElement {
  return (
    <ContentPageLayout
      eyebrow="Hỗ trợ"
      title="Câu hỏi thường gặp"
      intro="Tổng hợp những câu hỏi phổ biến về mua bán, đặt cọc và tài khoản trên DriveX. Nếu chưa tìm thấy câu trả lời, hãy liên hệ với chúng tôi."
    >
      <div className="space-y-3">
        {FAQ_ITEMS.map((item) => (
          <details
            key={item.question}
            className="group rounded-2xl border border-line bg-surface px-5 py-4 open:border-primary-100"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronDown
                className="size-4 shrink-0 text-ink-muted transition group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-3 text-sm leading-7 text-ink-secondary">{item.answer}</p>
          </details>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-primary-100 bg-primary-50 p-6 text-center sm:p-8">
        <h2 className="text-base font-bold text-ink">Vẫn cần hỗ trợ?</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Đội ngũ DriveX sẵn sàng trả lời qua hotline 1900 6868 hoặc email hotro@drivex.vn.
        </p>
        <Link
          to="/contact"
          className="mt-4 inline-flex rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
        >
          Liên hệ DriveX
        </Link>
      </section>
    </ContentPageLayout>
  );
}
