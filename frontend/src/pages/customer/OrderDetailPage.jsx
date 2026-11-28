import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  User,
  CreditCard,
  ArrowLeft,
} from "lucide-react";
import { orderAPI, paymentAPI } from "../../services";
import useToastStore from "../../stores/useToastStore";
import SkeletonLoader from "../../components/ui/SkeletonLoader";
import Button from "../../components/ui/Button";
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

const getDisplayConfig = (orderId, orderStatus, paymentStatus, vnpayPaidIds) => {
  const normalizedOrderStatus = String(orderStatus || "").toUpperCase();
  const normalizedPaymentStatus = String(paymentStatus || "").toUpperCase();

  if (
    normalizedOrderStatus === "CANCELLED" ||
    normalizedPaymentStatus === "FAILED"
  ) {
    return {
      label: "Đã hủy đơn",
      icon: XCircle,
      color: "text-[#A63A2B]",
      bg: "bg-[#A63A2B]/10",
    };
  }

  if (normalizedOrderStatus === "COMPLETED") {
    return {
      label: "Hoàn thành",
      icon: CheckCircle,
      color: "text-[#2F6B48]",
      bg: "bg-[#2F6B48]/10",
    };
  }

  if (normalizedOrderStatus === "SHIPPING") {
    return {
      label: "Đang giao hàng",
      icon: Truck,
      color: "text-[#8B4A24]",
      bg: "bg-[#8B4A24]/10",
    };
  }

  if (
    normalizedOrderStatus === "PAID" ||
    normalizedPaymentStatus === "SUCCESS" ||
    (normalizedOrderStatus === "PENDING" &&
      vnpayPaidIds.includes(Number(orderId)))
  ) {
    return {
      label: "Thanh toán thành công",
      icon: CheckCircle,
      color: "text-[#2F6B48]",
      bg: "bg-[#2F6B48]/10",
    };
  }

  return {
    label: "Chờ thanh toán",
    icon: Clock,
    color: "text-[#8B4A24]",
    bg: "bg-[#C89252]/18",
  };
};

const getTimeline = (orderId, orderStatus, paymentStatus, vnpayPaidIds) => {
  const normalizedOrderStatus = String(orderStatus || "").toUpperCase();
  const normalizedPaymentStatus = String(paymentStatus || "").toUpperCase();
  const orderIdNum = Number(orderId);

  const isSuccess =
    normalizedPaymentStatus === "SUCCESS" ||
    normalizedOrderStatus === "PAID" ||
    normalizedOrderStatus === "COMPLETED" ||
    (normalizedOrderStatus === "PENDING" && vnpayPaidIds.includes(orderIdNum));

  const isCancelled =
    normalizedPaymentStatus === "FAILED" ||
    normalizedOrderStatus === "CANCELLED";

  if (isCancelled) {
    return [
      { key: "PENDING", label: "Chờ xử lý", completed: true },
      { key: "CANCELLED", label: "Đã hủy đơn", completed: true },
    ];
  }

  const allSteps = [
    { key: "PENDING", label: "Chờ xử lý" },
    { key: "PAID", label: "Thanh toán thành công" },
    { key: "SHIPPING", label: "Đang giao hàng" },
    { key: "COMPLETED", label: "Hoàn thành" },
  ];

  let currentStep = "PENDING";
  if (isSuccess) currentStep = "PAID";
  if (normalizedOrderStatus === "SHIPPING") currentStep = "SHIPPING";
  if (normalizedOrderStatus === "COMPLETED") currentStep = "COMPLETED";

  const stepOrder = ["PENDING", "PAID", "SHIPPING", "COMPLETED"];
  const currentIndex = stepOrder.indexOf(currentStep);

  return allSteps.map((step, index) => ({
    ...step,
    completed: index <= currentIndex,
  }));
};

