import type { CSSProperties } from 'react';

interface KorusLogoProps {
  size: number;
  className?: string;
  style?: CSSProperties;
  useThemeVar?: boolean;
  ariaLabel?: string;
}

export function KorusLogo({
  size,
  className,
  style,
  useThemeVar = false,
  ariaLabel,
}: KorusLogoProps) {
  const accentProps = useThemeVar ? { style: { fill: 'var(--logo)' } } : { fill: '#1d55d1' };
  const accessibilityProps = ariaLabel
    ? { role: 'img' as const, 'aria-label': ariaLabel }
    : { 'aria-hidden': true as const };

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      style={style}
      {...accessibilityProps}
    >
      <path
        fill="#5fd6c4"
        d="M394.5 40.6C434.2 40.6 471.6 63.4 472.0 106.5C472.2 118.0 469.9 128.9 464.8 139.3C454.5 160.3 432.5 178.6 412.3 189.8C357.4 220.3 288.1 221.3 227.6 235.2C219.3 237.2 211.3 239.3 203.6 243.1C196.8 246.5 188.6 251.5 182.2 255.6C180.6 256.6 177.6 259.0 176.1 259.6C174.9 260.1 173.9 260.4 172.5 260.2C168.2 259.6 169.0 253.9 169.5 250.9C175.3 209.4 227.9 171.3 255.7 142.2C294.6 101.4 331.0 40.4 394.5 40.6Z"
      />
      <path
        {...accentProps}
        d="M356.5 471.3C336.9 471.1 320.1 465.8 302.9 456.5C245.2 425.3 246.4 373.1 216.9 323.6C214.9 320.2 212.6 316.5 210.0 313.5C200.8 303.1 191.0 296.2 181.5 287.0C180.8 286.3 179.6 285.2 179.3 284.2C176.3 275.7 190.0 272.9 195.6 272.3C201.5 271.6 209.5 272.1 215.6 272.6C244.0 275.3 264.9 283.4 291.8 290.7C344.7 304.9 430.4 322.7 441.3 387.4C444.4 405.7 439.9 424.4 428.6 439.2C412.0 461.1 383.4 471.5 356.5 471.3Z"
      />
      <path
        fill="#5fd6c4"
        d="M105.5 460.9C65.8 460.6 34.8 425.0 40.3 385.6C43.3 364.0 59.9 339.7 76.1 325.5C91.0 312.5 108.6 304.9 126.5 296.9C132.9 294.1 139.2 291.3 145.4 287.9C146.9 287.1 152.0 283.6 152.8 283.3C154.0 282.9 154.1 282.7 155.5 282.8C156.6 282.9 158.1 283.7 158.6 284.8C159.2 286.4 158.4 292.4 158.5 294.9C158.9 300.5 159.9 305.9 161.3 311.3C166.6 332.6 173.9 348.7 175.7 371.5C179.1 414.9 153.4 461.2 105.5 460.9Z"
      />
      <path
        {...accentProps}
        d="M143.5 71.2C158.6 71.5 172.4 76.7 182.5 88.1C216.9 126.9 166.5 170.1 154.3 206.8C149.7 220.6 149.6 235.1 150.1 249.5C150.2 253.1 151.6 264.7 150.7 267.2C149.8 269.8 146.9 270.3 144.5 270.3C134.9 270.4 115.6 260.5 107.3 255.1C65.7 227.9 46.1 178.1 63.9 130.4C70.1 114.0 79.6 100.0 93.4 88.9C107.3 77.9 125.6 70.9 143.5 71.2Z"
      />
    </svg>
  );
}

interface StrokeIconProps {
  d: string;
  size?: number;
  viewBox?: string;
  strokeWidth?: number;
  style?: CSSProperties;
}

export function StrokeIcon({
  d,
  size = 18,
  viewBox = '0 0 24 24',
  strokeWidth = 1.8,
  style,
}: StrokeIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: 'none', ...style }}
    >
      <path d={d} />
    </svg>
  );
}
