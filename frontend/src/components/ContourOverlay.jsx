/**
 * ContourOverlay — SVG-based concentric drafting contour circles.
 */
import { useTheme } from '../context/ThemeContext';

export default function ContourOverlay() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const stroke1 = isDark ? 'rgba(47, 169, 104, 0.06)' : 'rgba(31, 122, 77, 0.05)';
  const stroke2 = isDark ? 'rgba(47, 169, 104, 0.04)' : 'rgba(31, 122, 77, 0.03)';
  const stroke3 = isDark ? 'rgba(47, 169, 104, 0.02)' : 'rgba(31, 122, 77, 0.015)';

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none select-none">
      <defs>
        <pattern id="contourGrid" x="0" y="0" width="300" height="300" patternUnits="userSpaceOnUse">
          <circle cx="150" cy="150" r="45" fill="none" stroke={stroke1} strokeWidth="0.5" />
          <circle cx="150" cy="150" r="90" fill="none" stroke={stroke2} strokeWidth="0.5" />
          <circle cx="150" cy="150" r="135" fill="none" stroke={stroke3} strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#contourGrid)" />
    </svg>
  );
}
