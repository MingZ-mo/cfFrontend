import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle,
  CreditCard,
  MapPin,
  Banknote,
  Tag,
} from "lucide-react";
import useCartStore from "../../stores/useCartStore";
import useAuthStore from "../../stores/useAuthStore";
import useToastStore from "../../stores/useToastStore";
import { couponAPI, orderAPI, paymentAPI, addressAPI } from "../../services";
import provinceAPI from "../../services/provinceAPI";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { formatCurrency } from "../../utils/formatDate";
import {
  handleProductImageError,
  resolveProductImageSrc,
} from "../../utils/productImage";

const PAYMENT_METHOD_CONFIG = {
  COD: {
    title: "Thanh toán khi nhận hàng (COD)",
    description:
      "Tạo đơn hàng và xử lý giao hàng theo hình thức thanh toán khi nhận.",
  },
  VNPAY: {
    title: "Thanh toán qua VNPay",
    description:
      "Tạo đơn chờ thanh toán và chuyển bạn sang cổng VNPay để hoàn tất giao dịch.",
  },
};

const DEFAULT_PAYMENT_METHODS = [
  { code: "COD", name: "Tiền mặt", enabled: true },
  { code: "VNPAY", name: "VNPay", enabled: false },
];

const unwrapResponseData = (response) =>
  response?.data?.data || response?.data || response;
const unwrapListData = (response) => {
  const data = unwrapResponseData(response);
  return Array.isArray(data) ? data : [];
};

const VIETNAM_PHONE_REGEX = /^(0[35789])[0-9]{8}$/;
const normalizePhoneNumber = (value) =>
  String(value || "")
    .replace(/[\s.-]+/g, "")
    .trim();

const getPhoneValidationError = (phoneValue) => {
  const normalized = normalizePhoneNumber(phoneValue);
  if (!normalized) {
    return "Vui lòng nhập số điện thoại";
  }
  if (!VIETNAM_PHONE_REGEX.test(normalized)) {
    return "Số điện thoại không hợp lệ (gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09)";
  }
  return "";
};

