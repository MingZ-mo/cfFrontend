import { Sprout, Flame, SlidersHorizontal, PackageCheck } from "lucide-react";

const craftSteps = [
  {
    step: "01",
    icon: Sprout,
    title: "Chọn hạt vùng cao",
    description:
      "Thu hái quả chín chọn lọc từ các vùng trồng Đắk Lắk, Gia Lai và Cầu Đất, sàng lọc kỹ trước khi rang.",
  },
  {
    step: "02",
    icon: Flame,
    title: "Rang mộc kiểm soát nhiệt",
    description:
      "Theo dõi biểu đồ nhiệt từng mẻ rang để làm bật nốt hương sô-cô-la, caramel và hậu vị ngọt sạch.",
  },
  {
    step: "03",
    icon: SlidersHorizontal,
    title: "Xay đúng chuẩn gu pha",
    description:
      "Tùy chỉnh cỡ bột riêng cho pha phin truyền thống, máy Espresso, Pour-over hoặc ủ lạnh Cold Brew.",
  },
  {
    step: "04",
    icon: PackageCheck,
    title: "Đóng gói giữ hương",
    description:
      "Đóng túi kín có van một chiều ngay sau khi làm nguội nhanh, giữ trọn hương thơm đến khi pha.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="craft-story" className="scroll-mt-24 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
            Từ nông trại đến tách cà phê
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
            Bốn bước giữ trọn hương vị rang xay.
          </h2>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-[#5C4D43]">
            Mỗi gói cà phê rời xưởng đều đi qua quy trình khép kín, chú trọng
            từ khâu chọn nhân xanh đến cỡ bột phù hợp dụng cụ pha của bạn.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {craftSteps.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                className="glass-card glass-card-hover flex flex-col justify-between rounded-3xl p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B4A24]/[0.1] text-[#8B4A24]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-sans text-xs font-semibold tracking-[0.18em] tabular-nums text-[#8C7A6B]">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-xl font-semibold tracking-tight text-[#1C1410]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5C4D43]">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
