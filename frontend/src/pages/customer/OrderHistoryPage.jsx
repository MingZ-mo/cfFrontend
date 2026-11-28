import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Store,
  ChevronRight,
  Truck,
  PackageOpen,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { orderAPI } from "../../services";
import useToastStore from "../../stores/useToastStore";
import SkeletonLoader from "../../components/ui/SkeletonLoader";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { formatCurrency } from "../../utils/formatDate";
import {
  handleProductImageError,
  resolveProductImageSrc,
} from "../../utils/productImage";

const getVnpayPaidOrderIds = () => {
  try {
    const raw = JSON.parse(sessionStorage.getItem("vnpay_paid_orders") || "[]");
    return Array.isArray(raw) ? raw.map(Number) : [];
  } catch {
    return [];
  }
};

const getLogicalStatus = (orderStatus, orderId, vnpayPaidIds) => {
  const normalizedStatus = String(orderStatus || "").toUpperCase();
  const orderIdNum = Number(orderId);

  if (normalizedStatus === "COMPLETED") return "COMPLETED";
  if (normalizedStatus === "CANCELLED") return "CANCELLED";
  if (normalizedStatus === "SHIPPING") return "SHIPPING";
  if (normalizedStatus === "PAID") return "PAID";

  // PENDING + đã thanh toán VNPay → trạng thái riêng "PAID"
  if (normalizedStatus === "PENDING" && vnpayPaidIds.includes(orderIdNum)) {
    return "PAID";
  }

  return "PENDING";
};

const getStatusLabelText = (logicalStatus) => {
  switch (logicalStatus) {
    case "COMPLETED":
      return "HOÀN THÀNH";
    case "PAID":
      return "THANH TOÁN THÀNH CÔNG";
    case "CANCELLED":
      return "ĐÃ HỦY";
    case "SHIPPING":
      return "ĐANG GIAO HÀNG";
    case "PENDING":
      return "CHỜ THANH TOÁN";
    default:
      return logicalStatus;
  }
};

const getStatusBadgeClasses = (logicalStatus) => {
  switch (logicalStatus) {
    case "COMPLETED":
    case "PAID":
      return "bg-[#2F6B48]/10 text-[#2F6B48]";
    case "CANCELLED":
      return "bg-[#A63A2B]/10 text-[#A63A2B]";
    case "SHIPPING":
      return "bg-[#8B4A24]/10 text-[#8B4A24]";
    default:
      return "bg-[#C89252]/18 text-[#8B4A24]";
  }
};

const TABS = [
  { id: "ALL", label: "Tất cả" },
  { id: "PENDING", label: "Chờ thanh toán" },
  { id: "PAID", label: "Đã thanh toán" },
  { id: "SHIPPING", label: "Vận chuyển" },
  { id: "COMPLETED", label: "Hoàn thành" },
  { id: "CANCELLED", label: "Đã hủy" },
];

