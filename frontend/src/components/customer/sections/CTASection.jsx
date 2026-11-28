import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import useAuthStore from "../../../stores/useAuthStore";

const CTASection = () => {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) {
    return null;
  }

  return (
    <section className="py-10 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#1C1410] px-6 py-12 text-[#FAF7F2] shadow-[0_24px_60px_rgba(28,20,16,0.16)] sm:px-10 md:px-14 md:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#C89252]/20 blur-3xl"
          />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C89252]">
                Thành viên CoffeeBot
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#FAF7F2] sm:text-4xl">
                Lưu địa chỉ giao nhận và theo dõi từng đơn rang mới.
              </h2>
              <p className="mt-3 max-w-prose text-base leading-relaxed text-[#EADBC8]/80">
                Tạo tài khoản nhanh để lưu danh sách giao hàng, xem lịch sử đơn
                và sử dụng mã giảm giá dành riêng cho thành viên.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 rounded-full bg-[#FAF7F2] px-7 py-3.5 text-sm font-semibold text-[#1C1410] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F3E5D0] active:scale-[0.98]"
              >
                <span>Đăng ký ngay</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>

              <Link
                to="/products"
                className="inline-flex items-center rounded-full border border-white/20 bg-white/[0.06] px-6 py-3.5 text-sm font-semibold text-[#FAF7F2] transition-colors duration-300 hover:bg-white/[0.12]"
              >
                Xem cửa hàng
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
