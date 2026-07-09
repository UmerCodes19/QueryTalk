/**
 * StreamingText — Typewriter effect for AI responses.
 * Renders text character by character with a blinking cursor.
 */
import { useState, useEffect, useRef } from 'react';

export default function StreamingText({ text, speed = 18, onComplete, className = '' }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  const indexRef = useRef(0);

  useEffect(() => {
    if (!text) return;
    indexRef.current = 0;
    setDisplayed('');
    setDone(false);

    const interval = setInterval(() => {
      indexRef.current += 1;
      if (indexRef.current >= text.length) {
        setDisplayed(text);
        setDone(true);
        clearInterval(interval);
        onComplete?.();
      } else {
        setDisplayed(text.slice(0, indexRef.current));
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <span className={className}>
      {displayed}
      {!done && (
        <span
          className="inline-block w-[2px] h-[1em] bg-accent ml-0.5 align-text-bottom"
          style={{ animation: 'subtlePulse 1s ease-in-out infinite' }}
        />
      )}
    </span>
  );
}
