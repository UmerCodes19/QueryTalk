/**
 * AtmosphericBackground — Modular layout backdrop.
 * Composes AmbientGlow, ContourOverlay, GrainOverlay, and canvas micro-particles.
 */
import { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import AmbientGlow from './AmbientGlow';
import ContourOverlay from './ContourOverlay';
import GrainOverlay from './GrainOverlay';

export default function AtmosphericBackground({ showContours = false }) {
  const canvasRef = useRef(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Drifting dust particles on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let particles = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Initialize 20 tiny particles
    for (let i = 0; i < 20; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.2 + 0.4,
        speedY: -(Math.random() * 0.12 + 0.04),
        speedX: (Math.random() - 0.5) * 0.08,
        opacity: Math.random() * 0.04 + 0.015,
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const color = isDark ? '225, 232, 228' : '27, 34, 29';

      particles.forEach((p) => {
        p.y += p.speedY;
        p.x += p.speedX;
        
        // Loop bounds
        if (p.y < -10) { 
          p.y = canvas.height + 10; 
          p.x = Math.random() * canvas.width; 
        }
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${p.opacity})`;
        ctx.fill();
      });

      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [isDark]);

  return (
    <div className="fixed inset-0 pointer-events-none select-none" style={{ zIndex: 0 }}>
      {/* 1. Low-opacity rotating mesh backgrounds */}
      <AmbientGlow />

      {/* 2. Concentric circle contour layers */}
      {showContours && <ContourOverlay />}

      {/* 3. Paper-grain SVG turbulence texture */}
      <GrainOverlay />

      {/* 4. Canvas-based dust system */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
