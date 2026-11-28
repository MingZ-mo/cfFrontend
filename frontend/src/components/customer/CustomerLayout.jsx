import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

const CustomerLayout = () => {
  return (
    <div className="page-shell ambient-bg flex min-h-screen flex-col text-[#1C1410]">
      <Navbar />
      <main className="relative z-10 flex-1 pt-6 md:pt-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default CustomerLayout;
