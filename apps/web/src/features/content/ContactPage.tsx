import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { ReactElement } from 'react';
import { ContentPageLayout } from './ContentPageLayout';

const CONTACT_CHANNELS = [
  {
    icon: Phone,
    title: 'Hotline',
    value: '1900 6868',
    description: 'Hỗ trợ tài khoản, tin đăng và giao dịch, từ thứ 2 đến thứ 7.',
    href: 'tel:19006868',
  },
  {
    icon: Mail,
    title: 'Email',
    value: 'hotro@drivex.vn',
    description: 'Khiếu nại, báo cáo tin đăng sai sự thật hoặc hợp tác kinh doanh.',
    href: 'mailto:hotro@drivex.vn',
  },
  {
    icon: MapPin,
    title: 'Văn phòng',
    value: 'Quận 1, TP. Hồ Chí Minh',
    description: 'Tiếp khách theo hẹn trước, vui lòng gọi hotline để sắp xếp.',
  },
  {
    icon: Clock,
    title: 'Giờ làm việc',
    value: 'Thứ 2 – Thứ 7, 08:00 – 18:00',
    description: 'Ngoài giờ, email của bạn sẽ được phản hồi vào ngày làm việc kế tiếp.',
  },
];

export function ContactPage(): ReactElement {
  return (
    <ContentPageLayout
      eyebrow="Liên hệ"
      title="Chúng tôi có thể giúp gì cho bạn?"
      intro="Dù bạn cần hỗ trợ tài khoản, báo cáo một tin đăng hay tư vấn giao dịch, đội ngũ DriveX luôn sẵn sàng lắng nghe."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {CONTACT_CHANNELS.map((channel) => (
          <article key={channel.title} className="rounded-2xl border border-line bg-surface p-5">
            <span className="grid size-10 place-items-center rounded-xl bg-primary-50 text-primary-600 dark:text-primary-300">
              <channel.icon className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-muted">
              {channel.title}
            </h2>
            {channel.href ? (
              <a
                href={channel.href}
                className="mt-1 block text-base font-bold text-ink transition hover:text-primary-600 dark:hover:text-primary-300"
              >
                {channel.value}
              </a>
            ) : (
              <p className="mt-1 text-base font-bold text-ink">{channel.value}</p>
            )}
            <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{channel.description}</p>
          </article>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-bold text-ink">Trước khi gửi yêu cầu</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-ink-secondary">
          <li>
            Kèm theo <strong className="text-ink">mã tin đăng</strong> hoặc email đăng ký để hỗ trợ
            được nhanh hơn.
          </li>
          <li>
            Không chia sẻ mật khẩu hay mã OTP trong bất kỳ email, tin nhắn nào. DriveX không bao giờ
            yêu cầu những thông tin này.
          </li>
          <li>
            Với giao dịch đang có cọc giữ xe, hãy mở trang chi tiết đặt cọc và gửi kèm mã giao dịch.
          </li>
        </ul>
        <a
          href="mailto:hotro@drivex.vn"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
        >
          <Mail className="size-4" aria-hidden="true" />
          Gửi email cho DriveX
        </a>
      </section>
    </ContentPageLayout>
  );
}
