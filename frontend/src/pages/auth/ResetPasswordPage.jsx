import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Coffee, KeyRound, AlertCircle } from "lucide-react";
import { authAPI } from "../../services";
import useToastStore from "../../stores/useToastStore";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import useRedirectIfAuthenticated from "../../hooks/useRedirectIfAuthenticated";

const ResetPasswordPage = () => {
  useDocumentTitle("Đặt lại mật khẩu");
  const toast = useToastStore();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") || "").trim();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  useRedirectIfAuthenticated({ skip: !isCompleted });

  const hasValidTokenFormat = /^[a-fA-F0-9]{32,128}$/.test(token);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!hasValidTokenFormat) {
      toast.error("Liên kết đặt lại mật khẩu không hợp lệ");
      return;
    }

    const trimmedPassword = newPassword.trim();
    const trimmedConfirm = confirmPassword.trim();

    if (trimmedPassword.length < 6 || trimmedPassword.length > 50) {
      toast.error("Mật khẩu mới phải có từ 6 đến 50 ký tự");
      return;
    }

    if (trimmedPassword !== trimmedConfirm) {
      toast.error("Xác nhận mật khẩu không khớp");
      return;
    }

    setIsLoading(true);
    try {
      const response = await authAPI.resetPassword({
        token,
        newPassword: trimmedPassword,
        confirmPassword: trimmedConfirm,
      });
      toast.success(response?.message || "Đặt lại mật khẩu thành công");
      setIsCompleted(true);
    } catch (error) {
      const msg =
        error?.errors?.[0]?.msg ||
        error?.message ||
        "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn";
      toast.error(msg);
    } finally {
      setIsLoading(false);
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
            Đặt lại mật khẩu
          </h1>
          <p className="mt-2 text-sm text-[#5C4D43]">
            Tạo mật khẩu mới cho tài khoản của bạn
          </p>
        </div>

        {!hasValidTokenFormat ? (
          <div className="rounded-2xl border border-[#A63A2B]/25 bg-[#A63A2B]/[0.06] p-6 text-center">
            <AlertCircle className="mx-auto mb-3 h-10 w-10 text-[#A63A2B]" />
            <p className="text-sm font-medium text-[#1C1410]">
              Liên kết đặt lại mật khẩu thiếu hoặc không hợp lệ.
            </p>
            <Link
              to="/forgot-password"
              className="mt-4 inline-block text-sm font-semibold text-[#8B4A24] hover:underline"
            >
              Quay lại trang Quên mật khẩu để nhận mã OTP
            </Link>
          </div>
        ) : isCompleted ? (
          <div className="rounded-2xl border border-[#2F6B48]/25 bg-[#2F6B48]/[0.08] p-6 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#2F6B48]" />
            <p className="text-sm font-semibold text-[#1C1410]">
              Mật khẩu đã được cập nhật thành công!
            </p>
            <p className="mt-1 text-xs text-[#5C4D43]">
              Các phiên đăng nhập cũ đã được thu hồi để bảo mật tài khoản.
            </p>
            <Link to="/login" className="mt-5 inline-block w-full">
              <Button variant="primary" className="w-full py-3 text-sm font-semibold">
                Đăng nhập ngay
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Mật khẩu mới"
              type="password"
              name="newPassword"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Từ 6-50 ký tự"
              required
            />

            <Input
              label="Xác nhận mật khẩu mới"
              type="password"
              name="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3 text-sm font-semibold"
              isLoading={isLoading}
              disabled={isLoading}
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="h-4 w-4" />
                <span>Cập nhật mật khẩu</span>
              </span>
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#5C4D43]">
          <Link
            to="/login"
            className="font-semibold text-[#8B4A24] hover:underline"
          >
            Quay lại đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
