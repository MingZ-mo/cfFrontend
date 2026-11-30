import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search, Eye, CheckCircle, XCircle, Clock, Filter, Download, Printer, Truck, CreditCard } from "lucide-react";
import { orderAPI } from "../../services";
import useToastStore from "../../stores/useToastStore";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Pagination from "../../components/ui/Pagination";
import { exportToCsv } from "../../utils/exportCSV";
import { escapeHtml } from "../../utils/sanitize";
import { formatDate, formatCurrency } from "../../utils/formatDate";

const statusConfig = {
  PENDING: { label: "Chờ xác nhận", color: "bg-yellow-100 text-yellow-800", icon: Clock },
  PAID: { label: "Đã thanh toán", color: "bg-indigo-100 text-indigo-800", icon: CreditCard },
  SHIPPING: { label: "Đang giao hàng", color: "bg-blue-100 text-blue-800", icon: Truck },
  COMPLETED: { label: "Hoàn thành", color: "bg-green-100 text-green-800", icon: CheckCircle },
  CANCELLED: { label: "Đã hủy", color: "bg-red-100 text-red-800", icon: XCircle },
  pending: { label: "Chờ xác nhận", color: "bg-yellow-100 text-yellow-800", icon: Clock },
  paid: { label: "Đã thanh toán", color: "bg-indigo-100 text-indigo-800", icon: CreditCard },
  shipping: { label: "Đang giao hàng", color: "bg-blue-100 text-blue-800", icon: Truck },
  completed: { label: "Hoàn thành", color: "bg-green-100 text-green-800", icon: CheckCircle },
  cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-800", icon: XCircle },
};

const paymentStatusConfig = {
  SUCCESS: { label: "Đã thanh toán", color: "bg-emerald-100 text-emerald-800" },
  PENDING: { label: "Chờ thanh toán", color: "bg-amber-100 text-amber-800" },
  FAILED: { label: "Thất bại", color: "bg-red-100 text-red-800" },
  REFUNDED: { label: "Hoàn tiền", color: "bg-gray-100 text-gray-800" },
};

