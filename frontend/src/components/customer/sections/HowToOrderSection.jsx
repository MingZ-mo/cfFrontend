import { Package, CheckCircle, Truck, Award } from "lucide-react";

const orderSteps = [
  {
    step: "01",
    icon: Package,
    title: "Chọn loại & mức xay",
    desc: "Lựa chọn hạt, khối lượng túi và cỡ xay phù hợp dụng cụ pha của bạn.",
  },
  {
    step: "02",
    icon: CheckCircle,
    title: "Kiểm tra giỏ hàng",
    desc: "Xem lại phân loại, điều chỉnh số lượng và áp dụng mã ưu đãi nếu có.",
  },
  {
    step: "03",
    icon: Truck,
    title: "Thanh toán linh hoạt",
    desc: "Điền địa chỉ giao hàng và chọn thanh toán COD hoặc cổng VNPay.",
  },
  {
    step: "04",
    icon: Award,
    title: "Nhận cà phê tại nhà",
    desc: "Đóng gói kỹ lưỡng và giao tận tay trong khoảng 1 đến 3 ngày.",
  },
];

const shippingHighlights = [
  {
    title: "Miễn phí vận chuyển",
    desc: "Miễn phí giao hàng toàn quốc cho đơn hàng từ 500.000đ.",
  },
  {
    title: "Thời gian giao nhận",
    desc: "Nội thành dự kiến 1–2 ngày, các tỉnh thành khác 2–3 ngày.",
  },
  {
    title: "Hỗ trợ đổi trả trong 7 ngày",
    desc: "Sẵn sàng đổi mới nếu sản phẩm phát sinh lỗi kỹ thuật hay bao bì.",
  },
  {
    title: "Thanh toán an toàn",
    desc: "Hỗ trợ nhận hàng trả tiền (COD) hoặc thanh toán trực tuyến VNPay.",
  },
];

const HowToOrderSection = () => {
  return (
    <section className="py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
            Đặt hàng &amp; Giao nhận
          </span>
          <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
            Từ đơn đặt hàng đến tách cà phê sáng.
          </h2>
          <p className="mt-3 max-w-prose text-base text-[#5C4D43]">
            Quy trình đặt mua tối giản, minh bạch chi phí và chính sách giao
            nhận rõ ràng.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {orderSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="glass-card rounded-3xl p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8B4A24] text-[#FAF7F2]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold tracking-[0.18em] tabular-nums text-[#8C7A6B]">
                    {item.step}
                  </span>
                </div>

                <h3 className="mt-5 font-display text-lg font-semibold text-[#1C1410]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C4D43]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="glass-surface mt-8 rounded-3xl p-6 sm:p-8 lg:p-10">
          <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-display text-2xl font-bold tracking-tight text-[#1C1410]">
              Chính sách vận chuyển &amp; cam kết
            </h3>
            <span className="text-xs font-medium uppercase tracking-[0.16em] text-[#8C7A6B]">
              Áp dụng toàn quốc
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {shippingHighlights.map((policy) => (
              <div key={policy.title} className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2F6B48]/12 text-[#2F6B48]">
                  <CheckCircle className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-sans text-sm font-semibold text-[#1C1410]">
                    {policy.title}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#5C4D43]">
                    {policy.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowToOrderSection;
