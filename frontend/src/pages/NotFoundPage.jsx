import { Link } from "react-router-dom";
import { Coffee, Home, ShoppingBag } from "lucide-react";
import useDocumentTitle from "../hooks/useDocumentTitle";

const NotFoundPage = () => {
  useDocumentTitle(
    "404 - Không tìm thấy trang",
    "Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển khỏi CoffeeBot.",
  );

  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-4 py-12">
      <div className="glass-panel-strong w-full max-w-xl rounded-[36px] border border-white/40 p-8 text-center shadow-[0_24px_60px_rgba(77,48,28,0.14)] md:p-12">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 rounded-2xl bg-coffee-50/90 px-4 py-2 text-coffee-800 transition-colors hover:bg-coffee-100"
        >
          <Coffee className="h-5 w-5 text-coffee-700" />
          <span className="font-display font-bold tracking-tight">CoffeeBot</span>
        </Link>

        <p className="font-display text-7xl font-extrabold tracking-tight text-coffee-700 md:text-8xl">
          404
        </p>

        <h1 className="mt-4 text-2xl font-bold text-slate-900 md:text-3xl">
          Không tìm thấy trang
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600 md:text-base">
          Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi. Hãy quay về trang chủ hoặc khám phá các dòng cà phê bột rang xay của chúng tôi.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="glass-button inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-semibold text-white"
          >
            <Home className="h-4 w-4" />
            <span>Về trang chủ</span>
          </Link>
          <Link
            to="/products"
            className="glass-card inline-flex items-center justify-center gap-2 rounded-2xl border border-coffee-200 bg-white/80 px-6 py-3 font-semibold text-coffee-800 transition-colors hover:bg-coffee-50"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Xem sản phẩm</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
