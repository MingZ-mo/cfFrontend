import { Link } from "react-router-dom";
import { Coffee, Home, ShoppingBag } from "lucide-react";
import useDocumentTitle from "../hooks/useDocumentTitle";

const NotFoundPage = () => {
  useDocumentTitle(
    "404 - Không tìm thấy trang",
    "Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển khỏi CoffeeBot.",
  );

  return (
    <div className="ambient-bg flex min-h-screen items-center justify-center px-4 py-12">
      <div className="glass-panel-strong animate-fade-up w-full max-w-xl rounded-3xl p-8 text-center md:p-12">
        <Link
          to="/"
          className="glass-pill mb-6 inline-flex items-center gap-2 px-4 py-2 text-[#8B4A24] transition-colors hover:bg-white"
        >
          <Coffee className="h-4 w-4" />
          <span className="font-display text-sm font-bold text-[#1C1410]">
            CoffeeBot
          </span>
        </Link>

        <p className="font-display text-7xl font-bold tracking-tight tabular-nums text-[#8B4A24] md:text-8xl">
          404
        </p>

        <h1 className="mt-4 font-display text-2xl font-bold text-[#1C1410] md:text-3xl">
          Không tìm thấy trang
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5C4D43] md:text-base">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được chuyển vị trí. Quay
          về trang chủ hoặc khám phá các dòng cà phê rang xay nguyên chất của
          CoffeeBot.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="glass-button inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold text-[#FAF7F2]"
          >
            <Home className="h-4 w-4" />
            <span>Về trang chủ</span>
          </Link>
          <Link
            to="/products"
            className="glass-pill inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold text-[#1C1410] transition-colors hover:bg-white"
          >
            <ShoppingBag className="h-4 w-4 text-[#8B4A24]" />
            <span>Xem sản phẩm</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
