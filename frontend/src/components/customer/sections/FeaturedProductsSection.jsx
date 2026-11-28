import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ProductCard from "../ProductCard";
import SkeletonLoader from "../../ui/SkeletonLoader";

const brewProfiles = [
  {
    name: "Robusta",
    subtitle: "Pha phin đậm đà",
    description:
      "Thể chất dày, đắng dịu cân bằng và hàm lượng caffeine cao cho ly cà phê sáng tỉnh táo.",
    query: "Robusta",
  },
  {
    name: "Arabica",
    subtitle: "Hương hoa & chua thanh",
    description:
      "Tuyển chọn từ Cầu Đất và Gia Lai, hợp Espresso thanh lịch hoặc Pour-over nhẹ nhàng.",
    query: "Arabica",
  },
  {
    name: "Culi",
    subtitle: "Hậu vị sâu kéo dài",
    description:
      "Những hạt đơn chọn lọc mang vị tròn đầy, đậm hương rang mộc và lưu vị lâu.",
    query: "Culi",
  },
  {
    name: "Cà phê rang xay",
    subtitle: "Đa dạng khối lượng",
    description:
      "Đóng gói 250g, 500g, 1kg với nhiều tùy chọn mức xay sẵn sàng cho mọi dụng cụ pha.",
    query: "rang xay",
  },
];

const FeaturedProductsSection = ({ products, isLoading }) => {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
              Tuyển chọn tiêu biểu
            </span>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
              Sản phẩm nổi bật
            </h2>
            <p className="mt-2.5 max-w-prose text-base text-[#5C4D43]">
              Những dòng cà phê bột rang xay được khách hàng ưa chuộng cho gu
              thưởng thức hằng ngày.
            </p>
          </div>

          <Link
            to="/products"
            className="glass-pill group inline-flex shrink-0 items-center gap-2 self-start px-5 py-2.5 text-sm font-semibold text-[#1C1410] transition-all duration-300 hover:bg-white/90 hover:text-[#8B4A24] sm:self-auto"
          >
            <span>Xem tất cả sản phẩm</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <SkeletonLoader key={i} className="h-96" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Explore by Brew Style */}
        <div className="mt-16 pt-4">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
                Khám phá theo gu pha
              </span>
              <h3 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#1C1410]">
                Chọn dòng hạt hợp khẩu vị của bạn
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {brewProfiles.map((profile) => (
              <Link
                key={profile.name}
                to={`/products?search=${encodeURIComponent(profile.query)}`}
                className="glass-card glass-card-hover group flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C7A6B]">
                    {profile.subtitle}
                  </span>
                  <h4 className="mt-1.5 font-display text-lg font-semibold text-[#1C1410] transition-colors group-hover:text-[#8B4A24]">
                    {profile.name}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C4D43]">
                    {profile.description}
                  </p>
                </div>

                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B4A24]">
                  <span>Tìm sản phẩm</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeaturedProductsSection;