const OrderHistoryPage = () => {
  useDocumentTitle("Đơn hàng của tôi");
  const toast = useToastStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [vnpayPaidIds, setVnpayPaidIds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL");

  useEffect(() => {
    setVnpayPaidIds(getVnpayPaidOrderIds());

    const fetchOrders = async () => {
      setIsLoading(true);
      try {
        const response = await orderAPI.getUserOrders();
        const ordersList = response.data || response.orders || [];

        if (ordersList.length > 0) {
          const detailResults = await Promise.allSettled(
            ordersList.map((order) => orderAPI.getOrderById(order.id)),
          );

          const detailedOrders = ordersList.map((order, index) => {
            const result = detailResults[index];
            if (result.status === "fulfilled" && result.value) {
              const detailData = result.value.data || result.value;
              return { ...order, items: detailData.items || [] };
            }

            return order;
          });

          setOrders(detailedOrders);
        } else {
          setOrders([]);
        }
      } catch (error) {
        console.error("Fetch orders error:", error);
        toast.error("Không thể tải danh sách đơn hàng");
        setOrders([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, [toast]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const logicalStatus = getLogicalStatus(
        order.status,
        order.id,
        vnpayPaidIds,
      );
      if (activeTab === "ALL") return true;
      return logicalStatus === activeTab;
    });
  }, [orders, activeTab, vnpayPaidIds]);

  if (isLoading) {
    return (
      <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-6">
          {[...Array(3)].map((_, index) => (
            <SkeletonLoader key={index} className="h-48 rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16 pt-2 md:pb-24 md:pt-4">
      <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-[#1C1410]/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
              Theo dõi giao nhận
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
              Đơn hàng của tôi
            </h1>
          </div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8B4A24] transition-colors hover:text-[#6E3818]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Trở lại hồ sơ</span>
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="glass-card sticky top-20 z-20 flex w-full gap-1.5 overflow-x-auto rounded-2xl p-1.5 md:top-24">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-w-[110px] flex-1 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-center text-xs font-semibold transition-all duration-300 sm:text-sm ${
                  isActive
                    ? "bg-[#8B4A24] text-[#FAF7F2] shadow-[0_6px_16px_rgba(139,74,36,0.22)]"
                    : "text-[#5C4D43] hover:bg-white/70 hover:text-[#1C1410]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Orders List / Empty State */}
        {filteredOrders.length === 0 ? (
          <div className="glass-card rounded-3xl px-6 py-16 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#8B4A24]/[0.08] text-[#8B4A24]">
              <PackageOpen className="h-9 w-9" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-[#1C1410]">
              Chưa có đơn hàng
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#5C4D43]">
              Hiện tại bạn chưa có đơn hàng nào trong trạng thái này.
            </p>
            <button
              type="button"
              onClick={() => navigate("/products")}
              className="glass-button mt-6 px-7 py-3 text-sm font-semibold text-[#FAF7F2]"
            >
              Khám phá sản phẩm
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredOrders.map((order) => {
              const logicalStatus = getLogicalStatus(
                order.status,
                order.id,
                vnpayPaidIds,
              );
              const orderItems = order.items || [];
              const isVnpayConfirmed = vnpayPaidIds.includes(Number(order.id));

              return (
                <article
                  key={order.id}
                  className="glass-card overflow-hidden rounded-3xl"
                >
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1C1410]/[0.06] bg-white/40 px-4 py-4 sm:px-6">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="hidden h-8 w-8 items-center justify-center rounded-xl bg-[#8B4A24]/[0.1] text-[#8B4A24] sm:flex">
                        <Store className="h-4 w-4" />
                      </div>
                      <span className="font-display text-base font-bold text-[#1C1410] sm:text-lg">
                        Đơn #{order.id}
                      </span>
                      <Link
                        to="/products"
                        className="inline-flex items-center gap-0.5 rounded-full border border-[#1C1410]/[0.1] bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#5C4D43] transition-colors hover:text-[#8B4A24]"
                      >
                        <span>Xem cửa hàng</span>
                        <ChevronRight className="h-3 w-3" />
                      </Link>
                      {isVnpayConfirmed && (
                        <span className="rounded-full bg-[#8B4A24]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#8B4A24]">
                          VNPay
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {(logicalStatus === "COMPLETED" ||
                        logicalStatus === "SHIPPING" ||
                        logicalStatus === "PAID") && (
                        <span className="hidden items-center gap-1 text-xs font-medium text-[#2F6B48] sm:inline-flex">
                          <Truck className="h-3.5 w-3.5" />
                          {logicalStatus === "COMPLETED"
                            ? "Giao thành công"
                            : logicalStatus === "PAID"
                              ? "Đã thanh toán"
                              : "Đang vận chuyển"}
                        </span>
                      )}

                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${getStatusBadgeClasses(
                          logicalStatus,
                        )}`}
                      >
                        {getStatusLabelText(logicalStatus)}
                      </span>
                    </div>
                  </div>

                  {/* Items */}
                  <Link to={`/orders/${order.id}`} className="block">
                    {orderItems.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-4 border-b border-[#1C1410]/[0.05] px-4 py-4 transition-colors hover:bg-white/50 last:border-b-0 sm:px-6"
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#F2EAE0] sm:h-20 sm:w-20">
                          <img
                            src={resolveProductImageSrc(
                              item.imageUrl || item.image_url,
                            )}
                            alt={item.productName || item.product?.name}
                            onError={handleProductImageError}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-display text-sm font-semibold text-[#1C1410] sm:text-base">
                            {item.productName ||
                              item.product?.name ||
                              "Sản phẩm"}
                          </p>
                          <p className="mt-1 text-xs tabular-nums text-[#8C7A6B]">
                            Số lượng: ×{item.quantity}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold tabular-nums text-[#8B4A24] sm:text-base">
                            {formatCurrency(
                              Number(item.price || item.unitPrice || 0),
                            )}
                          </p>
                        </div>
                      </div>
                    ))}
                  </Link>

                  {/* Footer */}
                  <div className="flex flex-col gap-4 border-t border-[#1C1410]/[0.06] bg-white/45 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex items-center gap-2 text-xs text-[#5C4D43]">
                      <ShieldCheck className="h-4 w-4 text-[#8B4A24]" />
                      <span>
                        {logicalStatus === "COMPLETED"
                          ? "Giao hàng thành công"
                          : logicalStatus === "PAID"
                            ? "Thanh toán thành công, chờ xử lý đơn"
                            : logicalStatus === "SHIPPING"
                              ? "Đơn hàng đang được vận chuyển"
                              : logicalStatus === "CANCELLED"
                                ? "Đơn đã bị hủy"
                                : "Đang xử lý đơn hàng"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs font-medium text-[#5C4D43]">
                          Thành tiền:
                        </span>
                        <span className="text-lg font-bold tabular-nums text-[#8B4A24] sm:text-xl">
                          {formatCurrency(order.totalAmount || 0)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {logicalStatus === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => navigate(`/orders/${order.id}`)}
                            className="glass-button px-4 py-2 text-xs font-semibold text-[#FAF7F2] sm:text-sm"
                          >
                            Thanh toán / Hủy
                          </button>
                        )}
                        {(logicalStatus === "COMPLETED" ||
                          logicalStatus === "CANCELLED" ||
                          logicalStatus === "PAID") && (
                          <button
                            type="button"
                            onClick={() => navigate("/products")}
                            className="glass-button px-4 py-2 text-xs font-semibold text-[#FAF7F2] sm:text-sm"
                          >
                            Mua lại
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`/orders/${order.id}`)}
                          className="rounded-full border border-[#1C1410]/[0.12] bg-white/85 px-4 py-2 text-xs font-semibold text-[#1C1410] transition-colors hover:bg-white sm:text-sm"
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderHistoryPage;
