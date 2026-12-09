// Фирменная векторная заглушка Aru Stone на случай сбоя внешних CDN или отсутствия фото
export const FALLBACK_JEWELRY_IMAGE = 
  'data:image/svg+xml;utf8,' + 
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 700" width="100%" height="100%">
  <rect width="100%" height="100%" fill="#faf8f5"/>
  <circle cx="300" cy="300" r="105" fill="none" stroke="#d4af37" stroke-width="2" stroke-dasharray="6 4" opacity="0.6"/>
  <polygon points="300,215 375,295 300,385 225,295" fill="none" stroke="#B8860B" stroke-width="3"/>
  <polygon points="300,235 355,295 300,365 245,295" fill="#fdfbf7" stroke="#B8860B" stroke-width="1.5"/>
  <line x1="225" y1="295" x2="375" y2="295" stroke="#B8860B" stroke-width="1.5"/>
  <line x1="300" y1="215" x2="300" y2="385" stroke="#B8860B" stroke-width="1"/>
  <text x="300" y="440" text-anchor="middle" font-family="'Montserrat', -apple-system, sans-serif" font-size="16" font-weight="600" letter-spacing="4" fill="#111111">Aru Stone</text>
  <text x="300" y="466" text-anchor="middle" font-family="'Montserrat', -apple-system, sans-serif" font-size="11" font-weight="500" letter-spacing="2" fill="#888888">ЮВЕЛИРНЫЕ УКРАШЕНИЯ</text>
</svg>
`.trim());

/**
 * Обработчик onError для тега <img>, предотвращающий зацикливание и скрывающий битые изображения
 */
export const handleImageError = (fallback = FALLBACK_JEWELRY_IMAGE) => (e) => {
  if (e?.currentTarget && e.currentTarget.src !== fallback) {
    e.currentTarget.onerror = null;
    e.currentTarget.src = fallback;
  }
};
