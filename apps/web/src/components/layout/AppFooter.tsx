import { CarFront, Mail, MapPin, Phone } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

interface FooterLink {
  label: string;
  to: string;
}

interface FooterGroup {
  title: string;
  links: FooterLink[];
}

const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: 'Khám phá',
    links: [
      { label: 'Mua xe', to: '/' },
      { label: 'So sánh xe', to: '/compare' },
      { label: 'Bán xe', to: '/seller' },
    ],
  },
  {
    title: 'Hỗ trợ',
    links: [
      { label: 'Câu hỏi thường gặp', to: '/faq' },
      { label: 'Liên hệ', to: '/contact' },
      { label: 'Đăng nhập', to: '/auth' },
    ],
  },
  {
    title: 'Về DriveX',
    links: [
      { label: 'Giới thiệu', to: '/about' },
      { label: 'Điều khoản sử dụng', to: '/terms' },
      { label: 'Chính sách bảo mật', to: '/privacy' },
    ],
  },
];

export function AppFooter(): ReactElement {
  return (
    <footer className="px-3 pb-3 pt-10 sm:px-6">
      <div className="mx-auto w-full max-w-7xl overflow-hidden rounded-2xl border border-white/10 bg-primary-700 text-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.16),0_8px_24px_rgba(15,23,42,0.24)]">
        <div className="grid gap-10 px-6 py-10 sm:px-10 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Link className="inline-flex items-center gap-2.5" to="/" aria-label="DriveX home">
              <span className="grid size-8 place-items-center rounded-lg bg-white text-primary-700 shadow-sm">
                <CarFront className="size-[18px]" aria-hidden="true" />
              </span>
              <span className="text-[17px] font-bold tracking-tight text-white">DriveX</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-300">
              Nền tảng mua bán xe đã qua sử dụng minh bạch: tin đăng được kiểm duyệt, giá lăn bánh
              rõ ràng và kết nối trực tiếp người mua với người bán đã xác minh.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Phone className="size-3.5 shrink-0 text-primary-200" aria-hidden="true" />
                Hotline: 1900 6868
              </li>
              <li className="flex items-center gap-2">
                <Mail className="size-3.5 shrink-0 text-primary-200" aria-hidden="true" />
                hotro@drivex.vn
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-3.5 shrink-0 text-primary-200" aria-hidden="true" />
                TP. Hồ Chí Minh, Việt Nam
              </li>
            </ul>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary-200">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="rounded text-sm text-slate-300 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 px-6 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <p>© {new Date().getFullYear()} DriveX. Tất cả các quyền được bảo lưu.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link className="transition hover:text-white" to="/terms">
              Điều khoản
            </Link>
            <Link className="transition hover:text-white" to="/privacy">
              Bảo mật
            </Link>
            <Link className="transition hover:text-white" to="/contact">
              Liên hệ
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
