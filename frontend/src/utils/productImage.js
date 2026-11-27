export const PRODUCT_IMAGE_PREFIX = "/asset/img/products/";

export const PRODUCT_IMAGE_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      <rect width="256" height="256" rx="32" fill="#f5ebe0" />
      <path d="M76 84h72c18.8 0 34 15.2 34 34v12c0 18.8-15.2 34-34 34h-44c-15.5 0-28-12.5-28-28V84Z" fill="#7c4d2b" />
      <path d="M148 102h14c14.4 0 26 11.6 26 26s-11.6 26-26 26h-8" fill="none" stroke="#7c4d2b" stroke-width="12" stroke-linecap="round" />
      <path d="M96 184c10 12 22 18 36 18s26-6 36-18" fill="none" stroke="#c08a5b" stroke-width="10" stroke-linecap="round" />
      <text x="128" y="228" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="600" fill="#6f4b2f">Coffee</text>
    </svg>
  `);

/**
 * Normalize a product image path/URL to a canonical web path or external URL.
 */
export const normalizeProductImagePath = (value) => {
  if (typeof value !== "string") return "";

  const normalized = value.trim().replace(/\\/g, "/");
  if (!normalized) return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(normalized)) {
    return normalized;
  }

  if (normalized.startsWith("/asset/")) {
    return normalized;
  }

  if (normalized.startsWith("./asset/")) {
    return normalized.slice(1);
  }

  if (normalized.startsWith("asset/")) {
    return `/${normalized}`;
  }

  const filename = normalized.split("/").pop();
  return filename ? `${PRODUCT_IMAGE_PREFIX}${filename}` : normalized;
};

/**
 * Resolve a product image value to a renderable img src, falling back to placeholder.
 */
export const resolveProductImageSrc = (value) => {
  const normalized = normalizeProductImagePath(value);
  return normalized || PRODUCT_IMAGE_PLACEHOLDER;
};

/**
 * Fallback handler for broken product images.
 */
export const handleProductImageError = (event) => {
  const img = event?.currentTarget;
  if (!img) return;
  img.onerror = null;
  if (img.src !== PRODUCT_IMAGE_PLACEHOLDER) {
    img.src = PRODUCT_IMAGE_PLACEHOLDER;
  }
};
