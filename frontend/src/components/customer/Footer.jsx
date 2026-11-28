import { Link } from "react-router-dom";
import {
  Coffee,
  Mail,
  Phone,
  MapPin,
  Facebook,
  Instagram,
  Youtube,
} from "lucide-react";

const socialLinks = [
  {
    href: "https://www.facebook.com/profile.php?id=61575249303691",
    label: "Facebook CoffeeBot",
    icon: Facebook,
  },
  {
    href: "https://instagram.com",
    label: "Instagram CoffeeBot",
    icon: Instagram,
  },
  {
    href: "https://youtube.com",
    label: "YouTube CoffeeBot",
    icon: Youtube,
  },
];

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative z-10 mt-20 border-t border-[#C89252]/20 bg-[#1C1410] text-[#FAF7F2]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8B4A24] text-[#FAF7F2] shadow-[0_8px_24px_rgba(139,74,36,0.35)]">
                <Coffee className="h-5 w-5" />
              </div>
              <div>
                <span className="block font-display text-2xl font-bold tracking-tight text-[#FAF7F2]">
                  CoffeeBot
                </span>
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#C89252]">
                  Rang Xay Nguyên Chất
                </span>
              </div>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#EADBC8]/80">
              Tuyển chọn hạt cà phê Tây Nguyên &amp; Cầu Đất, rang mộc kiểm soát
              nhiệt và xay chuẩn gu theo từng phương pháp pha phin, Espresso hay
              Pour-over.
            </p>

            <div className="mt-6 flex items-center gap-3">
              {socialLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#EADBC8] backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C89252]/50 hover:bg-[#8B4A24] hover:text-[#FAF7F2]"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#C89252]">
              Khám phá
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-[#EADBC8]/80">
              <li>
                <Link
                  to="/products"
                  className="inline-block transition-colors hover:text-[#FAF7F2]"
                >
                  Sản phẩm
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="inline-block transition-colors hover:text-[#FAF7F2]"
                >
                  Về chúng tôi
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="inline-block transition-colors hover:text-[#FAF7F2]"
                >
                  Liên hệ
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#C89252]">
              Hỗ trợ
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-[#EADBC8]/80">
              <li>
                <Link
                  to="/terms-of-service"
                  className="inline-block transition-colors hover:text-[#FAF7F2]"
                >
                  Điều khoản sử dụng
                </Link>
              </li>
              <li>
                <Link
                  to="/shipping-policy"
                  className="inline-block transition-colors hover:text-[#FAF7F2]"
                >
                  Chính sách giao hàng
                </Link>
              </li>
              <li>
                <Link
                  to="/return-policy"
                  className="inline-block transition-colors hover:text-[#FAF7F2]"
                >
                  Chính sách đổi trả
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy-policy"
                  className="inline-block transition-colors hover:text-[#FAF7F2]"
                >
                  Chính sách bảo mật
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#C89252]">
              Liên hệ
            </h3>
            <ul className="mt-5 space-y-3.5 text-sm text-[#EADBC8]/80">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C89252]" />
                <span>123 Đường Cà Phê, Quận 1, TP. HCM</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-[#C89252]" />
                <a
                  href="tel:+84935704208"
                  className="tabular-nums transition-colors hover:text-[#FAF7F2]"
                >
                  +84 935 704 208
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-[#C89252]" />
                <a
                  href="mailto:contact@coffeebot.vn"
                  className="transition-colors hover:text-[#FAF7F2]"
                >
                  contact@coffeebot.vn
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#EADBC8]/60 sm:flex-row sm:items-center">
          <p>© {currentYear} CoffeeBot. Bảo lưu mọi quyền.</p>
          <p>Cà phê bột rang xay nguyên chất mỗi ngày.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
