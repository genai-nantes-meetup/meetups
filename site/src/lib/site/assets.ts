/** Web-optimized images served from `public/`; originals live in `assets-src/` (not shipped). */
export const BANNER_PATH = '/banner-optimized.webp';
/** Intrinsic size of the banner (1600 px wide copy): lets the browser reserve space, no layout shift. */
export const BANNER_WIDTH = 1600;
export const BANNER_HEIGHT = 732;

/** 128 px copy: sharp up to 3x at the 40 px header size. */
export const LOGO_PATH = '/logo-128-optimized.webp';
/** 64 px PNG: widest browser support for tab icons. */
export const FAVICON_PATH = '/favicon-optimized.png';
/** 512 px copy for large icons (apple-touch-icon). */
export const LOGO_LARGE_PATH = '/logo-512-optimized.webp';
