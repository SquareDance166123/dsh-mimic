/**
 * Original DSH Mimic artwork: a domino mask, i.e. a request wearing another client's wire identity.
 * Keep the two SVG strings byte-identical to assets/logo.svg and assets/logo-monochrome.svg (LF line endings).
 * The monochrome URI is intended for a CSS mask whose background is currentColor.
 * An <img> document does not inherit its parent's CSS color.
 */
const COLOR_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32" fill="none">
  <title>DSH Mimic</title>
  <defs>
    <linearGradient id="dsh-mimic-tile" x1="3" y1="1" x2="29" y2="31" gradientUnits="userSpaceOnUse">
      <stop stop-color="#17A396"/>
      <stop offset="1" stop-color="#0B6A62"/>
    </linearGradient>
  </defs>
  <rect width="32" height="32" rx="8" fill="url(#dsh-mimic-tile)"/>
  <rect x=".5" y=".5" width="31" height="31" rx="7.5" stroke="#FFFFFF" stroke-opacity=".18"/>
  <path fill="#FFFFFF" fill-rule="evenodd" d="M16 12.4L24.8 9.04Q26.24 8.56 26.32 10.08C26.56 12.8 26.72 14.4 26.56 16.4C26.08 20.4 23.6 23.2 20.4 23.2L16 20.16L11.6 23.2C8.4 23.2 5.92 20.4 5.44 16.4C5.28 14.4 5.44 12.8 5.68 10.08Q5.76 8.56 7.2 9.04ZM8.82 15.47A2.96 2.24 15 1 0 14.54 17.01A2.96 2.24 15 1 0 8.82 15.47ZM23.18 15.47A2.96 2.24 -15 1 0 17.46 17.01A2.96 2.24 -15 1 0 23.18 15.47Z"/>
</svg>
`;

const MONO_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
  <title>DSH Mimic</title>
  <path fill="currentColor" fill-rule="evenodd" d="M16 11.5L27 7.3Q28.8 6.7 28.9 8.6C29.2 12 29.4 14 29.2 16.5C28.6 21.5 25.5 25 21.5 25L16 21.2L10.5 25C6.5 25 3.4 21.5 2.8 16.5C2.6 14 2.8 12 3.1 8.6Q3.2 6.7 5 7.3ZM7.03 15.34A3.7 2.8 15 1 0 14.17 17.26A3.7 2.8 15 1 0 7.03 15.34ZM24.97 15.34A3.7 2.8 -15 1 0 17.83 17.26A3.7 2.8 -15 1 0 24.97 15.34Z"/>
</svg>
`;

const svgDataUri = (svg: string): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** A self-contained 64px color tile for panel headers and plugin metadata. */
export const LOGO_DATA_URI: string = svgDataUri(COLOR_LOGO_SVG);

/** An unbacked currentColor mark; use as a CSS mask to inherit the surrounding theme. */
export const MONO_LOGO_DATA_URI: string = svgDataUri(MONO_LOGO_SVG);
