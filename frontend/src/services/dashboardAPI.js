import axiosInstance from "./axiosConfig";

const dashboardAPI = {
  getOverview: async () => {
    return await axiosInstance.get("/dashboard/overview");
  },

  getSalesStats: async (params = {}) => {
    return await axiosInstance.get("/dashboard/sales", { params });
  },

  getSalesReport: async (params = {}) => {
    return await axiosInstance.get("/dashboard/sales/report", { params });
  },

  getOrderStats: async (recentLimit = 10) => {
    return await axiosInstance.get("/dashboard/orders", {
      params: { recentLimit },
    });
  },

  getTopProducts: async (params = {}) => {
    return await axiosInstance.get("/dashboard/products/top", { params });
  },

  getLowStockProducts: async (threshold = 10) => {
    return await axiosInstance.get("/dashboard/products/low-stock", {
      params: { threshold },
    });
  },

  getHrStats: async () => {
    return await axiosInstance.get("/dashboard/hr");
  },

  getPayrollStats: async (periodId = null) => {
    return await axiosInstance.get("/dashboard/payroll", {
      params: periodId ? { periodId } : {},
    });
  },
};

export default dashboardAPI;
