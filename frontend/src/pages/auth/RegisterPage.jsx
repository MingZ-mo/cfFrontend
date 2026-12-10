import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Coffee, MapPin } from "lucide-react";
import useAuthStore from "../../stores/useAuthStore";
import useToastStore from "../../stores/useToastStore";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import provinceAPI from "../../services/provinceAPI";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import useRedirectIfAuthenticated from "../../hooks/useRedirectIfAuthenticated";

const RegisterPage = () => {
  useDocumentTitle("Đăng ký");
  useRedirectIfAuthenticated();
  const navigate = useNavigate();
  const { register, isLoading: authLoading } = useAuthStore();
  const toast = useToastStore();
  const [isLoading, setIsLoading] = useState(false);

  const NAME_REGEX = /^(?=.*[A-Za-zÀ-ỹĐđ])[A-Za-zÀ-ỹĐđ\s]+$/u;
  const PHONE_REGEX = /^0\d{9}$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const [errors, setErrors] = useState({
    name: null,
    email: null,
    phone: null,
    receiverName: null,
  });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [addressData, setAddressData] = useState({
    receiverName: "",
    phoneNumber: "",
    fullAddress: "",
    addressType: "home",
  });

  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);
  const [selectedProvince, setSelectedProvince] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedWard, setSelectedWard] = useState(null);
  const [isManualDistrict, setIsManualDistrict] = useState(false);
  const [isManualWard, setIsManualWard] = useState(false);
  const [manualDistrict, setManualDistrict] = useState("");
  const [manualWard, setManualWard] = useState("");
  const [locationNotice, setLocationNotice] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    // live-validate name and email
    const { name, value } = e.target;
    if (name === "name" || name === "email") {
      const fieldErr = getFieldErrorMessage(name, value);
      setErrors((prev) => ({ ...prev, [name]: fieldErr }));
    }
  };

  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        const data = await provinceAPI.getAllProvinces();
        setProvinces(data);
      } catch (error) {
        console.error("Error fetching provinces:", error);
        toast.error("Không thể tải danh sách tỉnh thành");
      }
    };

    fetchProvinces();
  }, [toast]);

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setAddressData({
      ...addressData,
      [name]: value,
    });
    if (name === "phoneNumber") {
      const fieldErr = getFieldErrorMessage("phone", value);
      setErrors((prev) => ({ ...prev, phone: fieldErr }));
    }

    if (name === "receiverName") {
      const fieldErr = getFieldErrorMessage("name", value);
      setErrors((prev) => ({ ...prev, receiverName: fieldErr }));
    }
  };

  const getFieldErrorMessage = (field, value) => {
    const v = typeof value === "string" ? value.trim() : value;
    if (field === "name") {
      if (!v) return "Họ và tên không được để trống.";
      if (!NAME_REGEX.test(v))
        return "Họ và tên phải chỉ gồm chữ và khoảng trắng.";
      return null;
    }

    if (field === "email") {
      if (!v) return "Email không được để trống.";
      if (!EMAIL_REGEX.test(v)) return "Email không hợp lệ.";
      return null;
    }

    if (field === "phone") {
      if (!v) return "Số điện thoại không được để trống.";
      if (!PHONE_REGEX.test(v))
        return "Số điện thoại phải bắt đầu bằng 0 và có đúng 10 chữ số.";
      return null;
    }

    return null;
  };

  const handleProvinceChange = async (e) => {
    const provinceCode = e.target.value;
    if (!provinceCode) {
      setSelectedProvince(null);
      setDistricts([]);
      setWards([]);
      setSelectedDistrict(null);
      setSelectedWard(null);
      return;
    }

    const province = provinces.find(
      (p) => p.code === parseInt(provinceCode, 10),
    );
    setSelectedProvince(province);
    setSelectedDistrict(null);
    setSelectedWard(null);
    setDistricts([]);
    setWards([]);
    setIsManualDistrict(false);
    setIsManualWard(false);
    setManualDistrict("");
    setManualWard("");
    setLocationNotice("");

    try {
      const data = await provinceAPI.getDistrictsByProvince(provinceCode);
      const loadedDistricts = data?.districts || [];
      setDistricts(loadedDistricts);
      if (loadedDistricts.length === 0) {
        setIsManualDistrict(true);
        setIsManualWard(true);
        setLocationNotice(
          "Không thể tải danh sách quận/huyện tự động — vui lòng nhập tay bên dưới.",
        );
      }
    } catch (error) {
      console.error("Error fetching districts:", error);
      setIsManualDistrict(true);
      setIsManualWard(true);
      setLocationNotice(
        "Dịch vụ địa giới hành chính tạm gián đoạn — bạn có thể nhập tay quận/huyện và phường/xã.",
      );
    }
  };

  const handleDistrictChange = async (e) => {
    const districtCode = e.target.value;
    if (!districtCode) {
      setSelectedDistrict(null);
      setWards([]);
      setSelectedWard(null);
      return;
    }

    const district = districts.find(
      (d) => d.code === parseInt(districtCode, 10),
    );
    setSelectedDistrict(district);
    setSelectedWard(null);
    setWards([]);
    setIsManualWard(false);
    setManualWard("");

    try {
      const data = await provinceAPI.getWardsByDistrict(districtCode);
      const loadedWards = data?.wards || [];
      setWards(loadedWards);
      if (loadedWards.length === 0) {
        setIsManualWard(true);
        setLocationNotice(
          "Không thể tải danh sách phường/xã tự động — vui lòng nhập tay bên dưới.",
        );
      }
    } catch (error) {
      console.error("Error fetching wards:", error);
      setIsManualWard(true);
      setLocationNotice(
        "Không thể tải danh sách phường/xã tự động — bạn có thể nhập tay bên dưới.",
      );
    }
  };

  const handleWardChange = (e) => {
    const wardCode = e.target.value;
    if (!wardCode) {
      setSelectedWard(null);
      return;
    }

    const ward = wards.find((w) => w.code === parseInt(wardCode, 10));
    setSelectedWard(ward);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate client-side fields: name, email, phone
    const nameErr = getFieldErrorMessage("name", formData.name);
    const emailErr = getFieldErrorMessage("email", formData.email);
    const phoneErr = getFieldErrorMessage("phone", addressData.phoneNumber);
    const receiverErr = getFieldErrorMessage("name", addressData.receiverName);

    setErrors({ name: nameErr, email: emailErr, phone: phoneErr });

    if (nameErr) {
      toast.error(nameErr);
      return;
    }

    if (emailErr) {
      toast.error(emailErr);
      return;
    }

    if (phoneErr) {
      toast.error(phoneErr);
      return;
    }

    if (receiverErr) {
      toast.error(receiverErr);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }

    const resolvedDistrict = isManualDistrict
      ? manualDistrict.trim()
      : selectedDistrict?.name;
    const resolvedWard = isManualWard ? manualWard.trim() : selectedWard?.name;

    if (
      !addressData.receiverName ||
      !addressData.phoneNumber ||
      !addressData.fullAddress ||
      !selectedProvince ||
      !resolvedDistrict ||
      !resolvedWard
    ) {
      toast.error("Vui lòng điền đầy đủ thông tin địa chỉ");
      return;
    }

    setIsLoading(true);

    try {
      const fullAddress = [
        addressData.fullAddress.trim(),
        resolvedWard,
        resolvedDistrict,
        selectedProvince?.name,
      ]
        .filter(Boolean)
        .join(", ");

      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        fullAddress,
        phoneNumber: addressData.phoneNumber,
        addressType: addressData.addressType,
      });

      toast.success("Đăng ký thành công! Vui lòng đăng nhập");
      navigate("/login");
    } catch (error) {
      // axios interceptor may reject with response.data directly, so handle both shapes
      const resp = error?.response?.data || error || {};
      const apiErrors =
        resp?.errors || resp?.error || (Array.isArray(resp) ? resp : null);

      let handled = false;
      if (Array.isArray(apiErrors) && apiErrors.length) {
        const emailErrObj = apiErrors.find(
          (it) => it.param === "email" || it.param === "username",
        );
        if (emailErrObj) {
          const msg = emailErrObj.msg || "Email đã tồn tại";
          setErrors((prev) => ({ ...prev, email: msg }));
          toast.error(msg);
          handled = true;
        } else {
          const msg = apiErrors[0].msg || "Đăng ký thất bại";
          toast.error(msg);
          handled = true;
        }
      }

      if (!handled && resp?.message) {
        const msgLower = String(resp.message).toLowerCase();
        if (
          msgLower.includes("email") &&
          (msgLower.includes("exist") ||
            msgLower.includes("already") ||
            msgLower.includes("tồn tại"))
        ) {
          setErrors((prev) => ({ ...prev, email: "Email đã tồn tại" }));
          toast.error("Email đã tồn tại");
          handled = true;
        } else {
          toast.error(resp.message || "Đăng ký thất bại");
          handled = true;
        }
      }

      if (!handled) {
        // if error is a string (some interceptors reject with a string)
        if (typeof error === "string") {
          const s = error.toLowerCase();
          if (
            s.includes("email") &&
            (s.includes("exist") ||
              s.includes("tồn tại") ||
              s.includes("already"))
          ) {
            setErrors((prev) => ({ ...prev, email: "Email đã tồn tại" }));
            toast.error("Email đã tồn tại");
          } else {
            toast.error(error || "Đăng ký thất bại");
          }
        } else {
          toast.error("Đăng ký thất bại");
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="ambient-bg flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-6xl space-y-6">
        <div className="text-center">
          <Link
            to="/"
            className="glass-pill inline-flex items-center gap-2 px-4 py-2 text-[#8B4A24] transition-colors hover:bg-white"
          >
            <Coffee className="h-4 w-4" />
            <span className="font-display text-sm font-bold text-[#1C1410]">
              CoffeeBot
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Account Card */}
          <div className="glass-panel-strong rounded-3xl p-6 sm:p-8">
            <div className="mb-7 text-center">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#1C1410]">
                Đăng ký
              </h1>
              <p className="mt-2 text-sm text-[#5C4D43]">
                Tạo tài khoản mới để mua sắm nhanh hơn
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <Input
                  label="Họ và tên"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[#A63A2B]" role="alert">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <Input
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-[#A63A2B]" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              <Input
                label="Mật khẩu"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <Input
                label="Xác nhận mật khẩu"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />

              <Button
                type="submit"
                variant="primary"
                className="w-full py-3 text-sm font-semibold"
                isLoading={isLoading || authLoading}
                disabled={isLoading || authLoading}
              >
                Đăng ký tài khoản
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-[#5C4D43]">
              Đã có tài khoản?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#8B4A24] hover:underline"
              >
                Đăng nhập
              </Link>
            </p>
          </div>

          {/* Default Address Card */}
          <div className="glass-card rounded-3xl p-6 sm:p-8">
            <div className="mb-7 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B4A24]/[0.1] text-[#8B4A24]">
                <MapPin className="h-5 w-5" />
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#1C1410]">
                Địa chỉ giao hàng
              </h2>
              <p className="mt-1.5 text-sm text-[#5C4D43]">
                Lưu làm địa chỉ mặc định khi đặt hàng
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Input
                  label="Tên người nhận"
                  type="text"
                  name="receiverName"
                  value={addressData.receiverName}
                  onChange={handleAddressChange}
                  placeholder={formData.name || "Nhập tên người nhận"}
                  required
                />
                {errors.receiverName && (
                  <p className="mt-1 text-xs text-[#A63A2B]" role="alert">
                    {errors.receiverName}
                  </p>
                )}
              </div>

              <div>
                <Input
                  label="Số điện thoại"
                  type="tel"
                  name="phoneNumber"
                  value={addressData.phoneNumber}
                  onChange={handleAddressChange}
                  className="tabular-nums"
                  required
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-[#A63A2B]" role="alert">
                    {errors.phone}
                  </p>
                )}
              </div>

              <Input
                label="Địa chỉ chi tiết"
                type="text"
                name="fullAddress"
                value={addressData.fullAddress}
                onChange={handleAddressChange}
                placeholder="Số nhà, tên đường..."
                required
              />

              {locationNotice && (
                <div className="rounded-2xl border border-[#C89252]/40 bg-[#F3E5D0]/70 px-3.5 py-2.5 text-xs text-[#6E3818]">
                  {locationNotice}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1410]">
                    Tỉnh / Thành <span className="text-[#A63A2B]">*</span>
                  </label>
                  <select
                    value={selectedProvince?.code || ""}
                    onChange={handleProvinceChange}
                    required
                    className="glass-select w-full px-3 text-xs sm:text-sm"
                  >
                    <option value="">Chọn tỉnh</option>
                    {provinces.map((province) => (
                      <option key={province.code} value={province.code}>
                        {province.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1410]">
                    Quận / Huyện <span className="text-[#A63A2B]">*</span>
                  </label>
                  {isManualDistrict ? (
                    <input
                      type="text"
                      value={manualDistrict}
                      onChange={(e) => setManualDistrict(e.target.value)}
                      disabled={!selectedProvince}
                      required
                      placeholder="Nhập quận/huyện"
                      className="glass-input w-full px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    />
                  ) : (
                    <select
                      value={selectedDistrict?.code || ""}
                      onChange={handleDistrictChange}
                      disabled={!selectedProvince}
                      required
                      className="glass-select w-full px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      <option value="">Chọn quận</option>
                      {districts.map((district) => (
                        <option key={district.code} value={district.code}>
                          {district.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#1C1410]">
                    Phường / Xã <span className="text-[#A63A2B]">*</span>
                  </label>
                  {isManualWard ? (
                    <input
                      type="text"
                      value={manualWard}
                      onChange={(e) => setManualWard(e.target.value)}
                      disabled={!selectedProvince}
                      required
                      placeholder="Nhập phường/xã"
                      className="glass-input w-full px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    />
                  ) : (
                    <select
                      value={selectedWard?.code || ""}
                      onChange={handleWardChange}
                      disabled={!selectedDistrict}
                      required
                      className="glass-select w-full px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      <option value="">Chọn phường</option>
                      {wards.map((ward) => (
                        <option key={ward.code} value={ward.code}>
                          {ward.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-[#1C1410]">
                  Loại địa chỉ <span className="text-[#A63A2B]">*</span>
                </label>
                <div className="flex gap-3">
                  <label
                    className={`flex flex-1 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all ${
                      addressData.addressType === "home"
                        ? "border-[#8B4A24] bg-[#8B4A24]/[0.07] text-[#1C1410]"
                        : "border-[#1C1410]/[0.1] bg-white/80 text-[#5C4D43]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="addressType"
                      value="home"
                      checked={addressData.addressType === "home"}
                      onChange={handleAddressChange}
                      className="h-4 w-4 accent-[#8B4A24]"
                    />
                    <span>Nhà riêng</span>
                  </label>
                  <label
                    className={`flex flex-1 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all ${
                      addressData.addressType === "office"
                        ? "border-[#8B4A24] bg-[#8B4A24]/[0.07] text-[#1C1410]"
                        : "border-[#1C1410]/[0.1] bg-white/80 text-[#5C4D43]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="addressType"
                      value="office"
                      checked={addressData.addressType === "office"}
                      onChange={handleAddressChange}
                      className="h-4 w-4 accent-[#8B4A24]"
                    />
                    <span>Văn phòng</span>
                  </label>
                </div>
              </div>

              <div className="glass-surface rounded-2xl p-3.5 text-xs leading-relaxed text-[#5C4D43]">
                Địa chỉ này sẽ được lưu làm địa chỉ giao hàng mặc định cho các
                đơn hàng tiếp theo.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
