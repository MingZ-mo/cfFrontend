import { Link } from "react-router-dom";
import {
  ArrowRight,
  Coffee,
  Flame,
  MapPin,
  SlidersHorizontal,
} from "lucide-react";

const roasteryHighlights = [
  {
    icon: MapPin,
    label: "Nguồn gốc hạt",
    value: "Đắk Lắk, Lâm Đồng & Cầu Đất",
  },
  {
    icon: Flame,
    label: "Độ rang tươi",
    value: "Rang mộc từng mẻ nhỏ mỗi ngày",
  },
  {
    icon: SlidersHorizontal,
    label: "Tùy chọn mức xay",
    value: "Pha phin, Espresso & Pour-over",
  },
];

const HeroSection = ({ highlightProduct }) => {
  const formatPrice = (price) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(Number(price || 0));

  return (
    <section className="px-4 pb-16 pt-4 sm:px-6 md:pb-24 md:pt-8 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy */}
          <div className="animate-fade-up lg:col-span-7">
            <span className="glass-pill px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
              Cà phê bột rang xay nguyên chất
            </span>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#1C1410] sm:text-5xl lg:text-[3.6rem]">
              Hương vị nguyên bản
              <br />
              từ từng mẻ rang mới.
            </h1>

            <p className="mt-6 max-w-prose text-base leading-relaxed text-[#5C4D43] sm:text-lg">
              Tuyển chọn hạt Robusta Đắk Lắk, Arabica Cầu Đất và Culi chín
              mọng. Chúng tôi rang mộc kiểm soát nhiệt mỗi ngày và xay đúng độ
              mịn cho phin truyền thống, Espresso hay Pour-over.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/products"
                className="glass-button group inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-[#FAF7F2] sm:text-base"
              >
                <span>Khám phá sản phẩm</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
              </Link>

              <a
                href="#craft-story"
                className="glass-pill inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#1C1410] transition-all duration-300 hover:bg-white/90 hover:text-[#8B4A24] sm:text-base"
              >
                Từ nông trại đến tách cà phê
              </a>
            </div>
          </div>

          {/* Glassmorphism v2 Spec & Highlight Stack */}
          <div
            className="animate-fade-up lg:col-span-5"
            style={{ animationDelay: "90ms" }}
          >
            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-[linear-gradient(155deg,#2A1D17_0%,#1C1410_68%,#382419_100%)] p-6 text-[#FAF7F2] shadow-[0_24px_64px_rgba(28,20,16,0.18)] sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#C89252]/20 blur-2xl"
                />

                <div className="relative flex items-center justify-between border-b border-white/10 pb-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C89252]">
                      CoffeeBot Roastery
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#FAF7F2]">
                      Chuẩn gu rang mộc
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-[#C89252]">
                    <Coffee className="h-5 w-5" />
                  </div>
                </div>

                <div className="relative mt-5 space-y-3">
                  {roasteryHighlights.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5"
                      >
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#8B4A24]/45 text-[#DFB885]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#EADBC8]/70">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-sm font-medium text-[#FAF7F2]">
                            {item.value}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Floating Frosted Card */}
              <div className="relative z-10 mx-4 -mt-5 sm:mx-6">
                {highlightProduct ? (
                  <Link
                    to={`/products/${highlightProduct.id}`}
                    className="glass-card glass-card-hover group flex items-center justify-between gap-4 rounded-2xl px-5 py-4"
                  >
                    <div className="min-w-0">
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
                        Gợi ý nổi bật
                      </span>
                      <p className="mt-0.5 truncate font-display text-base font-semibold text-[#1C1410] transition-colors group-hover:text-[#8B4A24]">
                        {highlightProduct.name}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="text-sm font-bold tabular-nums text-[#8B4A24]">
                        {formatPrice(highlightProduct.price)}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8B4A24] text-[#FAF7F2]">
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                ) : (
                  <Link
                    to="/products"
                    className="glass-card glass-card-hover group flex items-center justify-between gap-4 rounded-2xl px-5 py-4"
                  >
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
                        Ưu đãi giao hàng
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-[#1C1410]">
                        Miễn phí vận chuyển đơn từ 500.000đ
                      </p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#8B4A24] text-[#FAF7F2]">
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
