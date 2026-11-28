import { motion } from "framer-motion";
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
    }).format(price);
  };

  return (
    <Link to={`/products/${product.id}`}>
      <motion.div
        whileHover={{ y: -6 }}
        className="glass-card overflow-hidden rounded-[28px] transition-all duration-300 hover:shadow-[0_24px_60px_rgba(77,48,28,0.18)]"
      >
        <div className="relative aspect-square overflow-hidden bg-white/30">
          <img
            src={resolveProductImageSrc(product.imageUrl || product.image_url)}
            alt={product.name}
            onError={handleProductImageError}
            className="h-full w-full object-cover"
          />

          {product.badge && (
            <div className="glass-badge absolute left-3 top-3 text-coffee-800">
              {product.badge}
            </div>
          )}
        </div>

        <div className="p-5">
          <h3 className="mb-1 line-clamp-2 text-lg font-semibold text-slate-900">
            {product.name}
          </h3>

          <p className="mb-4 line-clamp-2 text-sm text-slate-500">
            {product.description}
          </p>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xl font-bold text-coffee-700">
                {formatPrice(product.price)}
              </p>
              {product.originalPrice && (
                <p className="text-sm text-slate-400 line-through">
                  {formatPrice(product.originalPrice)}
                </p>
              )}
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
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
              className={`glass-button flex shrink-0 items-center gap-1.5 rounded-2xl text-white ${
                hasVariants
                  ? "px-3 py-2.5 text-xs font-semibold"
                  : isOutOfStock
                    ? "cursor-not-allowed p-3 opacity-50"
                    : "p-3"
              }`}
            >
              {hasVariants ? (
                <>
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Chọn phân loại</span>
                </>
              ) : (
                <ShoppingCart className="h-5 w-5" />
              )}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </Link>
  );
};

export default ProductCard;
