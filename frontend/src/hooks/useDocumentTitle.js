import { useEffect } from "react";

const SITE_NAME = "CoffeeBot";
const DEFAULT_TITLE = `${SITE_NAME} — Cà Phê Bột Nguyên Chất Rang Xay`;
const DEFAULT_DESCRIPTION =
  "CoffeeBot — Cửa hàng cà phê bột nguyên chất rang xay mỗi ngày (Robusta, Arabica, Culi), đa dạng khối lượng và mức xay pha phin, Espresso, Pour-over.";

/**
 * Cập nhật động thẻ <title> và <meta name="description"> theo từng trang (tương thích React 19).
 */
export function useDocumentTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;

    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute("content", description || DEFAULT_DESCRIPTION);
    }

    return () => {
      document.title = DEFAULT_TITLE;
      if (metaDescription) {
        metaDescription.setAttribute("content", DEFAULT_DESCRIPTION);
      }
    };
  }, [title, description]);
}

export default useDocumentTitle;