const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToastStore();

  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [vnpayPaidIds, setVnpayPaidIds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  useDocumentTitle(order?.id ? `Đơn hàng #${order.id}` : "Chi tiết đơn hàng");

  const fetchPayment = async (orderId) => {
    try {
      const response = await paymentAPI.getOrderPayment(orderId);
      const paymentData = response?.data ?? response;

      if (
        paymentData &&
        typeof paymentData === "object" &&
        "status" in paymentData
      ) {
        setPayment(paymentData);
      } else {
        setPayment(null);
      }
    } catch {
      setPayment(null);
    }
  };

  useEffect(() => {
    setVnpayPaidIds(getVnpayPaidOrderIds());

    const fetchOrderDetail = async () => {
      setIsLoading(true);
      try {
        const response = await orderAPI.getOrderById(id);
        const orderData = response.data || response;
        setOrder(orderData);
        await fetchPayment(id);
      } catch (error) {
        console.error("Fetch order detail error:", error);
        toast.error("Không thể tải chi tiết đơn hàng");
        navigate("/profile/orders");
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrderDetail();
  }, [id, navigate, toast]);

  const refreshOrder = async () => {
    const response = await orderAPI.getOrderById(id);
    setOrder(response.data || response);
    await fetchPayment(id);
  };

  const handleCancelOrder = async () => {
    if (!window.confirm("Bạn có chắc muốn hủy đơn hàng này?")) return;

    setIsCancelling(true);
    try {
      await orderAPI.cancelOrder(id);
      toast.success("Đã hủy đơn hàng thành công");
      await refreshOrder();
    } catch {
      toast.error("Không thể hủy đơn hàng");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleConfirmReceived = async () => {
    if (!window.confirm("Xác nhận bạn đã nhận được hàng?")) return;

    setIsConfirming(true);
    try {
      await orderAPI.confirmReceived(id);
      toast.success("Cảm ơn bạn đã xác nhận nhận hàng!");
      await refreshOrder();
    } catch (error) {
      toast.error(
        error?.message || error?.error || "Không thể xác nhận nhận hàng",
      );
    } finally {
      setIsConfirming(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <SkeletonLoader className="h-96" />
        </div>
      </div>
    );
  }

  if (!order) return null;

  const orderId = order.id ?? parseInt(id, 10);
  const paymentStatus = payment?.status ?? null;
  const displayConfig = getDisplayConfig(
    orderId,
    order.status,
    paymentStatus,
    vnpayPaidIds,
  );
  const DisplayIcon = displayConfig.icon;
  const timeline = getTimeline(
    orderId,
    order.status,
    paymentStatus,
    vnpayPaidIds,
  );

  const normalizedOrderStatus = String(order.status || "").toUpperCase();
  const normalizedPaymentStatus = String(paymentStatus || "").toUpperCase();

  const isSuccess =
    normalizedPaymentStatus === "SUCCESS" ||
    normalizedOrderStatus === "PAID" ||
    normalizedOrderStatus === "COMPLETED" ||
    (normalizedOrderStatus === "PENDING" && vnpayPaidIds.includes(orderId));

  const isCancelled =
    normalizedPaymentStatus === "FAILED" ||
    normalizedOrderStatus === "CANCELLED";
  const isShipping = normalizedOrderStatus === "SHIPPING";
  const isPending = normalizedOrderStatus === "PENDING" && !isSuccess;

  const isVnpay =
    payment?.paymentMethod?.code === "VNPAY" ||
    payment?.ewalletDetails?.provider === "VNPAY" ||
    vnpayPaidIds.includes(orderId);

  return (
    <div className="min-h-screen pb-16 pt-2 md:pb-24 md:pt-4">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[#1C1410]/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              to="/profile/orders"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8B4A24] transition-colors hover:text-[#6E3818]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại danh sách</span>
            </Link>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
              Đơn hàng{" "}
              <span className="tabular-nums text-[#8B4A24]">#{orderId}</span>
            </h1>
            <p className="mt-1.5 text-xs font-medium tabular-nums text-[#8C7A6B] sm:text-sm">
              {formatDate(order.orderDate || order.createdAt || new Date())}
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 self-start rounded-full px-5 py-2.5 sm:self-auto ${displayConfig.bg}`}
          >
            <DisplayIcon className={`h-5 w-5 ${displayConfig.color}`} />
            <span className={`text-sm font-semibold ${displayConfig.color}`}>
              {displayConfig.label}
            </span>
          </div>
        </div>

        {/* Order Timeline */}
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-[#1C1410]">
            Tiến trình đơn hàng
          </h2>
          <div
            className={`grid gap-3 ${
              timeline.length === 2 ? "md:grid-cols-2" : "sm:grid-cols-2 md:grid-cols-4"
            }`}
          >
            {timeline.map((step, index) => (
              <div
                key={step.key}
                className={`rounded-2xl border p-4 transition-colors ${
                  step.completed
                    ? "border-[#8B4A24]/30 bg-[#8B4A24]/[0.08]"
                    : "border-[#1C1410]/[0.07] bg-white/55 opacity-70"
                }`}
              >
                <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] tabular-nums text-[#8C7A6B]">
                  0{index + 1}
                </span>
                <p className="mt-1 text-sm font-semibold text-[#1C1410]">
                  {step.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Items */}
          <div className="lg:col-span-8">
            <div className="glass-card rounded-3xl p-5 sm:p-6">
              <h2 className="mb-5 font-display text-xl font-bold text-[#1C1410]">
                Sản phẩm ({order.items?.length || 0})
              </h2>
              <div className="divide-y divide-[#1C1410]/[0.06]">
                {(order.items || []).map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <img
                      src={resolveProductImageSrc(
                        item.imageUrl || item.image_url,
                      )}
                      alt={item.productName || item.product?.name}
                      onError={handleProductImageError}
                      className="h-20 w-20 shrink-0 rounded-2xl bg-[#F2EAE0] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-semibold text-[#1C1410]">
                        {item.productName || item.product?.name || "Sản phẩm"}
                      </h3>
                      <p className="mt-1 text-xs tabular-nums text-[#5C4D43]">
                        Số lượng: {item.quantity}
                      </p>
                      <p className="text-xs tabular-nums text-[#8C7A6B]">
                        Đơn giá:{" "}
                        {formatCurrency(item.unitPrice || item.price || 0)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-base font-bold tabular-nums text-[#8B4A24]">
                        {formatCurrency(
                          Number(item.unitPrice || item.price || 0) *
                            Number(item.quantity || 0),
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Summary & Customer Info */}
          <div className="space-y-6 lg:col-span-4">
            <div className="glass-panel-strong rounded-3xl p-6">
              <h2 className="font-display text-xl font-bold text-[#1C1410]">
                Tóm tắt đơn hàng
              </h2>
              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-[#5C4D43]">
                  <span>Tạm tính</span>
                  <span className="font-medium tabular-nums text-[#1C1410]">
                    {formatCurrency(order.totalAmount || 0)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5C4D43]">
                  <span>Phí vận chuyển</span>
                  <span className="font-semibold text-[#2F6B48]">Miễn phí</span>
                </div>
                {(payment?.paymentMethod?.name || isVnpay) && (
                  <div className="flex items-center justify-between text-[#5C4D43]">
                    <span>Thanh toán</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1410]">
                      {isVnpay && (
                        <CreditCard className="h-4 w-4 text-[#8B4A24]" />
                      )}
                      {payment?.paymentMethod?.name || "VNPay"}
                    </span>
                  </div>
                )}
                <div className="border-t border-[#1C1410]/[0.08] pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-base font-bold text-[#1C1410]">
                      Tổng cộng
                    </span>
                    <span className="text-xl font-bold tabular-nums text-[#8B4A24]">
                      {formatCurrency(order.totalAmount || 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {isPending && (
                  <Button
                    variant="danger"
                    className="w-full rounded-full"
                    onClick={handleCancelOrder}
                    isLoading={isCancelling}
                  >
                    Hủy đơn hàng
                  </Button>
                )}

                {isShipping && (
                  <Button
                    variant="primary"
                    className="w-full rounded-full"
                    onClick={handleConfirmReceived}
                    isLoading={isConfirming}
                  >
                    Đã nhận hàng
                  </Button>
                )}

                {isSuccess && (
                  <div className="rounded-2xl border border-[#2F6B48]/25 bg-[#2F6B48]/[0.08] p-4 text-center">
                    <CheckCircle className="mx-auto mb-1.5 h-5 w-5 text-[#2F6B48]" />
                    <p className="text-sm font-semibold text-[#2F6B48]">
                      Thanh toán thành công
                    </p>
                  </div>
                )}

                {isCancelled && (
                  <div className="rounded-2xl border border-[#A63A2B]/25 bg-[#A63A2B]/[0.08] p-4 text-center">
                    <XCircle className="mx-auto mb-1.5 h-5 w-5 text-[#A63A2B]" />
                    <p className="text-sm font-semibold text-[#A63A2B]">
                      Đơn hàng đã bị hủy
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="glass-card rounded-3xl p-6">
              <h2 className="font-display text-xl font-bold text-[#1C1410]">
                Thông tin giao nhận
              </h2>
              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-[#8B4A24]" />
                  <div>
                    <p className="text-xs font-medium text-[#8C7A6B]">
                      Người nhận
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#1C1410]">
                      {order.customerName || "N/A"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Package className="mt-0.5 h-4 w-4 shrink-0 text-[#8B4A24]" />
                  <div>
                    <p className="text-xs font-medium text-[#8C7A6B]">
                      Địa chỉ giao hàng
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#1C1410]">
                      {order.shipAddress || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
