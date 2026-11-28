import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  LoaderCircle,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";
import { orderAPI, paymentAPI, receiptAPI } from "../../services";
import useCartStore from "../../stores/useCartStore";
import Button from "../../components/ui/Button";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { formatCurrency, formatDate } from "../../utils/formatDate";

const STATUS_STYLES = {
  success: {
    badge: "bg-[#2F6B48]/12 text-[#2F6B48]",
    panel: "border-[#2F6B48]/25 bg-white/75",
    icon: "text-[#2F6B48]",
    title: "Thanh toán thành công",
  },
  pending: {
    badge: "bg-[#C89252]/18 text-[#8B4A24]",
    panel: "border-[#C89252]/35 bg-white/75",
    icon: "text-[#8B4A24]",
    title: "Đang chờ hệ thống xác nhận",
  },
  failed: {
    badge: "bg-[#A63A2B]/12 text-[#A63A2B]",
    panel: "border-[#A63A2B]/25 bg-white/75",
    icon: "text-[#A63A2B]",
    title: "Thanh toán chưa hoàn tất",
  },
};

const unwrapResponseData = (response) =>
  response?.data?.data || response?.data || response;

const formatStatusLabel = (value, fallback) => {
  const map = {
    SUCCESS: "Thành công",
    COMPLETED: "Hoàn tất",
    PENDING: "Đang chờ",
    FAILED: "Thất bại",
    CANCELLED: "Đã hủy",
    SHIPPING: "Đang giao hàng",
  };

  return map[value] || fallback || value || "Không xác định";
};

const getResultState = ({ verifyResult, payment, order }) => {
  const paymentStatus = String(
    payment?.status || verifyResult?.paymentStatus || "",
  ).toUpperCase();
  const orderStatus = String(
    order?.status || verifyResult?.orderStatus || "",
  ).toUpperCase();
  const verifySuccess = Boolean(verifyResult?.success);

  if (paymentStatus === "FAILED" || orderStatus === "CANCELLED") {
    return "failed";
  }

  if (
    paymentStatus === "SUCCESS" ||
    orderStatus === "COMPLETED" ||
    verifySuccess
  ) {
    return "success";
  }

  return "pending";
};

