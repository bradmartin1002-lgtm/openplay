import type { ReactNode } from 'react';
import type { CategoryKey } from '../types';

const ICONS: Record<CategoryKey, ReactNode> = {
  all: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.6" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" />
    </>
  ),
  soccer: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.2l4 2.9-1.5 4.7h-5L8 10.1z" />
      <path d="M12 3.2v4M4.2 9l3.8 1.1M19.8 9L16 10.1M6.2 19l3.3-4.2M17.8 19l-3.3-4.2" />
    </>
  ),
  football: (
    <g transform="rotate(-32 12 12)">
      <path d="M6.8 12c0-3.7 2.3-6.4 5.2-6.4s5.2 2.7 5.2 6.4-2.3 6.4-5.2 6.4S6.8 15.7 6.8 12Z" />
      <path d="M12 7.8v8.4M9.3 10.2h5.4M9.3 13.8h5.4" />
    </g>
  ),
  basketball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3v18" />
      <path d="M5.6 5.6c3.6 2.5 3.6 10.3 0 12.8M18.4 5.6c-3.6 2.5-3.6 10.3 0 12.8" />
    </>
  ),
  hockey: (
    <>
      <path d="M4 5.5l7.2 10.7c.4.6 1 .8 1.7.8H20" />
      <path d="M16.5 5.5l-4 11.5" />
      <ellipse cx="16.8" cy="18.8" rx="3.2" ry="1.5" />
    </>
  ),
  baseball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M6 5.6c2.8 3.7 2.8 9.1 0 12.8M18 5.6c-2.8 3.7-2.8 9.1 0 12.8" />
      <path d="M6.9 8l1.4.5M7.5 11l1.4.3M7.5 13.5l1.4-.3M8.2 16l1.3-.6M17.1 8l-1.4.5M16.5 11l-1.4.3M16.5 13.5l-1.4-.3M15.8 16l-1.3-.6" />
    </>
  ),
  volleyball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3c2.6 2.3 4.1 5.4 4.3 8.9M20.9 12.4c-3 .2-6.2 1.6-8.6 4.2M4.4 17.2c1.9-2.1 4.9-3.4 8.1-3.5M8.3 4.5c1.7 2.8 3.4 6.4 3.5 10.5" />
    </>
  ),
  lacrosse: (
    <>
      <path d="M15.2 3.4c2.9 1.2 4.5 4.3 3.7 7.5-.8 3.5-3.9 6.4-7.7 6.8" />
      <path d="M15.2 3.4 12.7 10.2 6.8 19.8" />
      <path d="M11.3 11.8 4.4 8" />
      <circle cx="8" cy="18.6" r="1.6" />
    </>
  ),
  tennis: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.2 5.8c4.6 2.8 4.6 9.6 0 12.4M18.8 5.8c-4.6 2.8-4.6 9.6 0 12.4" />
    </>
  ),
  golf: (
    <>
      <path d="M7 21V3.8l9.2 3.2L7 10.4" />
      <path d="M4 21h16" />
      <circle cx="16.7" cy="18.4" r="1.7" />
    </>
  ),
  mma: (
    <>
      <path d="M6.2 14.8V9.4a5 5 0 0 1 5-5h3.4a3.8 3.8 0 0 1 3.8 3.8v3.6a3 3 0 0 1-3 3H6.2Z" />
      <path d="M6.2 14.8v3.4c0 .9.7 1.6 1.6 1.6h7.6c.9 0 1.6-.7 1.6-1.6v-3.4M9.4 8.2v3.2M12.6 8.2v3.2" />
    </>
  ),
  racing: (
    <>
      <path d="M5 21V4" />
      <path d="M5 5h13v10H5" />
      <path d="M9.3 5v10M13.7 5v10M5 8.3h13M5 11.7h13" />
    </>
  ),
};

interface SportIconProps {
  sport: CategoryKey;
  size?: number;
  className?: string;
}

export function SportIcon({ sport, size = 20, className }: SportIconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[sport]}
    </svg>
  );
}
