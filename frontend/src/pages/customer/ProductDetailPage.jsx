import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ShoppingCart,
  Star,
  Minus,
  Plus,
  Truck,
  Shield,
  RotateCcw,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import ProductCard from "../../components/customer/ProductCard";
import SkeletonLoader from "../../components/ui/SkeletonLoader";
import { productAPI } from "../../services";
import useCartStore from "../../stores/useCartStore";
import useToastStore from "../../stores/useToastStore";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { formatCurrency } from "../../utils/formatDate";
import {
  handleProductImageError,
  resolveProductImageSrc,
} from "../../utils/productImage";

const normalizeProductId = (value) => String(value ?? "");

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toastSuccess = useToastStore((state) => state.success);
  const toastError = useToastStore((state) => state.error);
  const { addToCart } = useCartStore();

  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState([]);

  useDocumentTitle(
    product?.name || "Chi tiết sản phẩm",
    product?.description || undefined,
  );

  useEffect(() => {
    const fetchProductDetail = async () => {
      setIsLoading(true);
      try {
        const response = await productAPI.getProductById(id);
        const fetchedProduct = response.data;
        if (!fetchedProduct || Number(fetchedProduct.isActive) === 0) {
          setProduct(null);
          setSelectedVariant(null);
          setRelatedProducts([]);
          return;
        }

        setProduct(fetchedProduct);
        setSelectedImage(0);
        const initialVariant =
          Array.isArray(fetchedProduct.variants) &&
          fetchedProduct.variants.length > 0
            ? fetchedProduct.variants[0]
            : null;
        setSelectedVariant(initialVariant);
        const initialStock = Math.max(
          0,
          Number(
            initialVariant?.stockQuantity ?? fetchedProduct.stockQuantity ?? 0,
          ) || 0,
        );
        setQuantity(initialStock > 0 ? 1 : 0);

        // Fetch related products (same category)
        if (fetchedProduct?.categoryId) {
          const allProducts = await productAPI.getAllProducts(1, 20, true);
          const related = (allProducts.data || [])
            .filter(
              (p) =>
                Number(p.isActive) !== 0 &&
                p.categoryId === fetchedProduct.categoryId &&
                normalizeProductId(p.id) !== normalizeProductId(id),
            )
            .slice(0, 4);
          setRelatedProducts(related);
        }
      } catch (error) {
        console.error("Lỗi khi tải chi tiết sản phẩm:", error);
        setProduct(null);
        setSelectedVariant(null);
        setRelatedProducts([]);
        toastError("Không thể tải thông tin sản phẩm");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProductDetail();
  }, [id, toastError]);

  const availableStock = Math.max(
    0,
    Number(selectedVariant?.stockQuantity ?? product?.stockQuantity ?? 0) || 0,
  );
  const isOutOfStock = availableStock <= 0;

  const effectivePrice = selectedVariant
    ? Number(
        selectedVariant.finalPrice ??
          Number(product?.price || 0) +
            Number(selectedVariant.additionalPrice || 0),
      )
    : Number(product?.price || 0);

  const handleQuantityChange = (rawValue) => {
    if (isOutOfStock) {
      setQuantity(0);
      return;
    }
    const digits = String(rawValue).replace(/\D/g, "");
    if (!digits) {
      setQuantity(1);
      return;
    }
    const parsed = parseInt(digits, 10);
    setQuantity(Math.min(availableStock, Math.max(1, parsed)));
  };

  const handleAddToCart = async () => {
    if (isOutOfStock) {
      toastError("Sản phẩm hiện đã hết hàng");
      return;
    }
    if (quantity < 1 || quantity > availableStock) {
      toastError("Số lượng vượt quá tồn kho hiện có");
      return;
    }

    try {
      await addToCart(product.id, quantity, selectedVariant?.id || null);
      toastSuccess(`Đã thêm ${quantity} sản phẩm vào giỏ hàng`);
    } catch (error) {
      toastError(error?.message || "Không thể thêm vào giỏ hàng");
    }
  };

  const handleBuyNow = async () => {
    if (isOutOfStock) {
      toastError("Sản phẩm hiện đã hết hàng");
      return;
    }
    if (quantity < 1 || quantity > availableStock) {
      toastError("Số lượng vượt quá tồn kho hiện có");
      return;
    }

    try {
      await addToCart(product.id, quantity, selectedVariant?.id || null);
      navigate("/cart");
    } catch (error) {
      toastError(error?.message || "Không thể thực hiện");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <SkeletonLoader className="h-[460px]" />
            <SkeletonLoader className="h-[460px]" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl">
          <div className="glass-card rounded-3xl p-10 text-center">
            <h1 className="font-display text-2xl font-bold text-[#1C1410]">
              Không tìm thấy sản phẩm
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5C4D43]">
              Sản phẩm này chưa có dữ liệu hoặc đã ngừng kinh doanh.
            </p>
            <button
              type="button"
              onClick={() => navigate("/products")}
              className="glass-button mt-6 px-7 py-3 text-sm font-semibold text-[#FAF7F2]"
            >
              Quay lại danh sách sản phẩm
            </button>
          </div>
        </div>
      </div>
    );
  }

  const images = product.images?.length
    ? product.images.map(resolveProductImageSrc)
    : [resolveProductImageSrc(product.imageUrl || product.image_url)];
  const categoryLabel = product.categoryName || product.category?.name;
  const basePrice = Number(product.price || 0);

  return (
    <div className="min-h-screen pb-16 pt-2 md:pb-24 md:pt-4">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Điều hướng phân cấp"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-[#8C7A6B] sm:text-sm"
        >
          <Link to="/" className="transition-colors hover:text-[#8B4A24]">
            Trang chủ
          </Link>
          <span>/</span>
          <Link
            to="/products"
            className="transition-colors hover:text-[#8B4A24]"
          >
            Sản phẩm
          </Link>
          <span>/</span>
          <span className="truncate text-[#1C1410]">{product.name}</span>
        </nav>

        {/* Main 2-Column Glass Showcase */}
        <div className="glass-card rounded-3xl p-5 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Image Gallery */}
            <div className="lg:col-span-6">
              <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/80 bg-[#F2EAE0] shadow-[0_12px_36px_rgba(28,20,16,0.06)]">
                <img
                  key={selectedImage}
                  src={images[selectedImage]}
                  alt={product.name}
                  onError={handleProductImageError}
                  className="h-full w-full animate-fade-in object-cover"
                />

                {isOutOfStock ? (
                  <span className="glass-pill absolute left-4 top-4 px-3.5 py-1.5 text-xs font-semibold text-[#A63A2B]">
                    Tạm hết hàng
                  </span>
                ) : product.badge ? (
                  <span className="glass-pill absolute left-4 top-4 px-3.5 py-1.5 text-xs font-semibold text-[#8B4A24]">
                    {product.badge}
                  </span>
                ) : null}
              </div>

              {images.length > 1 && (
                <div className="mt-4 grid grid-cols-4 gap-3">
                  {images.map((img, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      aria-label={`Xem ảnh ${index + 1}`}
                      className={`aspect-square overflow-hidden rounded-2xl border-2 bg-[#F2EAE0] transition-all duration-300 ${
                        selectedImage === index
                          ? "border-[#8B4A24] shadow-[0_6px_16px_rgba(139,74,36,0.2)]"
                          : "border-white/70 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} ${index + 1}`}
                        onError={handleProductImageError}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Purchase & Variant Panel */}
            <div className="flex flex-col lg:col-span-6">
              {categoryLabel && (
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
                  {categoryLabel}
                </span>
              )}

              <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-[#1C1410] sm:text-4xl">
                {product.name}
              </h1>

              {/* Chỉ hiển thị rating khi có dữ liệu đánh giá thực từ backend */}
              {Number(product.rating) > 0 && Number(product.reviews) > 0 && (
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < Math.floor(Number(product.rating))
                            ? "fill-[#C89252] text-[#C89252]"
                            : "text-[#EADBC8]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-medium tabular-nums text-[#5C4D43]">
                    ({product.reviews} đánh giá)
                  </span>
                </div>
              )}

              {/* Price & Stock Status */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#1C1410]/[0.08] pb-5">
                <div>
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-3xl font-bold tracking-tight tabular-nums text-[#8B4A24] sm:text-4xl">
                      {formatCurrency(effectivePrice)}
                    </span>
                    {product.originalPrice && (
                      <span className="text-base tabular-nums text-[#8C7A6B] line-through">
                        {formatCurrency(product.originalPrice)}
                      </span>
                    )}
                  </div>
                  {product.originalPrice &&
                    Number(product.originalPrice) > effectivePrice && (
                      <p className="mt-1 text-xs font-semibold text-[#2F6B48]">
                        Tiết kiệm{" "}
                        {Math.round(
                          ((product.originalPrice - effectivePrice) /
                            product.originalPrice) *
                            100,
                        )}
                        %
                      </p>
                    )}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold tabular-nums ${
                    !isOutOfStock
                      ? "bg-[#2F6B48]/10 text-[#2F6B48]"
                      : "bg-[#A63A2B]/10 text-[#A63A2B]"
                  }`}
                >
                  {!isOutOfStock ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Còn {availableStock} sản phẩm</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Hết hàng</span>
                    </>
                  )}
                </span>
              </div>

              {/* Variants (Tactile Glass Pills) */}
              {Array.isArray(product.variants) &&
                product.variants.length > 0 && (
                  <div className="mt-6">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#5C4D43]">
                        Chọn phân loại &amp; mức xay
                      </h2>
                      {selectedVariant && (
                        <span className="text-xs font-medium text-[#8B4A24]">
                          {selectedVariant.name}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      {product.variants.map((variant) => {
                        const isSelected = selectedVariant?.id === variant.id;
                        const variantPrice = Number(
                          variant.finalPrice ??
                            basePrice + Number(variant.additionalPrice || 0),
                        );
                        const priceDelta = variantPrice - basePrice;

                        return (
                          <button
                            key={variant.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setSelectedVariant(variant);
                              const variantStock = Math.max(
                                0,
                                Number(
                                  variant?.stockQuantity ??
                                    product?.stockQuantity ??
                                    0,
                                ) || 0,
                              );
                              setQuantity((prev) =>
                                variantStock <= 0
                                  ? 0
                                  : Math.min(variantStock, Math.max(1, prev)),
                              );
                            }}
                            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isSelected
                                ? "border-[#8B4A24] bg-[#8B4A24] text-[#FAF7F2] shadow-[0_8px_20px_rgba(139,74,36,0.24)]"
                                : "border-[#1C1410]/[0.1] bg-white/80 text-[#1C1410] hover:border-[#8B4A24]/40 hover:bg-white"
                            }`}
                          >
                            <span>{variant.name}</span>
                            <span
                              className={`text-xs tabular-nums ${
                                isSelected
                                  ? "text-[#F3E5D0]"
                                  : "text-[#8C7A6B]"
                              }`}
                            >
                              {priceDelta > 0
                                ? `+${formatCurrency(priceDelta)}`
                                : formatCurrency(variantPrice)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Description */}
              <div className="mt-6">
                <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#5C4D43]">
                  Mô tả hương vị
                </h2>
                <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#5C4D43] sm:text-base">
                  {product.description || "Sản phẩm cà phê bột chất lượng cao"}
                </p>
              </div>

              {/* Quantity */}
              <div className="mt-6">
                <h2 className="mb-3 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#5C4D43]">
                  Số lượng
                </h2>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="inline-flex items-center rounded-full border border-[#1C1410]/[0.12] bg-white/85 p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={isOutOfStock || quantity <= 1}
                      aria-label="Giảm số lượng"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#1C1410] transition-colors hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={isOutOfStock ? 0 : quantity}
                      onChange={(e) => handleQuantityChange(e.target.value)}
                      disabled={isOutOfStock}
                      className="w-14 bg-transparent text-center text-sm font-semibold tabular-nums text-[#1C1410] outline-none disabled:cursor-not-allowed disabled:opacity-45"
                      aria-label="Số lượng mua"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (isOutOfStock) return;
                        setQuantity(Math.min(availableStock, quantity + 1));
                      }}
                      disabled={isOutOfStock || quantity >= availableStock}
                      aria-label="Tăng số lượng"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#1C1410] transition-colors hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <span className="text-xs font-medium tabular-nums text-[#8C7A6B]">
                    {isOutOfStock
                      ? "Hiện tạm hết hàng"
                      : `${availableStock} sản phẩm có sẵn`}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#8B4A24]/30 bg-white/85 px-6 py-3.5 text-sm font-semibold text-[#8B4A24] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#8B4A24] hover:bg-[#8B4A24]/[0.08] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>Thêm vào giỏ</span>
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  className="glass-button inline-flex flex-1 items-center justify-center px-6 py-3.5 text-sm font-semibold text-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Mua ngay
                </button>
              </div>

              {/* Guarantees */}
              <div className="glass-surface mt-8 grid grid-cols-1 gap-4 rounded-2xl p-4 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#8B4A24]" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C1410]">
                      Miễn phí vận chuyển
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5C4D43]">
                      Đơn từ 500.000đ
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#8B4A24]" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C1410]">
                      100% nguyên chất
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5C4D43]">
                      Rang mộc chọn lọc
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-[#8B4A24]" />
                  <div>
                    <p className="text-xs font-semibold text-[#1C1410]">
                      Đổi trả 7 ngày
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5C4D43]">
                      Nếu có lỗi sản xuất
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16">
            <div className="mb-8">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
                Gợi ý cùng gu
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1C1410] sm:text-3xl">
                Sản phẩm liên quan
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((relatedProduct) => (
                <ProductCard key={relatedProduct.id} product={relatedProduct} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProductDetailPage;
