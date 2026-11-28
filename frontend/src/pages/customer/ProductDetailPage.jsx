import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart,
  Star,
  Minus,
  Plus,
  Truck,
  Shield,
  RotateCcw,
} from "lucide-react";
import ProductCard from "../../components/customer/ProductCard";
import SkeletonLoader from "../../components/ui/SkeletonLoader";
import Button from "../../components/ui/Button";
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
        const initialVariant =
          Array.isArray(fetchedProduct.variants) && fetchedProduct.variants.length > 0
            ? fetchedProduct.variants[0]
            : null;
        setSelectedVariant(initialVariant);
        const initialStock = Math.max(
          0,
          Number(initialVariant?.stockQuantity ?? fetchedProduct.stockQuantity ?? 0) || 0,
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
                normalizeProductId(p.id) !== normalizeProductId(id)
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
          Number(product?.price || 0) + Number(selectedVariant.additionalPrice || 0),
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
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <SkeletonLoader className="h-96" />
            <SkeletonLoader className="h-96" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            <h1 className="mb-3 text-2xl font-bold text-gray-900">
              Không tìm thấy sản phẩm
            </h1>
            <p className="mb-6 text-gray-600">
              Sản phẩm này chưa có dữ liệu hoặc đã bị xóa.
            </p>
            <Button onClick={() => navigate("/products")} variant="primary">
              Quay lại danh sách sản phẩm
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const images = product.images?.length
    ? product.images.map(resolveProductImageSrc)
    : [resolveProductImageSrc(product.imageUrl || product.image_url)];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
          <Link to="/" className="hover:text-coffee-600">
            Trang chủ
          </Link>
          <span>/</span>
          <Link to="/products" className="hover:text-coffee-600">
            Sản phẩm
          </Link>
          <span>/</span>
          <span className="text-gray-900">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 bg-white rounded-xl shadow-sm p-8">
          {/* Image Gallery */}
          <div>
            {/* Main Image */}
            <div className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 mb-4">
              <AnimatePresence mode="wait">
                <motion.img
                  key={selectedImage}
                  src={images[selectedImage]}
                  alt={product.name}
                  onError={handleProductImageError}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>

              {/* Badge */}
              {product.badge && (
                <div className="absolute top-4 left-4 px-4 py-2 bg-coffee-600 text-white font-semibold rounded-full">
                  {product.badge}
                </div>
              )}
            </div>

            {/* Thumbnail Images */}
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${selectedImage === index
                      ? "border-coffee-600"
                      : "border-transparent hover:border-gray-300"
                      }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} ${index + 1}`}
                      onError={handleProductImageError}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {product.name}
            </h1>

            {/* Chỉ hiển thị rating khi có dữ liệu đánh giá thực từ backend */}
            {Number(product.rating) > 0 && Number(product.reviews) > 0 && (
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < Math.floor(Number(product.rating))
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-gray-600">
                  ({product.reviews} đánh giá)
                </span>
              </div>
            )}

            {/* Price */}
            <div className="mb-6">
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-bold text-coffee-600">
                  {formatCurrency(effectivePrice)}
                </span>
                {product.originalPrice && (
                  <span className="text-xl text-gray-400 line-through">
                    {formatCurrency(product.originalPrice)}
                  </span>
                )}
              </div>
              {product.originalPrice && (
                <p className="text-green-600 font-medium mt-1">
                  Tiết kiệm{" "}
                  {Math.round(
                    ((product.originalPrice - effectivePrice) /
                      product.originalPrice) *
                    100
                  )}
                  %
                </p>
              )}
            </div>

            {/* Variants */}
            {Array.isArray(product.variants) && product.variants.length > 0 && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Phân loại</h3>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const variantPrice = Number(
                      variant.finalPrice ??
                        Number(product.price || 0) + Number(variant.additionalPrice || 0),
                    );
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariant(variant);
                          const variantStock = Math.max(
                            0,
                            Number(variant?.stockQuantity ?? product?.stockQuantity ?? 0) || 0,
                          );
                          setQuantity((prev) =>
                            variantStock <= 0
                              ? 0
                              : Math.min(variantStock, Math.max(1, prev)),
                          );
                        }}
                        className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                          isSelected
                            ? "border-coffee-600 bg-coffee-50 text-coffee-700"
                            : "border-gray-300 bg-white text-gray-700 hover:border-coffee-400"
                        }`}
                      >
                        {variant.name} ({formatCurrency(variantPrice)})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Description */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-2">Mô tả</h3>
              <p className="text-gray-600 leading-relaxed">
                {product.description || "Sản phẩm cà phê bột chất lượng cao"}
              </p>
            </div>

            {/* Stock Status */}
            <div className="mb-6">
              <p
                className={`font-medium ${!isOutOfStock ? "text-green-600" : "text-red-600"
                  }`}
              >
                {!isOutOfStock
                  ? `Còn ${availableStock} sản phẩm`
                  : "Hết hàng"}
              </p>
            </div>

            {/* Quantity */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-3">Số lượng</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-gray-300 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={isOutOfStock || quantity <= 1}
                    className="p-3 hover:bg-gray-100 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={isOutOfStock ? 0 : quantity}
                    onChange={(e) => handleQuantityChange(e.target.value)}
                    disabled={isOutOfStock}
                    className="w-16 text-center font-semibold bg-transparent outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Số lượng mua"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (isOutOfStock) return;
                      setQuantity(Math.min(availableStock, quantity + 1));
                    }}
                    disabled={isOutOfStock || quantity >= availableStock}
                    className="p-3 hover:bg-gray-100 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
                <span className="text-gray-600 text-sm">
                  {isOutOfStock
                    ? "Hết hàng"
                    : `${availableStock} sản phẩm có sẵn`}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4 mb-8">
              <Button
                onClick={handleAddToCart}
                variant="outline"
                className="flex-1"
                disabled={isOutOfStock}
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                Thêm vào giỏ
              </Button>
              <Button
                onClick={handleBuyNow}
                variant="primary"
                className="flex-1"
                disabled={isOutOfStock}
              >
                Mua ngay
              </Button>
            </div>

            {/* Features */}
            <div className="border-t border-gray-200 pt-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-coffee-50 rounded-lg">
                  <Truck className="w-6 h-6 text-coffee-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">
                    Miễn phí vận chuyển
                  </p>
                  <p className="text-sm text-gray-600">
                    Cho đơn hàng trên 500.000đ
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-coffee-50 rounded-lg">
                  <Shield className="w-6 h-6 text-coffee-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">
                    Đảm bảo chất lượng
                  </p>
                  <p className="text-sm text-gray-600">
                    Sản phẩm chính hãng 100%
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-coffee-50 rounded-lg">
                  <RotateCcw className="w-6 h-6 text-coffee-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Đổi trả dễ dàng</p>
                  <p className="text-sm text-gray-600">
                    Trong vòng 7 ngày nếu có lỗi
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Sản phẩm liên quan
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((relatedProduct) => (
                <ProductCard key={relatedProduct.id} product={relatedProduct} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetailPage;
