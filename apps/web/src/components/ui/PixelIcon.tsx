import type { FavorCategory } from '@favory/api';

export type PixelIconName =
  | 'heart'
  | 'double-heart'
  | 'letter'
  | 'sparkle'
  | 'coffee'
  | 'car'
  | 'cake'
  | 'gift'
  | 'check';

interface PixelIconProps {
  name: PixelIconName;
  size?: number;
  className?: string;
}

export function categoryToPixelIcon(category: FavorCategory): PixelIconName {
  switch (category) {
    case 'errand':
      return 'coffee';
    case 'chore':
      return 'sparkle';
    case 'ride':
      return 'car';
    case 'food':
      return 'cake';
    case 'other':
      return 'gift';
    case 'general':
    default:
      return 'heart';
  }
}

export function PixelIcon({ name, size = 20, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      {name === 'heart' && (
        <>
          {/* Outline */}
          <path
            fill="#4a192e"
            d="M3 2h3v1h1v1h2V3h1V2h3v1h1v1h1v4h-1v2h-1v1h-1v1h-1v1H9v1H7v-1H5v-1H4v-1H3v-1H2V8H1V4h1V3h1V2z"
          />
          {/* Main pink fill */}
          <path
            fill="#ff66a1"
            d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-1v1h-1v1H9v1H7v-1H5v-1H4v-1H3V8H2V4h1V3z"
          />
          {/* Deeper berry shading */}
          <path
            fill="#e03e7d"
            d="M12 7h1v1h-1v2h-1v1h-1v1H9v1H7v-1h2v-1h1v-1h1V8h1V7z"
          />
          {/* Pixel shine */}
          <rect x="3" y="4" width="2" height="1" fill="#ffffff" />
          <rect x="3" y="5" width="1" height="2" fill="#ffffff" />
        </>
      )}

      {name === 'double-heart' && (
        <>
          {/* Back little heart */}
          <path
            fill="#4a192e"
            d="M8 2h2v1h1V2h2v1h1v3h-1v1h-1v1h-1v1h-1V8H9V7H8V6H7V3h1V2z"
          />
          <path
            fill="#ffa3c7"
            d="M8 3h2v1h1V3h2v3h-1v1h-1v1h-1V7H9V6H8V3z"
          />
          {/* Front heart */}
          <path
            fill="#4a192e"
            d="M2 6h2v1h1V6h2v1h1v3H7v1H6v1H5v1H4v-1H3v-1H2v-1H1V7h1V6z"
          />
          <path
            fill="#ff5c99"
            d="M2 7h2v1h1V7h2v3H6v1H5v1H4v-1H3v-1H2V7z"
          />
          <rect x="2" y="7" width="1" height="1" fill="#ffffff" />
        </>
      )}

      {name === 'letter' && (
        <>
          <rect x="1" y="3" width="14" height="10" fill="#4a192e" />
          <rect x="2" y="4" width="12" height="8" fill="#fff7fb" />
          {/* Envelope flap lines */}
          <rect x="2" y="4" width="2" height="1" fill="#e69ebe" />
          <rect x="4" y="5" width="2" height="1" fill="#e69ebe" />
          <rect x="12" y="4" width="2" height="1" fill="#e69ebe" />
          <rect x="10" y="5" width="2" height="1" fill="#e69ebe" />
          {/* Heart wax seal */}
          <path
            fill="#ff5c99"
            d="M6 6h1v1h2V6h1v2H9v1H7V8H6V6z"
          />
          <rect x="7" y="9" width="2" height="1" fill="#e03e7d" />
        </>
      )}

      {name === 'sparkle' && (
        <>
          <rect x="7" y="1" width="2" height="14" fill="#ff66a1" />
          <rect x="1" y="7" width="14" height="2" fill="#ff66a1" />
          <rect x="5" y="5" width="6" height="6" fill="#ffa8cc" />
          <rect x="6" y="6" width="4" height="4" fill="#ffffff" />
          <rect x="2" y="2" width="2" height="2" fill="#ff99c2" />
          <rect x="12" y="12" width="2" height="2" fill="#ff99c2" />
        </>
      )}

      {name === 'coffee' && (
        <>
          {/* Steam */}
          <rect x="5" y="1" width="1" height="2" fill="#e69ebe" />
          <rect x="8" y="2" width="1" height="2" fill="#e69ebe" />
          {/* Cup outline */}
          <path
            fill="#4a192e"
            d="M3 5h8v2h2v4h-2v2H9v1H5v-1H3V5zm8 3v2h1V8h-1z"
          />
          <rect x="4" y="6" width="6" height="6" fill="#fff5f9" />
          {/*Tiny cup heart*/}
          <rect x="6" y="8" width="2" height="2" fill="#ff66a1" />
        </>
      )}

      {name === 'car' && (
        <>
          <path
            fill="#4a192e"
            d="M4 4h7v2h3v5h-2v2h-2v-2H6v2H4v-2H2V6h2V4z"
          />
          <rect x="5" y="5" width="5" height="2" fill="#dff4ff" />
          <rect x="3" y="7" width="10" height="3" fill="#ff7eb0" />
          <rect x="12" y="8" width="1" height="1" fill="#fff3b0" />
        </>
      )}

      {name === 'cake' && (
        <>
          {/* Berry on top */}
          <rect x="7" y="2" width="2" height="2" fill="#ff3d77" />
          <rect x="7" y="1" width="1" height="1" fill="#2e9e6b" />
          {/* Slice */}
          <path fill="#4a192e" d="M3 5h10v8H3V5z" />
          <rect x="4" y="6" width="8" height="2" fill="#ffffff" />
          <rect x="4" y="8" width="8" height="2" fill="#ffc2da" />
          <rect x="4" y="10" width="8" height="2" fill="#ff85b3" />
        </>
      )}

      {name === 'gift' && (
        <>
          {/* Bow */}
          <path fill="#ff5c99" d="M5 2h2v2H5V2zm4 0h2v2H9V2zM7 3h2v1H7V3z" />
          {/* Box */}
          <rect x="2" y="4" width="12" height="10" fill="#4a192e" />
          <rect x="3" y="5" width="10" height="8" fill="#ffd4e5" />
          <rect x="7" y="5" width="2" height="8" fill="#ff5c99" />
          <rect x="3" y="8" width="10" height="2" fill="#ff5c99" />
        </>
      )}

      {name === 'check' && (
        <path
          fill="#1d784d"
          d="M12 3h2v2h-2v2h-2v2H8v2H6v2H4v-2H2V9h2v2h2V9h2V7h2V5h2V3z"
        />
      )}
    </svg>
  );
}
