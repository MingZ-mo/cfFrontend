import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  CheckSquare,
  Square,
} from "lucide-react";
import useCartStore from "../../stores/useCartStore";
import useToastStore from "../../stores/useToastStore";
import SkeletonLoader from "../../components/ui/SkeletonLoader";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { formatCurrency } from "../../utils/formatDate";
import {
  handleProductImageError,
  resolveProductImageSrc,
} from "../../utils/productImage";

const CartPage = () => {
  useDocumentTitle("Giỏ hàng");
  const navigate = useNavigate();
  const toast = useToastStore();
  const { items, isLoading, fetchCart, updateQuantity, removeFromCart } =
    useCartStore();
  const [draftQuantities, setDraftQuantities] = useState({});
  const [quantityErrors, setQuantityErrors] = useState({});
  // Checkbox selection state - mặc định chọn tất cả
  const [selectedIds, setSelectedIds] = useState(new Set());

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Khi items thay đổi, đồng bộ draft quantities & giữ những id còn tồn tại
  useEffect(() => {
    setDraftQuantities(
      Object.fromEntries(
        (items || []).map((item) => [item.id, String(item.quantity ?? 1)]),
      ),
    );
    setQuantityErrors({});
    // Thêm các item mới vào selected mặc định
    setSelectedIds((prev) => {
      const existingIds = new Set((items || []).map((i) => i.id));
      const next = new Set([...prev].filter((id) => existingIds.has(id)));
      // Thêm id mới chưa có trong prev
      (items || []).forEach((item) => {
        if (!prev.has(item.id)) next.add(item.id);
      });
      return next;
    });
  }, [items]);

  const allSelected = items?.length > 0 && selectedIds.size === items.length;
  const someSelected = selectedIds.size > 0 && !allSelected;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set((items || []).map((i) => i.id)));
    }
  };

  const toggleSelectItem = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Tóm tắt chỉ tính các sản phẩm được chọn
  const selectedItems = useMemo(
    () => (items || []).filter((item) => selectedIds.has(item.id)),
    [items, selectedIds],
  );
  const selectedTotalItems = selectedItems.reduce(
    (sum, i) => sum + (i.quantity || 0),
    0,
  );
  const selectedTotalPrice = selectedItems.reduce(
    (sum, i) => sum + (i.unitPrice || 0) * (i.quantity || 0),
    0,
  );

  const getMaxStock = (item) => {
    const stock = Number(item?.stockQuantity);
    return Number.isFinite(stock) && stock > 0 ? stock : null;
  };

  const validateQuantity = (value, item) => {
    if (!value) return "Vui lòng nhập số lượng";
    const quantity = Number(value);
    if (!Number.isInteger(quantity) || quantity <= 0)
      return "Chỉ được nhập số nguyên dương";
    const maxStock = getMaxStock(item);
    if (maxStock !== null && quantity > maxStock)
      return `Chỉ còn ${maxStock} sản phẩm trong kho`;
    return "";
  };

  const handleUpdateQuantity = async (item, newQuantity) => {
    if (newQuantity < 1) return;
    const maxStock = getMaxStock(item);
    if (maxStock !== null && newQuantity > maxStock) {
      const message = `Chỉ còn ${maxStock} sản phẩm trong kho`;
      setQuantityErrors((prev) => ({ ...prev, [item.id]: message }));
      toast.error(message);
      return;
    }
    try {
      await updateQuantity(item.id, newQuantity);
      setQuantityErrors((prev) => ({ ...prev, [item.id]: "" }));
    } catch {
      toast.error("Không thể cập nhật số lượng");
    }
  };

  const handleQuantityInputChange = (item, value) => {
    const sanitizedValue = value.replace(/\D/g, "");
    setDraftQuantities((prev) => ({ ...prev, [item.id]: sanitizedValue }));
    setQuantityErrors((prev) => ({
      ...prev,
      [item.id]: validateQuantity(sanitizedValue, item),
    }));
  };

  const commitQuantityInput = async (item) => {
    const draftValue = draftQuantities[item.id] ?? String(item.quantity ?? 1);
    const errorMessage = validateQuantity(draftValue, item);
    if (errorMessage) {
      setQuantityErrors((prev) => ({ ...prev, [item.id]: errorMessage }));
      setDraftQuantities((prev) => ({
        ...prev,
        [item.id]: String(item.quantity ?? 1),
      }));
      toast.error(errorMessage);
      return;
    }
    const nextQuantity = Number(draftValue);
    if (nextQuantity === Number(item.quantity)) return;
    await handleUpdateQuantity(item, nextQuantity);
  };

  const handleRemove = async (cartItemId) => {
    try {
      await removeFromCart(cartItemId);
      toast.success("Đã xóa sản phẩm khỏi giỏ hàng");
    } catch {
      toast.error("Không thể xóa sản phẩm");
    }
  };

  const handleCheckout = () => {
    if (selectedIds.size === 0) {
      toast.error("Vui lòng chọn ít nhất một sản phẩm để thanh toán");
      return;
    }

    const unavailableItem = selectedItems.find(
      (item) =>
        Number(item.isActive) === 0 ||
        Number(item.stockQuantity ?? 0) < Number(item.quantity || 1),
    );
    if (unavailableItem) {
      toast.error(
        `Sản phẩm "${unavailableItem.name || unavailableItem.productName}" không còn đủ hàng hoặc đã ngừng kinh doanh. Vui lòng bỏ chọn hoặc xóa khỏi giỏ.`,
      );
      return;
    }

    // Lưu danh sách selectedIds vào sessionStorage để CheckoutPage biết
    sessionStorage.setItem(
      "checkout_selected_ids",
      JSON.stringify([...selectedIds]),
    );
    navigate("/checkout");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SkeletonLoader className="h-96" />
        </div>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl">
          <div className="glass-card rounded-3xl p-10 text-center sm:p-12">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#8B4A24]/[0.08] text-[#8B4A24]">
              <ShoppingCart className="h-9 w-9" />
            </div>
            <h1 className="mt-6 font-display text-2xl font-bold text-[#1C1410] sm:text-3xl">
              Giỏ hàng của bạn đang trống
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#5C4D43]">
              Hãy chọn một vài gói cà phê rang mộc phù hợp gu pha để bắt đầu đơn
              hàng.
            </p>
            <Link
              to="/products"
              className="glass-button mt-7 inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-[#FAF7F2]"
            >
              <span>Khám phá sản phẩm</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16 pt-2 md:pb-24 md:pt-4">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-2 border-b border-[#1C1410]/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
              Đơn hàng đang chọn
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
              Giỏ hàng của bạn
            </h1>
          </div>
          <p className="text-sm font-medium tabular-nums text-[#5C4D43]">
            {items.length} sản phẩm trong giỏ
          </p>
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Cart Items */}
          <div className="space-y-4 lg:col-span-8">
            {/* Select-all bar */}
            <div className="glass-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 sm:px-5">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="flex items-center gap-2.5 text-sm font-semibold text-[#1C1410] transition-colors hover:text-[#8B4A24]"
                aria-label="Chọn tất cả"
              >
                {allSelected ? (
                  <CheckSquare className="h-5 w-5 text-[#8B4A24]" />
                ) : someSelected ? (
                  <CheckSquare className="h-5 w-5 text-[#C89252]" />
                ) : (
                  <Square className="h-5 w-5 text-[#8C7A6B]" />
                )}
                <span>{allSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}</span>
              </button>

              {selectedIds.size > 0 && (
                <span className="text-xs font-medium tabular-nums text-[#5C4D43]">
                  Đã chọn{" "}
                  <strong className="text-[#8B4A24]">{selectedIds.size}</strong>
                  /{items.length} món
                </span>
              )}
            </div>

            {items.map((item) => {
              const maxStock = getMaxStock(item);
              const isSelected = selectedIds.has(item.id);

              return (
                <article
                  key={item.id}
                  className={`glass-card rounded-3xl p-4 transition-all duration-300 sm:p-5 ${
                    isSelected
                      ? "ring-1 ring-[#8B4A24]/30"
                      : "opacity-75"
                  }`}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={() => toggleSelectItem(item.id)}
                      className="mt-1 shrink-0 transition-transform active:scale-95"
                      aria-label={`${isSelected ? "Bỏ chọn" : "Chọn"} ${item.name || item.productName}`}
                    >
                      {isSelected ? (
                        <CheckSquare className="h-5 w-5 text-[#8B4A24]" />
                      ) : (
                        <Square className="h-5 w-5 text-[#8C7A6B]" />
                      )}
                    </button>

                    {/* Thumbnail */}
                    <Link
                      to={`/products/${item.productId}`}
                      className="shrink-0 overflow-hidden rounded-2xl bg-[#F2EAE0]"
                    >
                      <img
                        src={resolveProductImageSrc(
                          item.imageUrl || item.image_url || item.productImage,
                        )}
                        alt={item.name || item.productName}
                        onError={handleProductImageError}
                        className="h-20 w-20 object-cover transition-transform duration-300 hover:scale-105 sm:h-24 sm:w-24"
                      />
                    </Link>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link to={`/products/${item.productId}`}>
                            <h2 className="line-clamp-2 font-display text-base font-semibold leading-snug text-[#1C1410] transition-colors hover:text-[#8B4A24] sm:text-lg">
                              {item.name || item.productName}
                            </h2>
                          </Link>

                          {item.variantName && (
                            <span className="mt-1 inline-block rounded-full bg-[#8B4A24]/[0.08] px-2.5 py-0.5 text-xs font-medium text-[#8B4A24]">
                              {item.variantName}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          aria-label={`Xóa ${item.name || item.productName}`}
                          className="shrink-0 rounded-full p-2 text-[#8C7A6B] transition-colors hover:bg-[#A63A2B]/10 hover:text-[#A63A2B]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {Number(item.isActive) === 0 ? (
                        <p className="mt-1.5 text-xs font-semibold text-[#A63A2B]">
                          Sản phẩm này hiện đã ngừng kinh doanh
                        </p>
                      ) : item.priceChanged ? (
                        <p className="mt-1.5 text-xs font-medium text-[#B07322]">
                          Giá sản phẩm vừa được cập nhật theo giá mới nhất
                        </p>
                      ) : null}

                      {maxStock !== null && (
                        <p className="mt-1 text-xs tabular-nums text-[#8C7A6B]">
                          Tồn kho còn: {maxStock}
                        </p>
                      )}

                      {/* Controls Row (Mobile-friendly wrap) */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C1410]/[0.06] pt-3">
                        <div>
                          <div className="inline-flex items-center rounded-full border border-[#1C1410]/[0.1] bg-white/85 p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateQuantity(item, item.quantity - 1)
                              }
                              disabled={Number(item.quantity) <= 1}
                              aria-label="Giảm số lượng"
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[#1C1410] transition-colors hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={
                                draftQuantities[item.id] ??
                                String(item.quantity ?? 1)
                              }
                              onChange={(e) =>
                                handleQuantityInputChange(item, e.target.value)
                              }
                              onBlur={() => void commitQuantityInput(item)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") e.currentTarget.blur();
                              }}
                              className="w-12 bg-transparent text-center text-sm font-semibold tabular-nums text-[#1C1410] outline-none"
                              aria-label={`Số lượng ${item.name || item.productName}`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateQuantity(item, item.quantity + 1)
                              }
                              disabled={
                                maxStock !== null &&
                                Number(item.quantity) >= maxStock
                              }
                              aria-label="Tăng số lượng"
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[#1C1410] transition-colors hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {quantityErrors[item.id] && (
                            <p className="mt-1.5 text-xs text-[#A63A2B]">
                              {quantityErrors[item.id]}
                            </p>
                          )}
                        </div>

                        <div className="text-right">
                          <p className="text-base font-bold tabular-nums text-[#8B4A24] sm:text-lg">
                            {formatCurrency(item.unitPrice * item.quantity)}
                          </p>
                          <p className="text-xs tabular-nums text-[#8C7A6B]">
                            {formatCurrency(item.unitPrice)} / gói
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right: Sticky Summary */}
          <div className="lg:col-span-4">
            <div className="glass-panel-strong rounded-3xl p-6 lg:sticky lg:top-28">
              <h2 className="font-display text-xl font-bold text-[#1C1410]">
                Tóm tắt đơn hàng
              </h2>

              {selectedIds.size === 0 ? (
                <div className="mt-5 rounded-2xl border border-[#C89252]/40 bg-[#F3E5D0]/50 p-4 text-center text-sm text-[#8B4A24]">
                  Vui lòng chọn ít nhất một sản phẩm để thanh toán.
                </div>
              ) : (
                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between text-[#5C4D43]">
                    <span>Số loại đã chọn</span>
                    <span className="font-semibold tabular-nums text-[#1C1410]">
                      {selectedIds.size} loại
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C4D43]">
                    <span>Tạm tính ({selectedTotalItems} sản phẩm)</span>
                    <span className="font-medium tabular-nums text-[#1C1410]">
                      {formatCurrency(selectedTotalPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C4D43]">
                    <span>Phí vận chuyển</span>
                    <span className="font-semibold text-[#2F6B48]">
                      Miễn phí
                    </span>
                  </div>

                  <div className="border-t border-[#1C1410]/[0.08] pt-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-base font-bold text-[#1C1410]">
                        Tổng cộng
                      </span>
                      <span className="text-2xl font-bold tracking-tight tabular-nums text-[#8B4A24]">
                        {formatCurrency(selectedTotalPrice)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={selectedIds.size === 0}
                  className="glass-button inline-flex w-full items-center justify-center gap-2 py-3.5 text-sm font-semibold text-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>Tiến hành thanh toán</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <Link
                  to="/products"
                  className="inline-flex w-full items-center justify-center rounded-full border border-[#1C1410]/[0.1] bg-white/80 py-3 text-sm font-semibold text-[#1C1410] transition-colors hover:bg-white"
                >
                  Tiếp tục mua sắm
                </Link>
              </div>

              <div className="glass-surface mt-6 rounded-2xl p-4 text-xs leading-relaxed text-[#5C4D43]">
                <p className="font-semibold text-[#8B4A24]">
                  Ưu đãi vận chuyển
                </p>
                <p className="mt-1">
                  Miễn phí giao hàng toàn quốc cho đơn hàng từ 500.000đ.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
