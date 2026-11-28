import { ShoppingCart, SlidersHorizontal } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import useCartStore from "../../stores/useCartStore";
import useToastStore from "../../stores/useToastStore";
import {
  handleProductImageError,
  resolveProductImageSrc,
} from "../../utils/productImage";

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart } = useCartStore();
  const toast = useToastStore();

  const hasVariants =
    Array.isArray(product?.variants) && product.variants.length > 0;
  const isOutOfStock =
    product?.stockQuantity !== undefined &&
    product?.stockQuantity !== null &&
    Number(product.stockQuantity) <= 0;
  const categoryLabel = product?.categoryName || product?.category?.name;

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (hasVariants) {
      navigate(`/products/${product.id}`);
      return;
    }

    if (isOutOfStock) {
      toast.error("Sản phẩm hiện đã hết hàng");
      return;
    }

    try {
      await addToCart(product.id, 1);
      toast.success("Đã thêm vào giỏ hàng!");
    } catch (error) {
      toast.error(error?.message || "Không thể thêm vào giỏ hàng");
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(Number(price || 0));
  };

  return (
    <Link
      to={`/products/${product.id}`}
      className="group block h-full rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B4A24]"
    >
      <article className="glass-card glass-card-hover flex h-full flex-col overflow-hidden rounded-3xl">
        {/* Image Frame */}
        <div className="relative aspect-[4/5] overflow-hidden bg-[#F2EAE0]">
          <img
            src={resolveProductImageSrc(product.imageUrl || product.image_url)}
            alt={product.name}
            loading="lazy"
            onError={handleProductImageError}
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
          />

          {!hasVariants && isOutOfStock ? (
            <span className="glass-pill absolute left-3.5 top-3.5 px-3 py-1 text-[11px] font-semibold text-[#A63A2B]">
              Tạm hết hàng
            </span>
          ) : product.badge ? (
            <span className="glass-pill absolute left-3.5 top-3.5 px-3 py-1 text-[11px] font-semibold text-[#8B4A24]">
              {product.badge}
            </span>
          ) : null}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-5">
          {categoryLabel && (
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C7A6B]">
              {categoryLabel}
            </span>
          )}

          <h3 className="line-clamp-2 font-display text-lg font-semibold leading-snug tracking-tight text-[#1C1410] transition-colors duration-300 group-hover:text-[#8B4A24]">
            {product.name}
          </h3>

          {product.description && (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#5C4D43]">
              {product.description}
            </p>
          )}

          <div className="mt-auto flex items-end justify-between gap-3 border-t border-[#1C1410]/[0.06] pt-4">
            <div className="min-w-0">
              <p className="text-lg font-bold tracking-tight tabular-nums text-[#8B4A24]">
                {formatPrice(product.price)}
              </p>
              {product.originalPrice && (
                <p className="mt-0.5 text-xs tabular-nums text-[#8C7A6B] line-through">
                  {formatPrice(product.originalPrice)}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              title={
                hasVariants
                  ? "Chọn phân loại sản phẩm"
                  : isOutOfStock
                    ? "Hết hàng"
                    : "Thêm vào giỏ hàng"
              }
              aria-label={
                hasVariants
                  ? "Chọn phân loại sản phẩm"
                  : isOutOfStock
                    ? "Hết hàng"
                    : "Thêm vào giỏ hàng"
              }
              className={`flex shrink-0 items-center justify-center gap-1.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                hasVariants
                  ? "border border-[#8B4A24]/20 bg-[#8B4A24]/[0.08] px-3.5 py-2 text-xs font-semibold text-[#8B4A24] hover:bg-[#8B4A24] hover:text-[#FAF7F2] active:scale-[0.98]"
                  : isOutOfStock
                    ? "h-10 w-10 cursor-not-allowed bg-[#1C1410]/[0.08] text-[#8C7A6B]"
                    : "h-10 w-10 bg-[#8B4A24] text-[#FAF7F2] shadow-[0_6px_18px_rgba(139,74,36,0.26)] hover:bg-[#6E3818] hover:shadow-[0_8px_22px_rgba(110,56,24,0.34)] active:scale-[0.96]"
              }`}
            >
              {hasVariants ? (
                <>
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Chọn phân loại</span>
                </>
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default ProductCard;
