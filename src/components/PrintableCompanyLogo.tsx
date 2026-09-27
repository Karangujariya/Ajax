import React, { useState, useEffect } from 'react';
import { AdrinoVectorLogo } from './AdrinoVectorLogo';

interface PrintableCompanyLogoProps {
  logoUrl?: string;
  className?: string;
  alt?: string;
  fallbackVariant?: 'badge' | 'light' | 'dark';
  showFallbackText?: boolean;
  style?: React.CSSProperties;
}

/**
 * High-Resolution Crisp Printable Company Logo Component.
 * 
 * Renders custom logo image with optimized print CSS attributes if provided.
 * Automatically falls back to 100% crisp vector SVG logo if no URL is specified or if loading fails.
 */
export const PrintableCompanyLogo: React.FC<PrintableCompanyLogoProps> = ({
  logoUrl,
  className = 'w-16 h-16 object-contain',
  alt = 'Company Logo',
  fallbackVariant = 'badge',
  showFallbackText = false,
  style,
}) => {
  const [hasError, setHasError] = useState(false);

  // Reset error state when logoUrl changes
  useEffect(() => {
    setHasError(false);
  }, [logoUrl]);

  if (logoUrl && !hasError) {
    return (
      <img
        src={logoUrl}
        alt={alt}
        onError={() => setHasError(true)}
        className={`object-contain shrink-0 ${className}`}
        style={{
          imageRendering: '-webkit-optimize-contrast',
          shapeRendering: 'geometricPrecision',
          textRendering: 'geometricPrecision',
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
          ...style,
        }}
      />
    );
  }

  return (
    <AdrinoVectorLogo
      className={className}
      variant={fallbackVariant}
      showText={showFallbackText}
    />
  );
};
