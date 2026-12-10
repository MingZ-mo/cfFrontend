import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Coffee, KeyRound, Mail, RefreshCw } from "lucide-react";
import { authAPI } from "../../services";
import useAuthStore from "../../stores/useAuthStore";
import useToastStore from "../../stores/useToastStore";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import useRedirectIfAuthenticated from "../../hooks/useRedirectIfAuthenticated";

const RESEND_COOLDOWN_SECONDS = 60;

const ForgotPasswordPage = () => {
  useDocumentTitle("Quên mật khẩu");
  const navigate = useNavigate();
  const toast = useToastStore();
  const passwordResetCompletedAt = useAuthStore(
    (state) => state.passwordResetCompletedAt,
  );
  const mountedAtRef = useRef(Date.now());

  const [step, setStep] = useState("request");
  const [username, setUsername] = useState("");
  const [submittedIdentifier, setSubmittedIdentifier] = useState("");
  const [submittedMessage, setSubmittedMessage] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useRedirectIfAuthenticated();

  useEffect(() => {
    if (
      passwordResetCompletedAt &&
      passwordResetCompletedAt > mountedAtRef.current
    ) {
      navigate("/login", {
        replace: true,
        state: { passwordResetCompleted: true },
      });
    }
  }, [passwordResetCompletedAt, navigate]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const requestOtp = async (identifier) => {
    const response = await authAPI.forgotPassword(identifier);
    const payload = response?.data || response;
    return (
      payload?.message ||
      "Nếu tài khoản tồn tại, mã OTP đặt lại mật khẩu đã được gửi qua email (hiệu lực 15 phút)."
    );
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      toast.error("Vui lòng nhập email hoặc username");
      return;
    }

    setSubmittedMessage("");
    setIsLoading(true);

    try {
      const msg = await requestOtp(trimmedUsername);
      setSubmittedIdentifier(trimmedUsername);
      setSubmittedMessage(msg);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setStep("reset");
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

  const handleResendOtp = async () => {
    if (!submittedIdentifier || resendCooldown > 0 || isResending) {
      return;
    }

    setIsResending(true);
    try {
      const msg = await requestOtp(submittedIdentifier);
      setSubmittedMessage(msg);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success("Đã gửi lại mã OTP mới qua email.");
    } catch (error) {
      toast.error(
        error?.errors?.[0]?.msg ||
          error?.message ||
          "Không thể gửi lại mã OTP",
      );
    } finally {
      setIsResending(false);
    }
  };

  const handleChangeAccount = () => {
    setStep("request");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setSubmittedMessage("");
    setResendCooldown(0);
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();

    const trimmedOtp = otp.trim();
    const trimmedPassword = newPassword.trim();
    const trimmedConfirm = confirmPassword.trim();

    if (!/^\d{6}$/.test(trimmedOtp)) {
      toast.error("Vui lòng nhập đúng mã OTP gồm 6 chữ số");
      return;
    }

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
        username: submittedIdentifier,
        otp: trimmedOtp,
        newPassword: trimmedPassword,
        confirmPassword: trimmedConfirm,
      });

      toast.success(
        response?.message ||
          "Đặt lại mật khẩu thành công. Vui lòng đăng nhập với mật khẩu mới.",
      );

      navigate("/login", {
        replace: true,
        state: {
          passwordResetCompleted: true,
          prefillEmail: submittedIdentifier,
        },
      });
    } catch (error) {
      toast.error(
        error?.errors?.[0]?.msg ||
          error?.message ||
          "Mã OTP không hợp lệ hoặc đã hết hạn",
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
            {step === "request" ? "Quên mật khẩu" : "Nhập mã OTP"}
          </h1>
          <p className="mt-2 text-sm text-[#5C4D43]">
            {step === "request"
              ? "Nhập email hoặc username để nhận mã OTP đặt lại mật khẩu"
              : "Kiểm tra email lấy mã OTP 6 chữ số và đặt mật khẩu mới ngay tại đây"}
          </p>
        </div>

        {step === "request" ? (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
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
                <span>Gửi mã OTP</span>
              </span>
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            {submittedMessage && (
              <div className="rounded-2xl border border-[#2F6B48]/25 bg-[#2F6B48]/[0.08] p-4 text-sm text-[#2F6B48]">
                <p>{submittedMessage}</p>
                <p className="mt-1.5 text-xs text-[#2F6B48]/85">
                  Tài khoản: <span className="font-semibold">{submittedIdentifier}</span>
                </p>
              </div>
            )}

            <form onSubmit={handleResetSubmit} className="space-y-4">
              <Input
                label="Mã OTP (6 chữ số)"
                type="text"
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Nhập 6 chữ số từ email"
                className="text-center text-lg font-semibold tracking-[0.35em]"
                required
              />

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
                  <span>Đặt lại mật khẩu</span>
                </span>
              </Button>
            </form>

            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
              <button
                type="button"
                onClick={handleChangeAccount}
                className="inline-flex items-center gap-1 font-medium text-[#5C4D43] hover:text-[#1C1410]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Đổi email/username</span>
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || isResending}
                className="inline-flex items-center gap-1 font-semibold text-[#8B4A24] hover:underline disabled:cursor-not-allowed disabled:opacity-50 disabled:no-underline"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isResending ? "animate-spin" : ""}`}
                />
                <span>
                  {resendCooldown > 0
                    ? `Gửi lại OTP (${resendCooldown}s)`
                    : "Gửi lại mã OTP"}
                </span>
              </button>
            </div>
          </div>
        )}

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