const ALLOWED_NEXT_STATUSES = {
  PENDING: ["PAID", "SHIPPING", "COMPLETED", "CANCELLED"],
  PAID: ["SHIPPING", "COMPLETED", "CANCELLED"],
  SHIPPING: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const getStatusInfo = (status) =>
  statusConfig[status] || {
    label: status,
    color: "bg-gray-100 text-gray-800",
    icon: Clock,
  };

const getPaymentStatusInfo = (paymentStatus) =>
  paymentStatusConfig[String(paymentStatus || "").toUpperCase()] || {
    label: "Chưa có",
    color: "bg-gray-100 text-gray-600",
  };

const AdminOrdersPage = () => {
  const toast = useToastStore();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    paymentStatus: "all",
    dateFrom: "",
    dateTo: "",
    minTotal: "",
    maxTotal: "",
  });
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const pageSize = 500;
      const firstResponse = await orderAPI.getAllOrders(1, pageSize, null);
      const firstPageOrders = firstResponse.data || [];
      const totalPages = Number(firstResponse?.pagination?.totalPages || 1);

      if (totalPages <= 1) {
        setOrders(firstPageOrders);
      } else {
        const restResponses = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, i) =>
            orderAPI.getAllOrders(i + 2, pageSize, null),
          ),
        );
        setOrders([
          ...firstPageOrders,
          ...restResponses.flatMap((res) => res?.data || []),
        ]);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      toast.error("Không thể tải danh sách đơn hàng");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, currentStatus, newStatus) => {
    const normalizedCurrent = String(currentStatus || "").toUpperCase();
    const normalizedNext = String(newStatus || "").toUpperCase();
    if (!normalizedNext || normalizedNext === normalizedCurrent) return;

    const nextLabel = getStatusInfo(normalizedNext).label;
    if (!confirm(`Xác nhận cập nhật trạng thái đơn hàng #${orderId} sang "${nextLabel}"?`)) return;
    try {
      await orderAPI.updateOrderStatus(orderId, normalizedNext);
      toast.success("Cập nhật trạng thái thành công");
      await fetchOrders();
    } catch (error) {
      console.error("Error updating order status:", error);
      const errorMsg =
        error?.errors?.[0]?.message ||
        error?.message ||
        error?.error ||
        "Không thể cập nhật trạng thái";
      toast.error(errorMsg);
    }
  };

  const handleViewDetail = async (orderId) => {
    try {
      const response = await orderAPI.getOrderById(orderId);
      setSelectedOrder(response.data || response);
      setShowDetailModal(true);
    } catch (error) {
      console.error("Error fetching order detail:", error);
      toast.error("Không thể tải chi tiết đơn hàng");
    }
  };

  const filteredOrders = orders.filter((order) => {
    const keyword = searchTerm.toLowerCase();
    const orderDate = new Date(order.orderDate);
    const totalAmount = Number(order.totalAmount || 0);
    const normalizedOrderStatus = String(order.status || "").toUpperCase();
    const normalizedPaymentStatus = String(order.paymentStatus || "").toUpperCase();
    const statusMatch =
      statusFilter === "all" || normalizedOrderStatus === statusFilter;
    const searchMatch =
      String(order.id || "").includes(searchTerm) ||
      order.customerName?.toLowerCase().includes(keyword) ||
      order.customer_name?.toLowerCase().includes(keyword) ||
      order.phoneNumber?.includes(searchTerm) ||
      order.email?.toLowerCase().includes(keyword) ||
      order.shipAddress?.toLowerCase().includes(keyword);
    const paymentMatch =
      advancedFilters.paymentStatus === "all" ||
      (advancedFilters.paymentStatus === "none" && !order.paymentStatus) ||
      normalizedPaymentStatus === advancedFilters.paymentStatus;
    const fromMatch =
      !advancedFilters.dateFrom ||
      orderDate >= new Date(`${advancedFilters.dateFrom}T00:00:00`);
    const toMatch =
      !advancedFilters.dateTo ||
      orderDate <= new Date(`${advancedFilters.dateTo}T23:59:59`);
    const minMatch =
      !advancedFilters.minTotal || totalAmount >= Number(advancedFilters.minTotal);
    const maxMatch =
      !advancedFilters.maxTotal || totalAmount <= Number(advancedFilters.maxTotal);
    return statusMatch && searchMatch && paymentMatch && fromMatch && toMatch && minMatch && maxMatch;
  });

  const handleExportCSV = () => {
    exportToCsv(
      "danh-sach-don-hang.csv",
      filteredOrders.map((order) => ({
        "Mã Đơn": order.id,
        "Thời Gian": formatDate(order.orderDate),
        "Tổng Tiền": order.totalAmount,
        "Trạng Thái": getStatusInfo(order.status)?.label || order.status,
        "Thanh Toán": order.paymentMethodCode
          ? `${order.paymentMethodCode} - ${getPaymentStatusInfo(order.paymentStatus).label}`
          : getPaymentStatusInfo(order.paymentStatus).label,
        "Người Dùng": order.customerName,
        "Số Điện Thoại": order.phoneNumber,
        Email: order.email,
        "Địa Chỉ": order.shipAddress,
      })),
    );
    toast.success("Đã xuất file CSV thành công!");
  };

  const countByStatus = (target) =>
    orders.filter((o) => String(o.status || "").toUpperCase() === target).length;

  const statusOptions = [
    { value: "all", label: "Tất cả", count: orders.length },
    { value: "PENDING", label: "Chờ xác nhận", count: countByStatus("PENDING") },
    { value: "PAID", label: "Đã thanh toán", count: countByStatus("PAID") },
    { value: "SHIPPING", label: "Đang giao hàng", count: countByStatus("SHIPPING") },
    { value: "COMPLETED", label: "Hoàn thành", count: countByStatus("COMPLETED") },
    { value: "CANCELLED", label: "Đã hủy", count: countByStatus("CANCELLED") },
  ];

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safeCurrentPage - 1) * itemsPerPage,
    safeCurrentPage * itemsPerPage,
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quản Lý Đơn Hàng</h1>
          <p className="mt-1 text-gray-600">Theo dõi và xử lý tất cả đơn hàng</p>
        </div>
        <Button onClick={handleExportCSV} variant="secondary">
          <Download className="mr-2 h-5 w-5" />
          Xuất CSV
        </Button>
      </div>

      <div className="rounded-lg bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 overflow-x-auto">
          <Filter className="h-5 w-5 flex-shrink-0 text-gray-500" />
          {statusOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                setStatusFilter(option.value);
                setCurrentPage(1);
              }}
              className={`whitespace-nowrap rounded-lg px-4 py-2 font-medium transition-colors ${statusFilter === option.value ? "bg-coffee-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
            >
              {option.label} ({option.count})
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[260px] flex-1">
            <Input
              placeholder="Tìm theo mã đơn, tên, SĐT, email, địa chỉ..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              icon={<Search className="h-5 w-5" />}
            />
          </div>
          <Button onClick={() => setShowAdvanced((prev) => !prev)} variant="outline">
            {showAdvanced ? "Ẩn lọc nâng cao" : "Lọc nâng cao"}
          </Button>
        </div>
        {showAdvanced && (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
            <select value={advancedFilters.paymentStatus} onChange={(e) => setAdvancedFilters((prev) => ({ ...prev, paymentStatus: e.target.value }))} className="rounded-lg border border-gray-300 px-3 py-2">
              <option value="all">Tất cả thanh toán</option>
              <option value="SUCCESS">Đã thanh toán</option>
              <option value="PENDING">Chờ thanh toán</option>
              <option value="FAILED">Thất bại</option>
              <option value="REFUNDED">Hoàn tiền</option>
              <option value="none">Chưa có payment</option>
            </select>
            <input type="date" value={advancedFilters.dateFrom} onChange={(e) => setAdvancedFilters((prev) => ({ ...prev, dateFrom: e.target.value }))} className="rounded-lg border border-gray-300 px-3 py-2" />
            <input type="date" value={advancedFilters.dateTo} onChange={(e) => setAdvancedFilters((prev) => ({ ...prev, dateTo: e.target.value }))} className="rounded-lg border border-gray-300 px-3 py-2" />
            <input type="number" min="0" placeholder="Tổng tiền từ" value={advancedFilters.minTotal} onChange={(e) => setAdvancedFilters((prev) => ({ ...prev, minTotal: e.target.value }))} className="rounded-lg border border-gray-300 px-3 py-2" />
            <input type="number" min="0" placeholder="Tổng tiền đến" value={advancedFilters.maxTotal} onChange={(e) => setAdvancedFilters((prev) => ({ ...prev, maxTotal: e.target.value }))} className="rounded-lg border border-gray-300 px-3 py-2" />
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-lg bg-white shadow-sm">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-coffee-600"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Mã Đơn</th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Khách Hàng</th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Thời Gian</th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Trạng Thái</th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Thanh Toán</th>
                  <th className="px-6 py-4 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {paginatedOrders.length > 0 ? (
                  paginatedOrders.map((order) => {
                    const normalizedStatus = String(order.status || "").toUpperCase();
                    const statusInfo = getStatusInfo(normalizedStatus);
                    const StatusIcon = statusInfo.icon;
                    const paymentInfo = getPaymentStatusInfo(order.paymentStatus);
                    const allowedNext = ALLOWED_NEXT_STATUSES[normalizedStatus] || [];
                    return (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4"><span className="font-mono font-medium text-gray-900">#{order.id}</span></td>
                        <td className="px-6 py-4"><div><div className="font-medium text-gray-900">{order.customerName}</div><div className="text-sm text-gray-500">{order.phoneNumber}</div></div></td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">{formatDate(order.orderDate)}</td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${statusInfo.color}`}>
                            <StatusIcon className="h-3 w-3" />
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm">
                          <div className="flex flex-col gap-1">
                            {order.paymentMethodCode && (
                              <span className="text-xs font-semibold text-gray-700">
                                {order.paymentMethodCode}
                              </span>
                            )}
                            <span className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${paymentInfo.color}`}>
                              {paymentInfo.label}
                            </span>
                          </div>
                        </td>
                        <td className="space-x-2 whitespace-nowrap px-6 py-4 text-right">
                          {allowedNext.length > 0 && (
                            <select
                              value={normalizedStatus}
                              onChange={(e) => handleUpdateStatus(order.id, normalizedStatus, e.target.value)}
                              className="inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-coffee-500"
                            >
                              <option value={normalizedStatus} disabled>
                                {statusInfo.label}
                              </option>
                              {allowedNext.map((nextStatus) => (
                                <option key={nextStatus} value={nextStatus}>
                                  {getStatusInfo(nextStatus).label}
                                </option>
                              ))}
                            </select>
                          )}
                          <button onClick={() => handleViewDetail(order.id)} className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800">
                            <Eye className="mr-1 h-4 w-4" />
                            Chi tiết
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                      {searchTerm ? "Không tìm thấy đơn hàng nào" : "Chưa có đơn hàng nào"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Logic at bottom */}
        {!isLoading && totalPages > 1 && (
          <Pagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {showDetailModal && selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowDetailModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative z-50 my-8 inline-block w-full max-w-3xl transform overflow-hidden rounded-2xl bg-white text-left align-middle shadow-xl transition-all">
              <div className="p-6">
                <div className="mb-6 flex items-center justify-between">
                  <h3 className="text-2xl font-bold text-gray-900">Chi Tiết Đơn Hàng #{selectedOrder.id}</h3>
                  <button onClick={() => setShowDetailModal(false)} className="text-gray-400 hover:text-gray-600"><XCircle className="h-6 w-6" /></button>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div><p className="text-sm text-gray-600">Khách hàng</p><p className="font-medium">{selectedOrder.customerName}</p></div>
                    <div><p className="text-sm text-gray-600">Số điện thoại</p><p className="font-medium">{selectedOrder.phoneNumber}</p></div>
                    <div className="col-span-2"><p className="text-sm text-gray-600">Địa chỉ</p><p className="font-medium">{selectedOrder.shipAddress}</p></div>
                    <div><p className="text-sm text-gray-600">Thời gian đặt</p><p className="font-medium">{formatDate(selectedOrder.orderDate)}</p></div>
                    <div><p className="text-sm text-gray-600">Trạng thái đơn hàng</p><span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${getStatusInfo(selectedOrder.status).color}`}>{getStatusInfo(selectedOrder.status).label}</span></div>
                    <div className="col-span-2">
                      <p className="text-sm text-gray-600">Thanh toán</p>
                      <div className="mt-1 flex items-center gap-2">
                        {selectedOrder.paymentMethodName && (
                          <span className="font-medium text-gray-900">
                            {selectedOrder.paymentMethodName}
                          </span>
                        )}
                        <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${getPaymentStatusInfo(selectedOrder.paymentStatus).color}`}>
                          {getPaymentStatusInfo(selectedOrder.paymentStatus).label}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="border-t pt-4">
                    <h4 className="mb-3 font-semibold">Sản phẩm</h4>
                    <div className="overflow-hidden rounded-lg border border-gray-200">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">Sản phẩm</th>
                            <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">Số lượng</th>
                            <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">Giá bán</th>
                            <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">Thành tiền</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {(selectedOrder.items || []).map((item, index) => (
                            <tr key={index}>
                              <td className="px-4 py-3 text-gray-900">{item.productName}</td>
                              <td className="px-4 py-3 text-right text-gray-900">{item.quantity}</td>
                              <td className="px-4 py-3 text-right text-gray-900">{formatCurrency(item.unitPrice)}</td>
                              <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(item.unitPrice * item.quantity)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between text-lg font-bold">
                      <span>Tổng cộng</span>
                      <span className="text-coffee-600">{formatCurrency(selectedOrder.totalAmount)}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex justify-end gap-3">
                  <Button
                    onClick={() => {
                      const win = window.open("", "_blank");
                      if (!win) {
                        toast.error("Trình duyệt chặn cửa sổ in phiếu xuất kho");
                        return;
                      }
                      const safeOrderId = escapeHtml(selectedOrder.id);
                      const rows = (selectedOrder.items || [])
                        .map(
                          (item) =>
                            `<tr><td>${escapeHtml(item.productName || "")}</td><td style="text-align:right">${Number(item.quantity || 0)}</td><td style="text-align:right">${Number(item.unitPrice || 0).toLocaleString("vi-VN")} đ</td><td style="text-align:right">${(Number(item.unitPrice || 0) * Number(item.quantity || 0)).toLocaleString("vi-VN")} đ</td></tr>`,
                        )
                        .join("");
                      win.document.write(
                        `<html><head><meta charset="UTF-8"><title>Phieu Xuat #${safeOrderId}</title><style>body{font-family:Arial,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f5f5f5;font-size:12px;text-transform:uppercase}.total{font-weight:bold;font-size:16px;margin-top:20px;text-align:right}.info p{margin:4px 0;font-size:14px}</style></head><body><h2>PHIEU XUAT KHO - DON HANG #${safeOrderId}</h2><div class="info"><p><b>Khach hang:</b> ${escapeHtml(selectedOrder.customerName || "")}</p><p><b>SDT:</b> ${escapeHtml(selectedOrder.phoneNumber || "")}</p><p><b>Dia chi:</b> ${escapeHtml(selectedOrder.shipAddress || "")}</p><p><b>Ngay:</b> ${escapeHtml(new Date().toLocaleDateString("vi-VN"))}</p></div><table><thead><tr><th>San pham</th><th style="text-align:right">SL</th><th style="text-align:right">Gia ban</th><th style="text-align:right">Thanh tien</th></tr></thead><tbody>${rows}</tbody></table><p class="total">Tong: ${Number(selectedOrder.totalAmount || 0).toLocaleString("vi-VN")} đ</p></body></html>`,
                      );
                      win.document.close();
                      win.focus();
                      win.print();
                    }}
                    variant="secondary"
                  >
                    <Printer className="mr-1 h-4 w-4" />
                    In Phiếu Xuất
                  </Button>
                  <Button onClick={() => setShowDetailModal(false)} variant="outline">Đóng</Button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
