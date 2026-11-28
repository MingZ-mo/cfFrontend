import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Coffee } from "lucide-react";
import useAuthStore from "../../stores/useAuthStore";
import useToastStore from "../../stores/useToastStore";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { employeeAPI } from "../../services";
import { getEnterpriseLandingPath } from "../../utils/employeeAccess";
import useDocumentTitle from "../../hooks/useDocumentTitle";

const LoginPage = () => {
  useDocumentTitle("Đăng nhập");
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading } = useAuthStore();
  const toast = useToastStore();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await login(formData);
      const payload = response?.data || response;
      if (payload?.error) {
        throw new Error(payload.message);
      }
      toast.success("Đăng nhập thành công!");

      // Lấy roleId từ response
      const user = payload?.user;
      const roleId = user?.roleId || user?.role_id || user?.role;

      // Kiểm tra nếu có trang redirect trước đó (từ ProtectedRoute)
      const from = location.state?.from?.pathname || null;

      // Logic redirect:
      // 1. Nếu có trang trước đó (user cố vào trang cần login) -> redirect về đó
      // 2. Redirect theo role-specific dashboard:
      //    - Role 1 (Admin) -> /admin/dashboard
      //    - Role 3 (Warehouse) -> /admin/warehouse-dashboard
      //    - Role 4 (Sales) -> /admin/sales-dashboard
      //    - Role 5 (HRM) -> /admin/hrm-dashboard
      //    - Role 2 (Customer) -> / (homepage)
      let employeeProfile = null;
      if ([2, 4, 5].includes(Number(roleId))) {
        try {
          const profileRes = await employeeAPI.getMyProfile();
          employeeProfile = profileRes?.data || profileRes || null;
        } catch {
          employeeProfile = null;
        }
      }

      const landingPath = getEnterpriseLandingPath(roleId, employeeProfile);

      if (
        from &&
        !(
          from.startsWith("/admin") &&
          landingPath === "/employee/dashboard"
        )
      ) {
        navigate(from, { replace: true });
      } else {
        navigate(landingPath, { replace: true });
      }
    } catch (error) {
      toast.error(error.message || "Đăng nhập thất bại");
    }
  };

  return (
    <div className="ambient-bg flex min-h-screen items-center justify-center px-4 py-12">
      <div className="glass-panel-strong animate-fade-up w-full max-w-md rounded-3xl p-8 sm:p-10">
        <div className="mb-8 text-center">
          <Link
            to="/"
            className="glass-pill mx-auto mb-5 inline-flex items-center gap-2 px-4 py-2 text-[#8B4A24] transition-colors hover:bg-white"
          >
            <Coffee className="h-4 w-4" />
            <span className="font-display text-sm font-bold text-[#1C1410]">
              CoffeeBot
            </span>
          </Link>

          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1C1410]">
            Đăng nhập
          </h1>
          <p className="mt-2 text-sm text-[#5C4D43]">
            Chào mừng bạn quay lại với CoffeeBot
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email hoặc username"
            type="text"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <Input
            label="Mật khẩu"
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          <div className="text-right">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#8B4A24] hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full py-3 text-sm font-semibold"
            isLoading={isLoading}
          >
            Đăng nhập
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5C4D43]">
          Chưa có tài khoản?{" "}
          <Link
            to="/register"
            className="font-semibold text-[#8B4A24] hover:underline"
          >
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
