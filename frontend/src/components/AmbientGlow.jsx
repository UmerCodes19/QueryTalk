/**
 * AmbientGlow — Rotating low-opacity radial mesh gradients.
 * Internal design philosophy: Botanical drafting table.
 */
import { useTheme } from '../context/ThemeContext';

export default function AmbientGlow() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const glowColor1 = isDark ? 'rgba(47, 169, 104, 0.09)' : 'rgba(31, 122, 77, 0.055)';
  const glowColor2 = isDark ? 'rgba(129, 140, 248, 0.07)' : 'rgba(99, 102, 241, 0.045)';
  const centerGlow = isDark ? 'rgba(47, 169, 104, 0.05)' : 'rgba(31, 122, 77, 0.035)';

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Mesh Layer 1 */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 80% 60% at 15% 25%, ${glowColor1}, transparent), radial-gradient(ellipse 65% 85% at 85% 75%, ${glowColor2}, transparent)`,
          animation: 'meshDrift 70s ease-in-out infinite',
        }}
      />

      {/* Mesh Layer 2 */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 75% 55% at 75% 15%, ${glowColor2}, transparent), radial-gradient(ellipse 55% 75% at 25% 85%, ${glowColor1}, transparent)`,
          animation: 'meshDrift2 85s ease-in-out infinite',
        }}
      />

      {/* Vignette Center Glow */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 60% 45% at 50% 50%, ${centerGlow}, transparent 75%)`,
        }}
      />
    </div>
  );
}