const CheckoutPage = () => {
  const navigate = useNavigate();
  const toastSuccess = useToastStore((state) => state.success);
  const toastError = useToastStore((state) => state.error);
  const { items, fetchCart } = useCartStore();
  const { user } = useAuthStore();

  // Lấy danh sách id được tick từ Cart
  const selectedItems = (() => {
    try {
      const raw = JSON.parse(
        sessionStorage.getItem("checkout_selected_ids") || "[]",
      );
      const selectedSet = new Set(Array.isArray(raw) ? raw.map(Number) : []);
      if (selectedSet.size === 0) return items || [];
      return (items || []).filter((item) => selectedSet.has(Number(item.id)));
    } catch {
      return items || [];
    }
  })();

  const selectedTotalPrice = selectedItems.reduce(
    (sum, item) => sum + (item.unitPrice || 0) * (item.quantity || 0),
    0,
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [paymentMethods, setPaymentMethods] = useState(DEFAULT_PAYMENT_METHODS);

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [availableCoupons, setAvailableCoupons] = useState([]);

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
  const [locationFallbackNotice, setLocationFallbackNotice] = useState("");

  useDocumentTitle("Thanh toán");

  // Address management states
  const [addressMode, setAddressMode] = useState("new"); // "existing" or "new"
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [newAddressType, setNewAddressType] = useState("home"); // "home" or "office"

  const [formData, setFormData] = useState({
    fullName: user?.name || "",
    phoneNumber: user?.phoneNumber || "",
    email: user?.email || "",
    shipAddress: "",
    note: "",
    paymentMethod: "COD",
  });
  const [phoneError, setPhoneError] = useState("");

  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        const data = await provinceAPI.getAllProvinces();
        setProvinces(data);
      } catch (error) {
        console.error("Error fetching provinces:", error);
        toastError("Không thể tải danh sách tỉnh thành");
      }
    };

    const fetchSavedAddresses = async () => {
      setIsLoadingAddresses(true);
      try {
        const response = await addressAPI.getMyAddresses();
        const addresses = unwrapListData(response);
        setSavedAddresses(addresses);

        // Nếu có địa chỉ lưu, mặc định chọn mode "existing" và địa chỉ đầu tiên
        if (Array.isArray(addresses) && addresses.length > 0) {
          setAddressMode("existing");
          setSelectedAddressId(addresses[0].id);
        } else {
          setAddressMode("new");
        }
      } catch (error) {
        console.error("Error fetching addresses:", error);
        // Không hiển thị lỗi, CHỈ cho phép dùng "thêm mới"
        setSavedAddresses([]);
        setAddressMode("new");
      } finally {
        setIsLoadingAddresses(false);
      }
    };

    fetchProvinces();
    fetchSavedAddresses();
  }, [toastError]);

  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        const response = await couponAPI.getAllCoupons();
        const coupons =
          response?.data?.coupons || response?.data?.data?.coupons || [];
        setAvailableCoupons(Array.isArray(coupons) ? coupons : []);
      } catch (error) {
        console.error("Error fetching coupons:", error);
      }
    };

    fetchCoupons();
  }, []);

  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        const response = await paymentAPI.getPaymentMethods();
        const methods = response?.data || [];
        const enabledCodes = new Set(methods.map((method) => method.code));

        setPaymentMethods(
          DEFAULT_PAYMENT_METHODS.map((method) => ({
            ...method,
            enabled:
              method.code === "COD" ? true : enabledCodes.has(method.code),
          })),
        );
      } catch (error) {
        console.error("Error fetching payment methods:", error);
        setPaymentMethods(DEFAULT_PAYMENT_METHODS);
      }
    };

    fetchPaymentMethods();
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    if (!items || items.length === 0) {
      navigate("/cart");
    }
  }, [items, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "phoneNumber" && phoneError) {
      setPhoneError(getPhoneValidationError(value));
    }
  };

  const handlePhoneBlur = () => {
    setPhoneError(getPhoneValidationError(formData.phoneNumber));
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
    setLocationFallbackNotice("");

    try {
      const data = await provinceAPI.getDistrictsByProvince(provinceCode);
      const loadedDistricts = data?.districts || [];
      setDistricts(loadedDistricts);
      if (loadedDistricts.length === 0) {
        setIsManualDistrict(true);
        setIsManualWard(true);
        setLocationFallbackNotice(
          "Không tìm thấy dữ liệu Quận/Huyện tự động. Vui lòng nhập tay bên dưới.",
        );
      }
    } catch (error) {
      console.error("Error fetching districts:", error);
      setIsManualDistrict(true);
      setIsManualWard(true);
      setLocationFallbackNotice(
        "Dịch vụ địa giới hành chính tạm thời gián đoạn — bạn có thể nhập tay Quận/Huyện và Phường/Xã.",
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
        setLocationFallbackNotice(
          "Không thể tải danh sách Phường/Xã tự động — bạn có thể nhập tay bên dưới.",
        );
      }
    } catch (error) {
      console.error("Error fetching wards:", error);
      setIsManualWard(true);
      setLocationFallbackNotice(
        "Không thể tải danh sách Phường/Xã tự động — bạn có thể nhập tay bên dưới.",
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

  const handleApplyCoupon = async () => {
    const normalizedCode = couponCode.trim().toUpperCase();
    if (!normalizedCode) {
      toastError("Vui lòng nhập mã giảm giá");
      return;
    }

    setIsValidatingCoupon(true);

    try {
      const response = await couponAPI.validateCoupon(normalizedCode);
      const verified = response?.data || response;
      const couponId = verified?.couponId || verified?.id;
      const discountPercent = Number(verified?.discountPercent || 0);

      if (!couponId || discountPercent <= 0) {
        toastError("Mã giảm giá không hợp lệ hoặc đã hết hạn");
        return;
      }

      const matchedCoupon = {
        id: couponId,
        code: verified.code || normalizedCode,
        discountPercent,
      };
      const discount = Math.min(
        selectedTotalPrice,
        Math.round((selectedTotalPrice * discountPercent) / 100),
      );

      setAppliedCoupon(matchedCoupon);
      setDiscountAmount(discount);
      toastSuccess(`Áp dụng mã giảm giá ${discountPercent}% thành công!`);
    } catch (error) {
      const fallbackCoupon = availableCoupons.find(
        (coupon) => String(coupon.code || "").toUpperCase() === normalizedCode,
      );
      if (!fallbackCoupon || error?.message) {
        toastError(error?.message || "Mã giảm giá không hợp lệ hoặc đã hết hạn");
        return;
      }
      const discount = Math.min(
        selectedTotalPrice,
        Math.round(
          (selectedTotalPrice * Number(fallbackCoupon.discountPercent || 0)) /
            100,
        ),
      );
      setAppliedCoupon(fallbackCoupon);
      setDiscountAmount(discount);
      toastSuccess(
        `Áp dụng mã giảm giá ${fallbackCoupon.discountPercent}% thành công!`,
      );
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode("");
    setAppliedCoupon(null);
    setDiscountAmount(0);
    toastSuccess("Đã xóa mã giảm giá");
  };

  const finalPrice = Math.max(
    0,
    Math.round(selectedTotalPrice - discountAmount),
  );
  const selectedPaymentConfig =
    PAYMENT_METHOD_CONFIG[formData.paymentMethod] || PAYMENT_METHOD_CONFIG.COD;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    // Validate họ tên & SĐT Việt Nam
    const trimmedFullName = String(formData.fullName || "").trim();
    const normalizedPhone = normalizePhoneNumber(formData.phoneNumber);
    const nextPhoneError = getPhoneValidationError(normalizedPhone);
    if (nextPhoneError) {
      setPhoneError(nextPhoneError);
    }

    if (!trimmedFullName) {
      toastError("Vui lòng nhập họ và tên người nhận");
      return;
    }

    if (nextPhoneError) {
      toastError(nextPhoneError);
      return;
    }

    // Validate địa chỉ
    if (addressMode === "existing") {
      const selectedAddress = savedAddresses.find(
        (address) => Number(address.id) === Number(selectedAddressId),
      );
      if (!selectedAddressId || !selectedAddress) {
        toastError("Vui lòng chọn địa chỉ giao hàng");
        return;
      }
    } else if (addressMode === "new") {
      const resolvedDistrict = isManualDistrict
        ? manualDistrict.trim()
        : selectedDistrict?.name;
      const resolvedWard = isManualWard
        ? manualWard.trim()
        : selectedWard?.name;

      if (
        !String(formData.shipAddress || "").trim() ||
        !selectedProvince ||
        !resolvedDistrict ||
        !resolvedWard
      ) {
        toastError("Vui lòng điền đầy đủ thông tin địa chỉ mới");
        return;
      }
    }

    if (
      !items ||
      items.length === 0 ||
      !selectedItems ||
      selectedItems.length === 0
    ) {
      toastError("Giỏ hàng trống hoặc chưa có sản phẩm nào được chọn");
      return;
    }

    const inactiveOrOutOfStock = selectedItems.find(
      (item) =>
        Number(item.isActive) === 0 ||
        Number(item.stockQuantity ?? 0) < Number(item.quantity || 1),
    );
    if (inactiveOrOutOfStock) {
      toastError(
        `Sản phẩm "${inactiveOrOutOfStock.productName || inactiveOrOutOfStock.name}" đã hết hàng hoặc ngừng kinh doanh`,
      );
      return;
    }

    setIsSubmitting(true);
    let createdOrderId = null;

    try {
      const orderData = {
        cartItems: selectedItems.map((item) => ({
          cartItemId: item.id || item.cartItemId,
          productId: item.productId || item.product_id,
          variantId: item.variantId || null,
          quantity: item.quantity,
        })),
        couponId: appliedCoupon?.id || null,
        paymentMethodCode: formData.paymentMethod,
      };

      // Thêm thông tin địa chỉ tùy theo mode
      if (addressMode === "existing") {
        orderData.addressId = selectedAddressId;
      } else if (addressMode === "new") {
        const resolvedDistrictName = isManualDistrict
          ? manualDistrict.trim()
          : selectedDistrict?.name;
        const resolvedWardName = isManualWard
          ? manualWard.trim()
          : selectedWard?.name;

        const fullAddress = [
          formData.shipAddress.trim(),
          resolvedWardName,
          resolvedDistrictName,
          selectedProvince?.name,
        ]
          .filter(Boolean)
          .join(", ");

        orderData.newAddress = {
          receiverName: trimmedFullName,
          phoneNumber: normalizedPhone,
          fullAddress: fullAddress,
          addressType: newAddressType,
          isDefault: false,
        };
      }

      const response = await orderAPI.createOrder(orderData);
      const createdOrder = unwrapResponseData(response);

      createdOrderId = createdOrder?.id || createdOrder?.orderId || null;
      if (!createdOrderId) {
        throw new Error("Không thể lấy mã đơn hàng sau khi tạo đơn");
      }

      if (formData.paymentMethod === "VNPAY") {
        const paymentData = createdOrder?.payment || null;
        if (!paymentData?.paymentUrl) {
          throw new Error("Không nhận được đường dẫn thanh toán VNPay");
        }

        toastSuccess("Đơn hàng đã được tạo. Đang chuyển sang VNPay...");
        window.location.assign(paymentData.paymentUrl);
        return;
      }

      setOrderId(createdOrderId);
      setOrderSuccess(true);
      await fetchCart();

      toastSuccess("Đặt hàng thành công!");

      setTimeout(() => {
        navigate("/profile/orders");
      }, 3000);
    } catch (error) {
      console.error("Lỗi khi đặt hàng:", error);
      toastError(
        error?.message ||
          error?.errors?.[0]?.message ||
          (createdOrderId
            ? `Đơn hàng #${createdOrderId} đã tạo nhưng chưa hoàn tất xử lý.`
            : null) ||
          "Không thể đặt hàng. Vui lòng thử lại",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (orderSuccess) {
    return (
      <div className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-md">
          <div className="glass-panel-strong animate-fade-up rounded-3xl p-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#2F6B48]/12 text-[#2F6B48]">
              <CheckCircle className="h-9 w-9" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-[#1C1410]">
              Đặt hàng thành công
            </h1>
            <p className="mt-2 text-sm text-[#5C4D43]">
              Cảm ơn bạn đã đặt hàng tại CoffeeBot.
            </p>
            {orderId && (
              <p className="mt-3 text-xs font-medium text-[#8C7A6B]">
                Mã đơn hàng:{" "}
                <span className="font-bold tabular-nums text-[#8B4A24]">
                  #{orderId}
                </span>
              </p>
            )}
            <p className="mt-4 text-xs leading-relaxed text-[#5C4D43]">
              Hệ thống sẽ chuyển sang trang đơn hàng của bạn trong giây lát.
            </p>
            <button
              type="button"
              onClick={() => navigate("/profile/orders")}
              className="glass-button mt-6 w-full py-3 text-sm font-semibold text-[#FAF7F2]"
            >
              Xem đơn hàng
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16 pt-2 md:pb-24 md:pt-4">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-3 border-b border-[#1C1410]/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
              Hoàn tất đơn hàng
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
              Thanh toán
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5C4D43]">
            <span className="glass-pill px-3 py-1 text-[#8B4A24]">
              01 Thông tin giao hàng
            </span>
            <span className="glass-pill px-3 py-1 text-[#8B4A24]">
              02 Ưu đãi &amp; Thanh toán
            </span>
            <span className="glass-pill px-3 py-1 text-[#8B4A24]">
              03 Xác nhận
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Columns: Step 1 & Step 2 */}
            <div className="space-y-6 lg:col-span-8">
              {/* Step 1: Shipping Details */}
              <section className="glass-card rounded-3xl p-5 sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#8B4A24]/[0.1] text-[#8B4A24]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C7A6B]">
                      Bước 01
                    </span>
                    <h2 className="font-display text-xl font-bold text-[#1C1410]">
                      Thông tin &amp; địa chỉ giao hàng
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input
                    label="Họ và tên"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    required
                  />
                  <Input
                    label="Số điện thoại"
                    name="phoneNumber"
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    onBlur={handlePhoneBlur}
                    error={phoneError}
                    placeholder="VD: 0901234567"
                    className="tabular-nums"
                    required
                  />
                  <div className="md:col-span-2">
                    <Input
                      label="Email (tùy chọn)"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                {/* Address Mode Selection */}
                <div className="mt-6 border-t border-[#1C1410]/[0.08] pt-6">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#5C4D43]">
                    Chọn địa chỉ nhận hàng
                  </p>

                  {isLoadingAddresses ? (
                    <p className="mb-4 text-xs text-[#8C7A6B]">
                      Đang tải địa chỉ đã lưu...
                    </p>
                  ) : null}

                  <div className="mb-5 flex flex-col gap-3 sm:flex-row">
                    {savedAddresses.length > 0 && (
                      <label
                        className={`flex flex-1 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition-all ${
                          addressMode === "existing"
                            ? "border-[#8B4A24] bg-[#8B4A24]/[0.07] text-[#1C1410]"
                            : "border-[#1C1410]/[0.1] bg-white/80 text-[#5C4D43] hover:bg-white"
                        }`}
                      >
                        <input
                          type="radio"
                          value="existing"
                          checked={addressMode === "existing"}
                          onChange={(e) => setAddressMode(e.target.value)}
                          className="h-4 w-4 accent-[#8B4A24]"
                        />
                        <span>
                          Địa chỉ đã lưu ({savedAddresses.length})
                        </span>
                      </label>
                    )}

                    <label
                      className={`flex flex-1 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition-all ${
                        addressMode === "new"
                          ? "border-[#8B4A24] bg-[#8B4A24]/[0.07] text-[#1C1410]"
                          : "border-[#1C1410]/[0.1] bg-white/80 text-[#5C4D43] hover:bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        value="new"
                        checked={addressMode === "new"}
                        onChange={(e) => setAddressMode(e.target.value)}
                        className="h-4 w-4 accent-[#8B4A24]"
                      />
                      <span>Nhập địa chỉ mới</span>
                    </label>
                  </div>

                  {/* Saved addresses */}
                  {addressMode === "existing" && savedAddresses.length > 0 && (
                    <div className="mb-6 space-y-3">
                      {savedAddresses.map((addr) => {
                        const isChecked =
                          Number(selectedAddressId) === Number(addr.id);
                        return (
                          <label
                            key={addr.id}
                            className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-all ${
                              isChecked
                                ? "border-[#8B4A24] bg-[#8B4A24]/[0.06] ring-1 ring-[#8B4A24]/20"
                                : "border-[#1C1410]/[0.09] bg-white/80 hover:bg-white"
                            }`}
                          >
                            <input
                              type="radio"
                              value={addr.id}
                              checked={isChecked}
                              onChange={(e) =>
                                setSelectedAddressId(
                                  parseInt(e.target.value, 10),
                                )
                              }
                              className="mt-1 h-4 w-4 accent-[#8B4A24]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-[#1C1410]">
                                  {addr.receiverName}
                                </p>
                                <span className="rounded-full bg-[#F3E5D0] px-2.5 py-0.5 text-[11px] font-semibold text-[#8B4A24]">
                                  {addr.addressType === "home"
                                    ? "Nhà riêng"
                                    : "Văn phòng"}
                                </span>
                                {addr.isDefault && (
                                  <span className="rounded-full bg-[#2F6B48]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#2F6B48]">
                                    Mặc định
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs font-medium tabular-nums text-[#5C4D43]">
                                {addr.phoneNumber}
                              </p>
                              <p className="mt-1 text-sm text-[#5C4D43]">
                                {addr.fullAddress}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {/* New address form */}
                  {addressMode === "new" && (
                    <div className="space-y-4">
                      <Input
                        label="Địa chỉ chi tiết (Số nhà, tên đường)"
                        name="shipAddress"
                        value={formData.shipAddress}
                        onChange={handleInputChange}
                        placeholder="VD: 123 Nguyễn Huệ..."
                      />

                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-[#1C1410]">
                          Tỉnh / Thành phố{" "}
                          <span className="text-[#A63A2B]">*</span>
                        </label>
                        <select
                          value={selectedProvince?.code || ""}
                          onChange={handleProvinceChange}
                          className="glass-select w-full"
                        >
                          <option value="">Chọn tỉnh/thành phố</option>
                          {provinces.map((province) => (
                            <option key={province.code} value={province.code}>
                              {province.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {locationFallbackNotice && (
                        <div className="rounded-2xl border border-[#C89252]/40 bg-[#F3E5D0]/70 px-4 py-3 text-xs text-[#6E3818]">
                          {locationFallbackNotice}
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <label className="block text-sm font-medium text-[#1C1410]">
                              Quận / Huyện{" "}
                              <span className="text-[#A63A2B]">*</span>
                            </label>
                            {districts.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextManual = !isManualDistrict;
                                  setIsManualDistrict(nextManual);
                                  if (nextManual) {
                                    setIsManualWard(true);
                                  } else {
                                    setManualDistrict("");
                                    setManualWard("");
                                  }
                                }}
                                className="text-xs font-semibold text-[#8B4A24] hover:underline"
                              >
                                {isManualDistrict
                                  ? "Chọn từ danh sách"
                                  : "Nhập tay"}
                              </button>
                            )}
                          </div>
                          {isManualDistrict ? (
                            <input
                              type="text"
                              value={manualDistrict}
                              onChange={(e) =>
                                setManualDistrict(e.target.value)
                              }
                              disabled={!selectedProvince}
                              placeholder="Nhập Quận / Huyện (VD: Quận 1)"
                              className="glass-input w-full disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          ) : (
                            <select
                              value={selectedDistrict?.code || ""}
                              onChange={handleDistrictChange}
                              disabled={!selectedProvince}
                              className="glass-select w-full disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <option value="">Chọn quận/huyện</option>
                              {districts.map((district) => (
                                <option
                                  key={district.code}
                                  value={district.code}
                                >
                                  {district.name}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <label className="block text-sm font-medium text-[#1C1410]">
                              Phường / Xã{" "}
                              <span className="text-[#A63A2B]">*</span>
                            </label>
                            {!isManualDistrict && wards.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIsManualWard((prev) => !prev);
                                  setManualWard("");
                                }}
                                className="text-xs font-semibold text-[#8B4A24] hover:underline"
                              >
                                {isManualWard ? "Chọn từ danh sách" : "Nhập tay"}
                              </button>
                            )}
                          </div>
                          {isManualWard ? (
                            <input
                              type="text"
                              value={manualWard}
                              onChange={(e) => setManualWard(e.target.value)}
                              disabled={!selectedProvince}
                              placeholder="Nhập Phường / Xã (VD: Bến Nghé)"
                              className="glass-input w-full disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          ) : (
                            <select
                              value={selectedWard?.code || ""}
                              onChange={handleWardChange}
                              disabled={!selectedDistrict}
                              className="glass-select w-full disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <option value="">Chọn phường/xã</option>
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
                        <label className="mb-2 block text-sm font-medium text-[#1C1410]">
                          Loại địa chỉ{" "}
                          <span className="text-[#A63A2B]">*</span>
                        </label>
                        <div className="flex gap-3">
                          <label
                            className={`flex flex-1 cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                              newAddressType === "home"
                                ? "border-[#8B4A24] bg-[#8B4A24]/[0.07] text-[#1C1410]"
                                : "border-[#1C1410]/[0.1] bg-white/80 text-[#5C4D43]"
                            }`}
                          >
                            <input
                              type="radio"
                              value="home"
                              checked={newAddressType === "home"}
                              onChange={(e) =>
                                setNewAddressType(e.target.value)
                              }
                              className="h-4 w-4 accent-[#8B4A24]"
                            />
                            <span>Nhà riêng</span>
                          </label>
                          <label
                            className={`flex flex-1 cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                              newAddressType === "office"
                                ? "border-[#8B4A24] bg-[#8B4A24]/[0.07] text-[#1C1410]"
                                : "border-[#1C1410]/[0.1] bg-white/80 text-[#5C4D43]"
                            }`}
                          >
                            <input
                              type="radio"
                              value="office"
                              checked={newAddressType === "office"}
                              onChange={(e) =>
                                setNewAddressType(e.target.value)
                              }
                              className="h-4 w-4 accent-[#8B4A24]"
                            />
                            <span>Văn phòng</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Note */}
                <div className="mt-5">
                  <label className="mb-1.5 block text-sm font-medium text-[#1C1410]">
                    Ghi chú đơn hàng (tùy chọn)
                  </label>
                  <textarea
                    name="note"
                    value={formData.note}
                    onChange={handleInputChange}
                    rows="3"
                    className="glass-textarea w-full"
                    placeholder="Ví dụ: giao giờ hành chính, yêu cầu mức xay đặc biệt..."
                  />
                </div>
              </section>

              {/* Step 2: Payment Method */}
              <section className="glass-card rounded-3xl p-5 sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#8B4A24]/[0.1] text-[#8B4A24]">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C7A6B]">
                      Bước 02
                    </span>
                    <h2 className="font-display text-xl font-bold text-[#1C1410]">
                      Phương thức thanh toán
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {paymentMethods.map((method) => {
                    const config =
                      PAYMENT_METHOD_CONFIG[method.code] ||
                      PAYMENT_METHOD_CONFIG.COD;
                    const isSelected = formData.paymentMethod === method.code;
                    const MethodIcon =
                      method.code === "VNPAY" ? CreditCard : Banknote;

                    return (
                      <label
                        key={method.code}
                        className={`flex items-start gap-3.5 rounded-2xl border p-4 transition-all ${
                          !method.enabled
                            ? "cursor-not-allowed border-[#1C1410]/[0.06] bg-white/45 opacity-55"
                            : isSelected
                              ? "cursor-pointer border-[#8B4A24] bg-[#8B4A24]/[0.07] ring-1 ring-[#8B4A24]/20"
                              : "cursor-pointer border-[#1C1410]/[0.1] bg-white/80 hover:bg-white"
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.code}
                          checked={isSelected}
                          onChange={handleInputChange}
                          disabled={!method.enabled}
                          className="mt-1 h-4 w-4 accent-[#8B4A24]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <MethodIcon className="h-4 w-4 text-[#8B4A24]" />
                            <p className="text-sm font-semibold text-[#1C1410]">
                              {config.title}
                            </p>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#5C4D43]">
                            {config.description}
                          </p>
                          {!method.enabled && method.code === "VNPAY" && (
                            <p className="mt-1.5 text-[11px] font-medium text-[#B07322]">
                              VNPay chưa sẵn sàng vì server chưa cấu hình
                              VNPAY_*.
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>

                <p className="mt-4 text-xs text-[#8C7A6B]">
                  {selectedPaymentConfig.description}
                </p>
              </section>
            </div>

            {/* Right Column: Step 3 Sticky Summary & Coupon */}
            <div className="lg:col-span-4">
              <div className="glass-panel-strong rounded-3xl p-6 lg:sticky lg:top-28">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C7A6B]">
                  Bước 03
                </span>
                <h2 className="mt-1 font-display text-xl font-bold text-[#1C1410]">
                  Đơn hàng của bạn
                </h2>

                {/* Items Preview */}
                <div className="scrollbar-thin mt-5 max-h-60 space-y-3 overflow-y-auto pr-1">
                  {selectedItems.length === 0 ? (
                    <p className="text-sm text-[#B07322]">
                      Chưa có sản phẩm nào được chọn
                    </p>
                  ) : (
                    selectedItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 rounded-2xl border border-[#1C1410]/[0.06] bg-white/70 p-2.5"
                      >
                        <img
                          src={resolveProductImageSrc(
                            item.imageUrl || item.image_url,
                          )}
                          alt={item.name}
                          onError={handleProductImageError}
                          className="h-14 w-14 shrink-0 rounded-xl bg-[#F2EAE0] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-semibold text-[#1C1410] sm:text-sm">
                            {item.name || item.productName}
                          </p>
                          {item.variantName && (
                            <p className="mt-0.5 text-[11px] font-medium text-[#8B4A24]">
                              {item.variantName}
                            </p>
                          )}
                          <p className="mt-1 text-xs tabular-nums text-[#5C4D43]">
                            {item.quantity} × {formatCurrency(item.unitPrice)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Coupon Section */}
                <div className="mt-5 border-t border-[#1C1410]/[0.08] pt-5">
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C4D43]">
                    <Tag className="h-3.5 w-3.5 text-[#8B4A24]" />
                    <span>Mã giảm giá</span>
                  </label>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-2xl border border-[#2F6B48]/25 bg-[#2F6B48]/[0.08] px-4 py-3">
                      <div>
                        <p className="text-sm font-bold text-[#2F6B48]">
                          {appliedCoupon.code}
                        </p>
                        <p className="text-xs text-[#2F6B48]">
                          Giảm {appliedCoupon.discountPercent}%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="text-xs font-semibold text-[#A63A2B] hover:underline"
                      >
                        Xóa
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.trim())}
                        placeholder="Nhập mã ưu đãi"
                        className="glass-input min-w-0 flex-1 uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={isValidatingCoupon}
                        className="shrink-0 rounded-xl border border-[#8B4A24]/25 bg-white/85 px-4 py-2.5 text-xs font-semibold text-[#8B4A24] transition-colors hover:bg-[#8B4A24] hover:text-[#FAF7F2] disabled:opacity-50"
                      >
                        {isValidatingCoupon ? "Kiểm tra..." : "Áp dụng"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Price Breakdown */}
                <div className="mt-5 space-y-2.5 border-t border-[#1C1410]/[0.08] pt-5 text-sm">
                  <div className="flex justify-between text-[#5C4D43]">
                    <span>Tạm tính ({selectedItems.length} sản phẩm)</span>
                    <span className="font-medium tabular-nums text-[#1C1410]">
                      {formatCurrency(selectedTotalPrice)}
                    </span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between font-medium text-[#2F6B48]">
                      <span>Giảm giá ({appliedCoupon.discountPercent}%)</span>
                      <span className="tabular-nums">
                        -{formatCurrency(discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5C4D43]">
                    <span>Phí vận chuyển</span>
                    <span className="font-semibold text-[#2F6B48]">
                      Miễn phí
                    </span>
                  </div>
                  <div className="border-t border-[#1C1410]/[0.08] pt-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-base font-bold text-[#1C1410]">
                        Tổng cộng
                      </span>
                      <span className="text-2xl font-bold tracking-tight tabular-nums text-[#8B4A24]">
                        {formatCurrency(finalPrice)}
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="mt-6 w-full py-3.5 text-sm font-semibold"
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? "Đang xử lý..."
                    : formData.paymentMethod === "VNPAY"
                      ? "Tiếp tục đến VNPay"
                      : "Xác nhận đặt hàng"}
                </Button>

                <p className="mt-4 text-center text-xs leading-relaxed text-[#8C7A6B]">
                  Bằng việc đặt hàng, bạn đồng ý với{" "}
                  <Link
                    to="/terms-of-service"
                    className="font-medium text-[#8B4A24] hover:underline"
                  >
                    Điều khoản sử dụng
                  </Link>{" "}
                  của chúng tôi.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutPage;
