import { useState } from "react";
import { Link } from "react-router-dom";
import { Coffee, Mail } from "lucide-react";
import { authAPI } from "../../services";
import useToastStore from "../../stores/useToastStore";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import useDocumentTitle from "../../hooks/useDocumentTitle";

const ForgotPasswordPage = () => {
  useDocumentTitle("Quên mật khẩu");
  const toast = useToastStore();
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      toast.error("Vui lòng nhập email hoặc username");
      return;
    }

    setIsLoading(true);

    try {
      const response = await authAPI.forgotPassword(trimmedUsername);
      const payload = response?.data || response;
      const msg =
        payload?.message ||
        "Nếu tài khoản tồn tại, liên kết đặt lại mật khẩu đã được gửi qua email.";
      setSubmittedMessage(msg);
      toast.success(msg);
    } catch (error) {
      toast.error(
        error?.errors?.[0]?.msg ||
          error?.message ||
          "Không thể gửi yêu cầu đặt lại mật khẩu",
      );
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
            Quên mật khẩu
          </h1>
          <p className="mt-2 text-sm text-[#5C4D43]">
            Nhập email hoặc username để nhận hướng dẫn đặt lại mật khẩu
          </p>
        </div>

        {submittedMessage && (
          <div className="mb-4 rounded-2xl border border-[#2F6B48]/25 bg-[#2F6B48]/[0.08] p-4 text-sm text-[#2F6B48]">
            {submittedMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email hoặc username"
            type="text"
            name="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Nhập email hoặc username"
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
              <Mail className="h-4 w-4" />
              <span>Gửi yêu cầu</span>
            </span>
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5C4D43]">
          Nhớ mật khẩu rồi?{" "}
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

export default ForgotPasswordPage;
