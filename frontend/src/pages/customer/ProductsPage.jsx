import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X, Coffee } from "lucide-react";
import ProductCard from "../../components/customer/ProductCard";
import SkeletonLoader from "../../components/ui/SkeletonLoader";
import { productAPI, categoryAPI } from "../../services";
import useToastStore from "../../stores/useToastStore";
import useDocumentTitle from "../../hooks/useDocumentTitle";

const ITEMS_PER_PAGE = 6;

const STOCK_OPTIONS = [
  { value: "all", label: "Tất cả" },
  { value: "in-stock", label: "Còn hàng" },
  { value: "out-of-stock", label: "Hết hàng" },
];

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toastError = useToastStore((state) => state.error);
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [sortBy, setSortBy] = useState("newest");
  const [priceRange, setPriceRange] = useState({ min: "", max: "" });
  const [stockFilter, setStockFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const rawSearchParam = searchParams.get("search") || "";
  const searchQuery = rawSearchParam.trim();

  useDocumentTitle(
    searchQuery ? `Tìm kiếm: ${searchQuery}` : "Sản phẩm",
  );

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await categoryAPI.getAllCategories();
        setCategories(response.data || []);
      } catch (error) {
        console.error("Không thể tải danh mục:", error);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const response = await productAPI.getAllProducts(1, 20, true);
        const activeProducts = Array.isArray(response.data)
          ? response.data.filter((product) => Number(product.isActive) !== 0)
          : [];
        setAllProducts(activeProducts);
      } catch (error) {
        console.error("Lỗi khi tải sản phẩm:", error);
        toastError(error?.message || "Không thể tải danh sách sản phẩm");
        setAllProducts([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, [toastError]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    selectedCategory,
    sortBy,
    priceRange.min,
    priceRange.max,
    stockFilter,
  ]);

  const sortProducts = (productList, sortType) => {
    const sorted = [...productList];
    switch (sortType) {
      case "price-asc":
        return sorted.sort(
          (a, b) => Number(a.price || 0) - Number(b.price || 0),
        );
      case "price-desc":
        return sorted.sort(
          (a, b) => Number(b.price || 0) - Number(a.price || 0),
        );
      case "name":
        return sorted.sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || "")),
        );
      default:
        return sorted;
    }
  };

  const filteredProducts = useMemo(() => {
    let productList = [...allProducts];

    if (selectedCategory) {
      productList = productList.filter(
        (product) => Number(product.categoryId) === Number(selectedCategory),
      );
    }

    if (priceRange.min) {
      productList = productList.filter(
        (product) => Number(product.price || 0) >= Number(priceRange.min),
      );
    }

    if (priceRange.max) {
      productList = productList.filter(
        (product) => Number(product.price || 0) <= Number(priceRange.max),
      );
    }

    if (stockFilter === "in-stock") {
      productList = productList.filter(
        (product) => Number(product.stockQuantity || 0) > 0,
      );
    }

    if (stockFilter === "out-of-stock") {
      productList = productList.filter(
        (product) => Number(product.stockQuantity || 0) <= 0,
      );
    }

    if (searchQuery) {
      const normalizedQuery = searchQuery.toLowerCase();
      productList = productList.filter((product) => {
        const name = String(product.name || "").toLowerCase();
        const description = String(product.description || "").toLowerCase();
        const categoryName = String(product.categoryName || "").toLowerCase();
        return (
          name.includes(normalizedQuery) ||
          description.includes(normalizedQuery) ||
          categoryName.includes(normalizedQuery)
        );
      });
    }

    return sortProducts(productList, sortBy);
  }, [
    allProducts,
    priceRange.max,
    priceRange.min,
    searchQuery,
    selectedCategory,
    sortBy,
    stockFilter,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE),
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // Cuộn lên đầu trang khi đổi trang
  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, [currentPage]);

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [currentPage, filteredProducts]);

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(categoryId === selectedCategory ? null : categoryId);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
  };

  const handleSearchInputChange = (value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) {
      nextParams.set("search", value);
    } else {
      nextParams.delete("search");
    }
    setSearchParams(nextParams, { replace: true });
  };

  const clearFilters = () => {
    setSelectedCategory(null);
    setSortBy("newest");
    setPriceRange({ min: "", max: "" });
    setStockFilter("all");
    setSearchParams({});
  };

  const advancedFilterCount = [
    priceRange.min,
    priceRange.max,
    stockFilter !== "all" ? stockFilter : "",
  ].filter(Boolean).length;

  const hasActiveFilters = Boolean(
    selectedCategory ||
      searchQuery ||
      priceRange.min ||
      priceRange.max ||
      stockFilter !== "all" ||
      sortBy !== "newest",
  );

  return (
    <div className="min-h-screen pb-16 pt-2 md:pb-24 md:pt-4">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col gap-3 border-b border-[#1C1410]/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B4A24]">
              Cửa hàng cà phê rang xay
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1C1410] sm:text-4xl">
              {searchQuery
                ? `Kết quả cho “${searchQuery}”`
                : "Danh mục sản phẩm"}
            </h1>
          </div>

          <p className="text-sm font-medium tabular-nums text-[#5C4D43]">
            {isLoading
              ? "Đang tải danh sách..."
              : `Hiển thị ${filteredProducts.length} sản phẩm`}
          </p>
        </div>

        {/* Frosted Filter Toolbar */}
        <section
          aria-label="Tìm kiếm và bộ lọc sản phẩm"
          className="glass-card space-y-4 rounded-3xl p-4 sm:p-5"
        >
          {/* Row 1: Search, Sort, Advanced Toggle */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A6B]" />
              <input
                type="text"
                value={rawSearchParam}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                placeholder="Tìm theo tên cà phê, vùng trồng hoặc mô tả..."
                aria-label="Tìm kiếm sản phẩm"
                className="glass-input w-full rounded-full py-2.5 pl-10 pr-10"
              />
              {rawSearchParam && (
                <button
                  type="button"
                  onClick={() => handleSearchInputChange("")}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8C7A6B] transition-colors hover:bg-[#1C1410]/[0.06] hover:text-[#1C1410]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                aria-label="Sắp xếp sản phẩm"
                className="glass-select min-w-[175px] flex-1 rounded-full py-2.5 sm:flex-none"
              >
                <option value="newest">Mới nhất</option>
                <option value="name">Tên A–Z</option>
                <option value="price-asc">Giá thấp đến cao</option>
                <option value="price-desc">Giá cao đến thấp</option>
              </select>

              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                aria-expanded={showFilters}
                className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-300 ${
                  showFilters || advancedFilterCount > 0
                    ? "bg-[#8B4A24] text-[#FAF7F2] shadow-[0_6px_16px_rgba(139,74,36,0.22)]"
                    : "border border-[#1C1410]/[0.1] bg-white/80 text-[#1C1410] hover:bg-white"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Lọc thêm</span>
                {advancedFilterCount > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/20 px-1.5 text-xs font-semibold tabular-nums">
                    {advancedFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Row 2: Category Filter Pills */}
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                aria-pressed={selectedCategory === null}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 sm:text-sm ${
                  selectedCategory === null
                    ? "bg-[#8B4A24] text-[#FAF7F2] shadow-[0_6px_16px_rgba(139,74,36,0.22)]"
                    : "border border-[#1C1410]/[0.08] bg-white/75 text-[#5C4D43] hover:border-[#8B4A24]/30 hover:bg-white hover:text-[#1C1410]"
                }`}
              >
                Tất cả
              </button>

              {categories.map((category) => {
                const isActive =
                  Number(selectedCategory) === Number(category.id);
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleCategoryChange(category.id)}
                    aria-pressed={isActive}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 sm:text-sm ${
                      isActive
                        ? "bg-[#8B4A24] text-[#FAF7F2] shadow-[0_6px_16px_rgba(139,74,36,0.22)]"
                        : "border border-[#1C1410]/[0.08] bg-white/75 text-[#5C4D43] hover:border-[#8B4A24]/30 hover:bg-white hover:text-[#1C1410]"
                    }`}
                  >
                    {category.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Row 3: Expandable Price & Stock Controls */}
          {showFilters && (
            <div className="animate-slide-down grid grid-cols-1 gap-4 border-t border-[#1C1410]/[0.07] pt-4 md:grid-cols-12 md:items-end">
              <div className="grid grid-cols-2 gap-3 md:col-span-6">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#8C7A6B]">
                    Giá từ (đ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="VD: 100000"
                    value={priceRange.min}
                    onChange={(e) =>
                      setPriceRange((prev) => ({
                        ...prev,
                        min: e.target.value,
                      }))
                    }
                    className="glass-input w-full tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#8C7A6B]">
                    Giá đến (đ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="VD: 500000"
                    value={priceRange.max}
                    onChange={(e) =>
                      setPriceRange((prev) => ({
                        ...prev,
                        max: e.target.value,
                      }))
                    }
                    className="glass-input w-full tabular-nums"
                  />
                </div>
              </div>

              <div className="md:col-span-6">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#8C7A6B]">
                  Trạng thái kho
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {STOCK_OPTIONS.map((option) => {
                    const isActive = stockFilter === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setStockFilter(option.value)}
                        aria-pressed={isActive}
                        className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-300 sm:text-sm ${
                          isActive
                            ? "bg-[#1C1410] text-[#FAF7F2]"
                            : "border border-[#1C1410]/[0.08] bg-white/80 text-[#5C4D43] hover:bg-white hover:text-[#1C1410]"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Active Filter Clear Bar */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1C1410]/[0.06] pt-3 text-xs text-[#5C4D43]">
              <span>Đang áp dụng bộ lọc hiển thị</span>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold text-[#8B4A24] transition-colors hover:bg-[#8B4A24]/[0.08]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Xóa tất cả bộ lọc</span>
              </button>
            </div>
          )}
        </section>

        {/* Product Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <SkeletonLoader key={i} className="h-96" />
            ))}
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className="glass-card rounded-3xl px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#8B4A24]/[0.08] text-[#8B4A24]">
              <Coffee className="h-7 w-7" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-[#1C1410]">
              Không tìm thấy sản phẩm phù hợp
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#5C4D43]">
              Thử thay đổi từ khóa tìm kiếm, khoảng giá hoặc chọn lại danh mục
              khác để xem toàn bộ cà phê hiện có.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="glass-button mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#FAF7F2]"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Phân trang sản phẩm"
                className="mt-10 flex flex-wrap items-center justify-center gap-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentPage === 1}
                  className="glass-pill px-4 py-2 text-sm font-medium text-[#1C1410] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Trước
                </button>

                {[...Array(totalPages)].map((_, i) => {
                  const pageNumber = i + 1;
                  const isCurrent = currentPage === pageNumber;
                  return (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setCurrentPage(pageNumber)}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`flex h-10 min-w-[40px] items-center justify-center rounded-full px-3 text-sm font-semibold tabular-nums transition-all duration-300 ${
                        isCurrent
                          ? "bg-[#8B4A24] text-[#FAF7F2] shadow-[0_6px_16px_rgba(139,74,36,0.24)]"
                          : "glass-pill text-[#5C4D43] hover:bg-white/90 hover:text-[#1C1410]"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="glass-pill px-4 py-2 text-sm font-medium text-[#1C1410] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Sau
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProductsPage;
