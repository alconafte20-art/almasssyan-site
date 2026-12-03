/**
 * Автомобиль первого экрана — не фотография, а собственная векторная сцена:
 * тёмный силуэт современного кроссовера анфас и его световая сигнатура.
 * Рисунок авторский, не повторяет конкретную модель.
 *
 * Группы с data-part анимируются из Hero.tsx.
 */
const BODY =
  'M168 630H832Q866 630 872 596L882 440Q884 398 860 380L808 352 742 112Q734 86 706 84 500 70 294 84 266 86 258 112L192 352 140 380Q116 398 118 440L128 596Q134 630 168 630Z';
const RIM =
  'M118 440Q116 398 140 380L192 352 258 112Q266 86 294 84 500 70 706 84 734 86 742 112L808 352 860 380Q884 398 882 440';

export function HeroCar({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1000 720"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Силуэт автомобиля с включённой световой полосой"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <linearGradient id="hc-body" x1="500" y1="70" x2="500" y2="640" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1d1e23" />
          <stop offset="0.45" stopColor="#111114" />
          <stop offset="1" stopColor="#060607" />
        </linearGradient>
        <linearGradient id="hc-glass" x1="500" y1="104" x2="500" y2="344" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2c2f36" />
          <stop offset="0.55" stopColor="#131419" />
          <stop offset="1" stopColor="#08090b" />
        </linearGradient>
        <linearGradient id="hc-rim" x1="110" y1="0" x2="890" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff4e0" stopOpacity="0" />
          <stop offset="0.16" stopColor="#fff4e0" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.84" stopColor="#fff4e0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff4e0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hc-flare" x1="-420" y1="0" x2="1420" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff4e0" stopOpacity="0" />
          <stop offset="0.26" stopColor="#fff4e0" stopOpacity="0.1" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.74" stopColor="#fff4e0" stopOpacity="0.1" />
          <stop offset="1" stopColor="#fff4e0" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="hc-hot" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.25" stopColor="#fff4e0" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff4e0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hc-floor" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff4e0" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#fff4e0" stopOpacity="0.13" />
          <stop offset="1" stopColor="#fff4e0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hc-shade" x1="500" y1="405" x2="500" y2="640" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff4e0" stopOpacity="0.22" />
          <stop offset="0.45" stopColor="#fff4e0" stopOpacity="0.05" />
          <stop offset="1" stopColor="#fff4e0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hc-hood" x1="500" y1="344" x2="500" y2="412" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff4e0" stopOpacity="0.07" />
        </linearGradient>
        <filter id="hc-blur-xl" x="-60%" y="-600%" width="220%" height="1300%">
          <feGaussianBlur stdDeviation="34" />
        </filter>
        <filter id="hc-blur-md" x="-30%" y="-300%" width="160%" height="700%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id="hc-blur-sm" x="-10%" y="-100%" width="120%" height="300%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <clipPath id="hc-body-clip">
          <path d={BODY} />
        </clipPath>
      </defs>

      {/* отражение света на полу */}
      <g data-part="floor">
        <ellipse cx="500" cy="700" rx="520" ry="32" fill="url(#hc-floor)" />
        <rect x="190" y="693" width="620" height="3" fill="#fff4e0" opacity="0.45" filter="url(#hc-blur-sm)" />
      </g>

      {/* кузов */}
      <g data-part="body">
        {/* шины */}
        <rect x="146" y="552" width="118" height="140" rx="26" fill="#050506" />
        <rect x="736" y="552" width="118" height="140" rx="26" fill="#050506" />
        {/* зеркала */}
        <path d="M84 334Q84 316 104 315L168 320Q178 322 180 332L186 356 114 362Q86 362 84 334Z" fill="#0e0e11" />
        <path d="M916 334Q916 316 896 315L832 320Q822 322 820 332L814 356 886 362Q914 362 916 334Z" fill="#0e0e11" />
        {/* силуэт */}
        <path d={BODY} fill="url(#hc-body)" />
        {/* лидар на крыше */}
        <path d="M462 76Q500 56 538 76Z" fill="#191a1f" />
        {/* лобовое стекло */}
        <path d="M222 342H778L716 132Q710 114 690 113 500 102 310 113 290 114 284 132Z" fill="url(#hc-glass)" />
        <path d="M360 342H448L412 110 344 113Z" fill="#fff" opacity="0.035" />
        <path d="M482 342H520L490 106 466 107Z" fill="#fff" opacity="0.025" />
        {/* капот */}
        <path d="M192 352 222 342H778L808 352 868 408Q500 388 132 408Z" fill="url(#hc-hood)" />
        <path d="M222 342Q500 332 778 342" stroke="#fff" strokeOpacity="0.12" strokeWidth="1.2" />
        <path d="M132 408Q500 388 868 408" stroke="#fff" strokeOpacity="0.08" strokeWidth="1.2" />
        <path d="M360 346 338 398M640 346 662 398" stroke="#fff" strokeOpacity="0.06" strokeWidth="1.2" />
        {/* ниша номера и нижний воздухозаборник */}
        <rect x="428" y="474" width="144" height="34" rx="3" stroke="#fff" strokeOpacity="0.07" strokeWidth="1.2" />
        <path d="M300 528H700L668 590H332Z" fill="#040405" />
        <path d="M312 544H688M322 559H678M330 574H670" stroke="#fff" strokeOpacity="0.08" strokeWidth="1.2" />
        <path d="M158 514 258 520 250 574 168 568Z" fill="#050506" />
        <path d="M842 514 742 520 750 574 832 568Z" fill="#050506" />
        <path d="M196 610H804" stroke="#fff" strokeOpacity="0.07" strokeWidth="1.2" />
        {/* блоки основных фар */}
        <rect x="172" y="456" width="92" height="20" rx="4" fill="#191a1f" />
        <rect x="736" y="456" width="92" height="20" rx="4" fill="#191a1f" />
      </g>

      {/* свет, падающий от полосы на «лицо» автомобиля */}
      <g data-part="wash" clipPath="url(#hc-body-clip)">
        <rect x="110" y="405" width="780" height="235" fill="url(#hc-shade)" />
      </g>

      {/* контровой свет по контуру */}
      <g data-part="rim">
        <path d={RIM} stroke="url(#hc-rim)" strokeWidth="7" opacity="0.45" filter="url(#hc-blur-sm)" />
        <path data-draw d={RIM} stroke="url(#hc-rim)" strokeWidth="1.5" />
      </g>

      {/* световая сигнатура */}
      <g data-part="bloom">
        <rect x="146" y="406" width="708" height="46" rx="23" fill="#fff4e0" opacity="0.5" filter="url(#hc-blur-xl)" />
        <rect x="146" y="421" width="708" height="18" rx="9" fill="#fff4e0" opacity="0.75" filter="url(#hc-blur-md)" />
      </g>
      <g data-part="flare">
        <rect x="-420" y="427" width="1840" height="6" fill="url(#hc-flare)" filter="url(#hc-blur-sm)" />
        <rect x="-420" y="429.4" width="1840" height="1.2" fill="url(#hc-flare)" />
      </g>
      <g data-part="hot">
        <ellipse cx="190" cy="430" rx="64" ry="32" fill="url(#hc-hot)" />
        <ellipse cx="810" cy="430" rx="64" ry="32" fill="url(#hc-hot)" />
        <circle cx="218" cy="466" r="4.5" fill="#fff" />
        <circle cx="782" cy="466" r="4.5" fill="#fff" />
        <ellipse cx="218" cy="466" rx="28" ry="15" fill="url(#hc-hot)" opacity="0.8" />
        <ellipse cx="782" cy="466" rx="28" ry="15" fill="url(#hc-hot)" opacity="0.8" />
      </g>
      <g data-part="bar">
        <rect x="152" y="426.5" width="696" height="7" rx="3.5" fill="#fff" />
        <rect x="146" y="423" width="88" height="14" rx="7" fill="#fff" />
        <rect x="766" y="423" width="88" height="14" rx="7" fill="#fff" />
      </g>
    </svg>
  );
}
