import { Tag, Percent } from "lucide-react";
import ProductCard from "../ProductCard";

const PromotionsSection = ({ coupons, products }) => {
  if (!coupons || coupons.length === 0) {
    return null;
  }

  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
            <Tag className="h-3.5 w-3.5" />
            Ưu đãi hiện hành
          </span>
          <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
            Mã giảm giá dành cho bạn
          </h2>
          <p className="mt-2.5 max-w-prose text-base text-[#5C4D43]">
            Áp dụng trực tiếp ở bước thanh toán để nhận ưu đãi cho đơn hàng cà
            phê rang xay.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {coupons.map((coupon) => {
            const remaining =
              (coupon.usageLimit ||
                coupon.usage_limit ||
                coupon.limit ||
                99) -
              (coupon.usedCount || coupon.used_count || coupon.used || 0);

            return (
              <article
                key={coupon.id}
                className="glass-card flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="glass-pill border-[#C89252]/40 bg-[#C89252]/15 px-3.5 py-1.5 font-sans text-sm font-bold tracking-wider text-[#8B4A24]">
                      {coupon.code}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8B4A24]/[0.08] text-[#8B4A24]">
                      <Percent className="h-4 w-4" />
                    </div>
                  </div>

                  <h3 className="mt-5 font-display text-2xl font-bold tabular-nums text-[#1C1410]">
                    Giảm {coupon.discountPercent}%
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C4D43]">
                    {coupon.description || "Áp dụng cho đơn hàng cà phê"}
                  </p>
                </div>

                <div className="mt-5 border-t border-dashed border-[#C89252]/35 pt-3.5 text-xs font-medium tabular-nums text-[#8C7A6B]">
                  Còn lại {Math.max(0, remaining)} lượt sử dụng
                </div>
              </article>
            );
          })}
        </div>

        {products && products.length > 0 && (
          <div className="mt-14">
            <h3 className="mb-6 font-display text-2xl font-bold tracking-tight text-[#1C1410]">
              Sản phẩm gợi ý kèm ưu đãi
            </h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default PromotionsSection;
