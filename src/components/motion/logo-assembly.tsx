export function LogoAssembly(){return (
<svg className="logo-assembly" viewBox="190 310 700 440" aria-hidden="true">
        <defs>
          
          <filter id="ink-clean" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -4 -4 -4 0 11.6"/>
          </filter>
          <filter id="orange-ink" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  2.3 0 -2.3 0 0"/>
          </filter>
          <filter id="navy-ink" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -5.3 0 5.3 0 0"/>
          </filter>
          <clipPath id="brand-frame"><rect x="190" y="310" width="700" height="440"/></clipPath>
          <clipPath id="gear-fragment"><path d="M450 315H860V447H787V444H562V606H450Z"/></clipPath>
          <clipPath id="globe-fragment"><path d="M530 388H807V455H735L752 490L765 540L765 576H530Z"/></clipPath>
          <clipPath id="person-fragment"><path d="M721 449L746 453L770 463L794 487L824 536L840 505L845 463L858 472L878 519L882 579L873 628L850 674L817 706L775 728H642V694L687 683L719 655L746 620L765 578L775 540L765 508L746 475Z"/></clipPath>
          <clipPath id="person-head"><ellipse cx="818" cy="482" rx="28" ry="34"/></clipPath>
          <clipPath id="word-fragment"><rect x="195" y="574" width="542" height="117"/></clipPath>
          <clipPath id="motto-fragment"><rect x="263" y="686" width="386" height="46"/></clipPath>
          <mask id="globe-lines" x="530" y="386" width="280" height="195" maskUnits="userSpaceOnUse">
            <g fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round">
              <path className="draw-line globe-arch" pathLength="1" strokeWidth="33" d="M550 534C553 461 608 402 677 403C722 403 764 427 792 449"/>
              <path className="draw-line globe-arc-in" pathLength="1" strokeWidth="28" d="M559 530C569 475 603 427 672 412C712 420 745 433 767 452"/>
              <path className="draw-line globe-long" pathLength="1" strokeWidth="32" d="M678 410C635 444 614 494 614 566M678 409V566M678 409C696 428 717 448 734 460"/>
              <path className="draw-line globe-lat" pathLength="1" strokeWidth="30" d="M597 434Q626 465 677 466Q706 469 739 456M550 531H772"/>
            </g>
          </mask>
          <mask id="word-reveal" x="190" y="570" width="555" height="123" maskUnits="userSpaceOnUse">
            <rect className="word-wipe" x="190" y="570" width="555" height="123" fill="#fff"/>
          </mask>
        </defs>
        <g className="assembly-pieces">
          <g className="assembly-gear"><image href="/brand/logo.webp" width="1080" height="1063" clipPath="url(#gear-fragment)" filter="url(#orange-ink)"/></g>
          <g className="assembly-globe" mask="url(#globe-lines)"><image href="/brand/logo.webp" width="1080" height="1063" clipPath="url(#globe-fragment)" filter="url(#navy-ink)"/></g>
          <g className="assembly-person"><image href="/brand/logo.webp" width="1080" height="1063" clipPath="url(#person-fragment)" filter="url(#navy-ink)"/><image className="assembly-head" href="/brand/logo.webp" width="1080" height="1063" clipPath="url(#person-head)" filter="url(#orange-ink)"/></g>
          <g className="assembly-word" mask="url(#word-reveal)"><image href="/brand/logo.webp" width="1080" height="1063" clipPath="url(#word-fragment)" filter="url(#navy-ink)"/></g>
          <g className="assembly-motto"><image href="/brand/logo.webp" width="1080" height="1063" clipPath="url(#motto-fragment)" filter="url(#orange-ink)"/></g>
        </g>
        <image className="assembly-original" href="/brand/logo.webp" width="1080" height="1063" clipPath="url(#brand-frame)" filter="url(#ink-clean)"/>
      </svg>
);}
