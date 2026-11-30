export const ORDER_STATUS_META = {
  PENDING: {
    label: "Chờ xác nhận",
    badgeClass: "bg-yellow-100 text-yellow-800",
    color: "#f59e0b",
  },
  PAID: {
    label: "Đã thanh toán",
    badgeClass: "bg-blue-100 text-blue-800",
    color: "#3b82f6",
  },
  SHIPPING: {
    label: "Đang giao",
    badgeClass: "bg-purple-100 text-purple-800",
    color: "#8b5cf6",
  },
  COMPLETED: {
    label: "Hoàn thành",
    badgeClass: "bg-green-100 text-green-800",
    color: "#10b981",
  },
  CANCELLED: {
    label: "Đã hủy",
    badgeClass: "bg-red-100 text-red-800",
    color: "#ef4444",
  },
};

export function formatLocalISODate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getTodayLocalISO() {
  return formatLocalISODate(new Date());
}

export function getMonthStartLocalISO() {
  const today = new Date();
  return formatLocalISODate(new Date(today.getFullYear(), today.getMonth(), 1));
}

export function getDaysAgoLocalISO(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return formatLocalISODate(date);
}

export function unwrapDashboardPayload(response) {
  return response?.data?.data ?? response?.data ?? response ?? {};
}

export function buildContinuousDailySeries(fromStr, toStr, revenueByDay = []) {
  const start = new Date(`${fromStr}T00:00:00`);
  const end = new Date(`${toStr}T00:00:00`);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  ) {
    return [];
  }

  const dayMap = new Map();
  for (const row of Array.isArray(revenueByDay) ? revenueByDay : []) {
    const key = String(row.date || "").slice(0, 10);
    if (!key) continue;
    dayMap.set(key, {
      revenue: Number(row.revenue || 0),
      orders: Number(row.orderCount ?? row.orders ?? 0),
      allOrders: Number(row.allOrderCount ?? row.orderCount ?? 0),
    });
  }

  const totalDays = Math.min(
    366,
    Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1,
  );
  const series = [];
  const cursor = new Date(start);

  for (let i = 0; i < totalDays; i += 1) {
    const key = formatLocalISODate(cursor);
    const point = dayMap.get(key);
    series.push({
      date: key,
      label: cursor.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
      }),
      revenue: point ? point.revenue : 0,
      orders: point ? point.orders : 0,
      allOrders: point ? point.allOrders : 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return series;
}
