/**
 * GrainOverlay — Renders SVG turbulence filter for fine paper-like noise texture.
 */
import { useTheme } from '../context/ThemeContext';

export default function GrainOverlay() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none select-none z-50" style={{ opacity: isDark ? 0.065 : 0.045, mixBlendMode: 'overlay' }}>
      <filter id="grainFilter">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grainFilter)" />
    </svg>
  );
}
