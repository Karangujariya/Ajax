import React from 'react';

interface AdrinoVectorLogoProps {
  className?: string;
  size?: number | string;
  variant?: 'light' | 'dark' | 'orange' | 'badge';
  showText?: boolean;
}

/**
 * Ultra-high-resolution, vector-crisp Corporate Logo Component for Adrino Heavy Machinery ERP.
 * Renders flawlessly at any print DPI without raster pixelation or jpeg blur.
 */
export const AdrinoVectorLogo: React.FC<AdrinoVectorLogoProps> = ({
  className = 'w-14 h-14',
  size,
  variant = 'badge',
  showText = false,
}) => {
  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={size ? { width: size, height: size } : undefined}
    >
      <svg
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-contain"
        style={{ shapeRendering: 'geometricPrecision', textRendering: 'geometricPrecision' }}
      >
        <defs>
          <linearGradient id="adrino_gold_grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="50%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>

          <linearGradient id="adrino_dark_badge" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          <linearGradient id="adrino_blade_shine" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FED7AA" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>

          <filter id="adrino_subtle_shadow" x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.25" />
          </filter>
        </defs>

        {/* Shield / Outer Container */}
        {variant === 'badge' ? (
          <rect
            x="8"
            y="8"
            width="184"
            height="184"
            rx="36"
            fill="url(#adrino_dark_badge)"
            stroke="#EA580C"
            strokeWidth="3"
            filter="url(#adrino_subtle_shadow)"
          />
        ) : (
          <rect
            x="8"
            y="8"
            width="184"
            height="184"
            rx="36"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="2"
          />
        )}

        {/* Geometric Heavy Machine "A" / Mixer Crane Geometry */}
        <g transform="translate(100, 92)">
          {/* Main Left Pillar (Industrial Heavy Angle) */}
          <path
            d="M -44 48 L -14 -46 L 14 -46 L -16 48 Z"
            fill="url(#adrino_gold_grad)"
          />
          
          {/* Right Pillar */}
          <path
            d="M 16 48 L -14 -46 L 14 -46 L 44 48 Z"
            fill="url(#adrino_blade_shine)"
          />

          {/* Heavy Machinery Crossbar / Bucket Arm */}
          <path
            d="M -30 14 L 30 14 L 24 28 L -24 28 Z"
            fill="#FFFFFF"
          />

          {/* Top Apex Crown Accent */}
          <polygon
            points="0,-52 16,-46 -16,-46"
            fill="#FB923C"
          />

          {/* Concrete / Fleet Mechanical Gear Teeth Accents at Base */}
          <rect x="-42" y="44" width="10" height="6" rx="2" fill="#FB923C" />
          <rect x="32" y="44" width="10" height="6" rx="2" fill="#FB923C" />
          <rect x="-5" y="44" width="10" height="6" rx="2" fill="#EA580C" />
        </g>

        {/* Corporate Wordmark */}
        <text
          x="100"
          y="172"
          textAnchor="middle"
          fill={variant === 'badge' ? '#FFFFFF' : '#0F172A'}
          fontFamily="'Outfit', system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="22"
          letterSpacing="4"
        >
          ADRINO
        </text>

        {/* Sub-tier Gold Dot Accents */}
        <circle cx="28" cy="166" r="2.5" fill="#FB923C" />
        <circle cx="172" cy="166" r="2.5" fill="#FB923C" />
      </svg>
    </div>
  );
};
