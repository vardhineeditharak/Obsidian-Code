import React from 'react';

export interface BrandMarkProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  className?: string;
}

/**
 * App logo rendered from public/logo.svg.
 */
export function BrandMark({ className = '', ...props }: BrandMarkProps) {
  return (
    <img
      src="/logo.svg"
      alt="Obsidian Code"
      draggable={false}
      className={`opacity-95 ${className}`.trim()}
      {...props}
    />
  );
}

export interface BrandWordmarkProps extends React.HTMLAttributes<HTMLSpanElement> {
  className?: string;
}

/**
 * Renders the "Obsidian Code" wordmark exclusively in the Instrument Serif typeface.
 */
export function BrandWordmark({ className = '', ...props }: BrandWordmarkProps) {
  return (
    <span className={`font-wordmark ${className}`.trim()} {...props}>
      Obsidian Code
    </span>
  );
}