const VnpayReturnPage = () => {
  useDocumentTitle("Kết quả thanh toán VNPay");
  const location = useLocation();
  const { fetchCart } = useCartStore();
  const [isLoading, setIsLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );

  useEffect(() => {
    const loadResult = async () => {
      const query = Object.fromEntries(searchParams.entries());

      if (!Object.keys(query).length) {
        setErrorMessage("Không nhận được dữ liệu trả về từ VNPay.");
        setIsLoading(false);
        return;
      }

      try {
        const response = await paymentAPI.verifyVnpayReturn(query);
        const verifyResult = unwrapResponseData(response);
        setResult(verifyResult);

        // Lưu vào sessionStorage để OrderHistoryPage hiển thị đúng
        // khi IPN chưa về (sandbox localhost không nhận IPN)
        if (verifyResult?.success && verifyResult?.orderId) {
          try {
            const stored = JSON.parse(
              sessionStorage.getItem("vnpay_paid_orders") || "[]",
            );
            if (!stored.includes(verifyResult.orderId)) {
              stored.push(verifyResult.orderId);
              sessionStorage.setItem(
                "vnpay_paid_orders",
                JSON.stringify(stored),
              );
            }
          } catch (_) {
            /* ignore storage errors */
          }
        } else if (!verifyResult?.success && verifyResult?.orderId) {
          // Hủy/thất bại VNPay → xóa orderId nếu đã lưu nhầm trước đó
          try {
            const stored = JSON.parse(
              sessionStorage.getItem("vnpay_paid_orders") || "[]",
            );
            const filtered = stored.filter((id) => id !== verifyResult.orderId);
            sessionStorage.setItem(
              "vnpay_paid_orders",
              JSON.stringify(filtered),
            );
          } catch (_) {
            /* ignore storage errors */
          }
        }

        if (verifyResult?.orderId) {
          const fetchOrderContext = async () => {
            const [orderResponse, paymentResponse, receiptResponse] =
              await Promise.all([
                orderAPI.getOrderById(verifyResult.orderId).catch(() => null),
                paymentAPI
                  .getOrderPayment(verifyResult.orderId)
                  .catch(() => null),
                receiptAPI
                  .getReceiptsByOrderId(verifyResult.orderId)
                  .catch(() => null),
              ]);

            const orderData = unwrapResponseData(orderResponse);
            const paymentData = unwrapResponseData(paymentResponse);
            const receiptData = unwrapResponseData(receiptResponse);
            const receiptList = Array.isArray(receiptData)
              ? receiptData
              : Array.isArray(receiptData?.receipts)
                ? receiptData.receipts
                : receiptData
                  ? [receiptData]
                  : [];

            return {
              orderData: orderData || null,
              paymentData: paymentData || null,
              receiptData: receiptList[0] || null,
            };
          };

          const applyOrderContext = ({
            orderData,
            paymentData,
            receiptData,
          }) => {
            setOrder(orderData);
            setPayment(paymentData);
            setReceipt(receiptData);
          };

          const initialContext = await fetchOrderContext();
          applyOrderContext(initialContext);

          const resolvedState = getResultState({
            verifyResult,
            payment: initialContext.paymentData,
            order: initialContext.orderData,
          });

          if (resolvedState === "success") {
            fetchCart();
          }

          if (
            verifyResult?.success &&
            String(initialContext.paymentData?.status || "").toUpperCase() !==
              "SUCCESS" &&
            String(initialContext.orderData?.status || "").toUpperCase() !==
              "COMPLETED"
          ) {
            for (let attempt = 0; attempt < 4; attempt += 1) {
              await new Promise((resolve) => window.setTimeout(resolve, 1500));
              const nextContext = await fetchOrderContext();
              applyOrderContext(nextContext);

              const nextState = getResultState({
                verifyResult,
                payment: nextContext.paymentData,
                order: nextContext.orderData,
              });

              if (nextState === "success") {
                fetchCart();
              }

              if (
                String(nextContext.paymentData?.status || "").toUpperCase() ===
                  "SUCCESS" ||
                String(nextContext.orderData?.status || "").toUpperCase() ===
                  "COMPLETED"
              ) {
                break;
              }
            }
          }
        }
      } catch (error) {
        setErrorMessage(
          error?.message || "Không thể xác minh kết quả thanh toán VNPay.",
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadResult();
  }, [fetchCart, searchParams]);

  if (isLoading) {
    return (
      <div className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
        <div className="glass-panel-strong mx-auto max-w-2xl rounded-3xl p-10 text-center">
          <LoaderCircle className="mx-auto mb-4 h-12 w-12 animate-spin text-[#8B4A24]" />
          <h1 className="font-display text-2xl font-bold text-[#1C1410]">
            Đang xác minh thanh toán VNPay
          </h1>
          <p className="mt-3 text-sm text-[#5C4D43]">
            Vui lòng chờ trong giây lát, hệ thống đang đối chiếu kết quả giao
            dịch.
          </p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
        <div className="glass-card mx-auto max-w-2xl rounded-3xl p-10 text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-[#8B4A24]" />
          <h1 className="font-display text-2xl font-bold text-[#1C1410]">
            Chưa thể tải kết quả thanh toán
          </h1>
          <p className="mt-3 text-sm text-[#5C4D43]">
            {errorMessage || "Không tìm thấy dữ liệu giao dịch VNPay."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/profile/orders"
              className="rounded-full border border-[#1C1410]/[0.12] bg-white/85 px-6 py-2.5 text-sm font-semibold text-[#1C1410] transition-colors hover:bg-white"
            >
              Xem lịch sử đơn hàng
            </Link>
            <Link
              to="/products"
              className="glass-button px-6 py-2.5 text-sm font-semibold text-[#FAF7F2]"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const resultState = getResultState({ verifyResult: result, payment, order });
  const statusStyle = STATUS_STYLES[resultState];
  const orderItems = order?.items || [];

  const summaryCards = [
    {
      label: "Mã đơn hàng",
      value: result.orderId ? `#${result.orderId}` : "N/A",
      icon: ReceiptText,
    },
    {
      label: "Mã giao dịch VNPay",
      value: result.transactionNo || "N/A",
      icon: CreditCard,
    },
    {
      label: "Số tiền thanh toán",
      value: formatCurrency(result.amount || order?.totalAmount || 0),
      icon: CircleDollarSign,
    },
  ];

  const detailRows = [
    {
      label: "Trạng thái thanh toán",
      value: formatStatusLabel(
        payment?.status ||
          result.paymentStatus ||
          (result.success ? "SUCCESS" : undefined),
        result.message,
      ),
    },
    {
      label: "Trạng thái đơn hàng",
      value: formatStatusLabel(
        order?.status || result.orderStatus,
        "Đang xử lý",
      ),
    },
    {
      label: "Phương thức",
      value: "VNPay Sandbox",
    },
    {
      label: "Ngày thanh toán",
      value: receipt?.createdAt
        ? formatDate(receipt.createdAt, {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : resultState === "pending"
          ? "Đang chờ IPN xác nhận"
          : "Đang cập nhật",
    },
  ];

  const receiptRows = [
    {
      label: "Mã biên nhận",
      value: receipt?.id ? `#${receipt.id}` : "Đang cập nhật",
    },
    {
      label: "Mã thanh toán",
      value:
        payment?.id || result.paymentId
          ? `#${payment?.id || result.paymentId}`
          : "N/A",
    },
    {
      label: "Mô tả",
      value: receipt?.description || "Thanh toán đơn hàng qua VNPay",
    },
  ];

  const heroMessage =
    resultState === "success"
      ? String(payment?.status || "").toUpperCase() === "SUCCESS" ||
        String(order?.status || "").toUpperCase() === "COMPLETED"
        ? result.message ||
          "Giao dịch đã được xác nhận và đơn hàng đã hoàn tất."
        : "Thanh toán VNPay đã thành công. Hệ thống đang đồng bộ trạng thái đơn hàng."
      : resultState === "failed"
        ? result.message || "Giao dịch chưa thành công hoặc đã bị hủy."
        : "VNPay đã trả kết quả, nhưng hệ thống vẫn đang chờ IPN để chốt trạng thái cuối cùng.";

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div
          className={`glass-panel-strong rounded-3xl border p-6 sm:p-8 ${statusStyle.panel}`}
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/80 shadow-sm">
                {resultState === "success" ? (
                  <CheckCircle2 className={`h-8 w-8 ${statusStyle.icon}`} />
                ) : (
                  <AlertCircle className={`h-8 w-8 ${statusStyle.icon}`} />
                )}
              </div>
              <div>
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${statusStyle.badge}`}
                >
                  VNPay
                </span>
                <h1 className="mt-2.5 font-display text-2xl font-bold text-[#1C1410] sm:text-3xl">
                  {statusStyle.title}
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-[#5C4D43]">
                  {heroMessage}
                </p>
              </div>
            </div>

            <div className="glass-surface rounded-2xl px-5 py-4 text-left">
              <p className="text-xs font-medium text-[#8C7A6B]">
                Số tiền đã xử lý
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#8B4A24] sm:text-3xl">
                {formatCurrency(result.amount || order?.totalAmount || 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div key={card.label} className="glass-card rounded-3xl p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#8B4A24]/[0.08] text-[#8B4A24]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#8C7A6B]">{card.label}</p>
                    <p className="truncate font-semibold tabular-nums text-[#1C1410]">
                      {card.value}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card rounded-3xl p-6 lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <BadgeCheck className="h-5 w-5 text-[#8B4A24]" />
              <h2 className="font-display text-xl font-bold text-[#1C1410]">
                Chi tiết giao dịch
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              {detailRows.map((row) => (
                <div
                  key={row.label}
                  className="glass-surface flex items-center justify-between gap-4 rounded-2xl px-4 py-3 text-sm"
                >
                  <span className="text-[#5C4D43]">{row.label}</span>
                  <span className="font-semibold tabular-nums text-[#1C1410]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <ReceiptText className="h-5 w-5 text-[#8B4A24]" />
              <h2 className="font-display text-xl font-bold text-[#1C1410]">
                Biên nhận thanh toán
              </h2>
            </div>

            <div className="mt-5 space-y-3">
              {receiptRows.map((row) => (
                <div
                  key={row.label}
                  className="glass-surface rounded-2xl px-4 py-3 text-sm"
                >
                  <p className="text-xs text-[#8C7A6B]">{row.label}</p>
                  <p className="mt-1 font-semibold tabular-nums text-[#1C1410]">
                    {row.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card rounded-3xl p-6 lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-5 w-5 text-[#8B4A24]" />
              <h2 className="font-display text-xl font-bold text-[#1C1410]">
                Thông tin đơn hàng
              </h2>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="glass-surface rounded-2xl px-4 py-3">
                <p className="text-xs text-[#8C7A6B]">Mã đơn</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-[#1C1410]">
                  {result.orderId ? `#${result.orderId}` : "N/A"}
                </p>
              </div>
              <div className="glass-surface rounded-2xl px-4 py-3">
                <p className="text-xs text-[#8C7A6B]">Tổng đơn hàng</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-[#8B4A24]">
                  {formatCurrency(order?.totalAmount || result.amount || 0)}
                </p>
              </div>
              <div className="glass-surface rounded-2xl px-4 py-3 sm:col-span-2">
                <p className="text-xs text-[#8C7A6B]">Địa chỉ giao hàng</p>
                <p className="mt-1 text-sm font-semibold text-[#1C1410]">
                  {order?.shipAddress || "Đang cập nhật"}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              {orderItems.length > 0 ? (
                orderItems.map((item, index) => (
                  <div
                    key={`${item.productId || item.id || index}-${index}`}
                    className="glass-surface flex items-center justify-between gap-4 rounded-2xl px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#1C1410]">
                        {item.productName || item.name || "Sản phẩm"}
                      </p>
                      <p className="text-xs tabular-nums text-[#8C7A6B]">
                        Số lượng: {item.quantity}
                      </p>
                    </div>
                    <p className="font-bold tabular-nums text-[#8B4A24]">
                      {formatCurrency(
                        Number(item.unitPrice || item.price || 0) *
                          Number(item.quantity || 0),
                      )}
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-[#1C1410]/15 bg-white/40 px-4 py-4 text-xs text-[#5C4D43]">
                  Chi tiết sản phẩm sẽ hiển thị khi dữ liệu đơn hàng được đồng
                  bộ.
                </div>
              )}
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <ChevronRight className="h-5 w-5 text-[#8B4A24]" />
              <h2 className="font-display text-xl font-bold text-[#1C1410]">
                Hành động tiếp theo
              </h2>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              {result.orderId && (
                <Link to={`/orders/${result.orderId}`}>
                  <Button
                    variant="primary"
                    className="w-full justify-center rounded-full"
                  >
                    Xem chi tiết đơn hàng
                  </Button>
                </Link>
              )}
              <Link
                to="/profile/orders"
                className="inline-flex w-full items-center justify-center rounded-full border border-[#1C1410]/[0.12] bg-white/85 py-3 text-sm font-semibold text-[#1C1410] transition-colors hover:bg-white"
              >
                Xem lịch sử đơn hàng
              </Link>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex w-full items-center justify-center rounded-full px-4 py-2.5 text-sm font-medium text-[#8B4A24] transition-colors hover:bg-[#8B4A24]/[0.08]"
              >
                Kiểm tra trạng thái lại
              </button>
              <Link
                to="/products"
                className="inline-flex w-full items-center justify-center rounded-full px-4 py-2.5 text-sm font-medium text-[#5C4D43] transition-colors hover:text-[#1C1410]"
              >
                Tiếp tục mua sắm
              </Link>
            </div>

            {resultState !== "success" && (
              <p className="mt-4 text-xs leading-relaxed text-[#8B4A24]">
                Nếu giao dịch đã trừ tiền nhưng trạng thái chưa cập nhật, vui
                lòng liên hệ bộ phận hỗ trợ để được kiểm tra ngay.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VnpayReturnPage;
