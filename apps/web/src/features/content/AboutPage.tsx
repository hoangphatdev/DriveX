import { BadgeCheck, Handshake, SearchCheck } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { ContentPageLayout } from './ContentPageLayout';

const STATS = [
  { value: '10.000+', label: 'Tin đăng xe' },
  { value: '63', label: 'Tỉnh thành' },
  { value: '100%', label: 'Tin đăng được kiểm duyệt' },
];

const VALUES = [
  {
    icon: SearchCheck,
    title: 'Thông tin rõ ràng',
    description:
      'Mỗi tin đăng hiển thị đầy đủ thông số, số ảnh, lịch sử và giá lăn bánh ước tính theo tỉnh thành.',
  },
  {
    icon: BadgeCheck,
    title: 'Kiểm duyệt trước khi đăng',
    description:
      'Đội ngũ vận hành rà soát từng tin đăng và hồ sơ người bán để hạn chế tin ảo, giá gây nhiễu.',
  },
  {
    icon: Handshake,
    title: 'Kết nối trực tiếp',
    description:
      'Người mua trao đổi thẳng với người bán qua nhắn tin, đặt lịch lái thử và theo dõi cọc giữ xe.',
  },
];

export function AboutPage(): ReactElement {
  return (
    <ContentPageLayout
      eyebrow="Giới thiệu"
      title="DriveX — xe đã qua sử dụng, minh bạch từng chi tiết"
      intro="DriveX là nền tảng mua bán xe đã qua sử dụng dành cho thị trường Việt Nam, hướng tới việc minh bạch thông tin, giá cả và quy trình giao dịch giữa người mua và người bán."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {STATS.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-line bg-surface p-5 text-center">
            <p className="tabular text-2xl font-extrabold text-primary-600 dark:text-primary-300">
              {stat.value}
            </p>
            <p className="mt-1 text-xs font-semibold text-ink-secondary">{stat.label}</p>
          </div>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-bold text-ink">Vì sao DriveX ra đời?</h2>
        <p className="mt-3 text-sm leading-7 text-ink-secondary">
          Thị trường xe cũ Việt Nam giàu lựa chọn nhưng thiếu chuẩn chung về thông tin: cùng một chiếc
          xe có thể được rao với nhiều mức giá, tình trạng khác nhau và rất khó để người mua so sánh
          công bằng. DriveX ra đời để đưa các tin đăng về cùng một chuẩn mô tả, áp dụng kiểm duyệt
          trước khi công khai và giúp người mua ước tính chi phí thực tế trước khi quyết định.
        </p>
        <p className="mt-3 text-sm leading-7 text-ink-secondary">
          Chúng tôi tin rằng một giao dịch xe cũ tốt đẹp bắt đầu từ hai phía hiểu nhau: người bán
          đăng tin trung thực, người mua có đủ dữ liệu để chọn. DriveX đóng vai trò trung gian công
          nghệ để hai điều đó gặp nhau.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-ink">Điều chúng tôi theo đuổi</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {VALUES.map((value) => (
            <article key={value.title} className="rounded-2xl border border-line bg-surface p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-primary-50 text-primary-600 dark:text-primary-300">
                <value.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-sm font-bold text-ink">{value.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{value.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-primary-100 bg-primary-50 p-6 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-8">
        <div>
          <h2 className="text-base font-bold text-ink">Sẵn sàng tìm chiếc xe phù hợp?</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Khám phá hàng nghìn tin đăng đã kiểm duyệt hoặc đăng bán xe của bạn ngay hôm nay.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 sm:mt-0 sm:shrink-0">
          <Link
            to="/"
            className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
          >
            Xem xe đang bán
          </Link>
          <Link
            to="/seller"
            className="rounded-xl border border-primary-600 px-4 py-2.5 text-sm font-semibold text-primary-600 transition hover:bg-primary-100 dark:text-primary-300"
          >
            Đăng tin bán xe
          </Link>
        </div>
      </section>
    </ContentPageLayout>
  );
}
