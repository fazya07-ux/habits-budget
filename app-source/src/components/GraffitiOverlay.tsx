import React, { useEffect, useRef, useState } from 'react';
import { Check, Heart, Sparkle, Star, Zap } from 'lucide-react';
import { onGraffiti } from '../lib/graffiti';

const ICONS = [Star, Sparkle, Zap, Heart, Check];
const EXTRA_COLORS = ['#e8b339', '#3a7ca8', '#5fae6e'];

type Kind = 'icon' | 'dot' | 'line';

interface Piece {
  id: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  color: string;
  delay: number;
  drift: number;
  kind: Kind;
  Icon?: (typeof ICONS)[number];
}

let uid = 0;

// Fired from HabitRingCard the instant a habit is completed: scatters a
// quick, colorful burst of marks around the spot that was tapped, like a
// handful of confetti tossed at the screen rather than a single polished
// icon animation.
export const GraffitiOverlay: React.FC = () => {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const reduceMotion = useRef(false);

  useEffect(() => {
    reduceMotion.current =
      typeof window !== 'undefined' &&
      !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(
    () =>
      onGraffiti(({ x, y, color }) => {
        if (reduceMotion.current) return;
        const palette = [color, color, color, ...EXTRA_COLORS];
        const count = 10 + Math.floor(Math.random() * 5);
        const batch: Piece[] = Array.from({ length: count }, () => {
          const angle = Math.random() * Math.PI * 2;
          const dist = 24 + Math.random() * 110;
          const roll = Math.random();
          const kind: Kind = roll < 0.5 ? 'icon' : roll < 0.78 ? 'dot' : 'line';
          return {
            id: uid++,
            x: x + Math.cos(angle) * dist,
            y: y + Math.sin(angle) * dist * 0.8,
            rotate: Math.random() * 150 - 75,
            scale: 0.6 + Math.random() * 0.7,
            color: palette[Math.floor(Math.random() * palette.length)],
            delay: Math.random() * 110,
            drift: Math.random() * 50 - 25,
            kind,
            Icon: kind === 'icon' ? ICONS[Math.floor(Math.random() * ICONS.length)] : undefined,
          };
        });
        setPieces((prev) => [...prev, ...batch]);
        const ids = new Set(batch.map((p) => p.id));
        setTimeout(() => setPieces((prev) => prev.filter((p) => !ids.has(p.id))), 1150);
      }),
    []
  );

  if (pieces.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => {
        const Icon = p.Icon;
        return (
          <span
            key={p.id}
            className="graffiti-piece"
            style={{
              left: p.x,
              top: p.y,
              color: p.color,
              animationDelay: `${p.delay}ms`,
              ['--rot' as string]: `${p.rotate}deg`,
              ['--scale' as string]: p.scale,
              ['--drift' as string]: `${p.drift}px`,
            }}
          >
            {Icon ? (
              <Icon className="h-5 w-5" />
            ) : p.kind === 'dot' ? (
              <span className="graffiti-dot" style={{ background: p.color }} />
            ) : (
              <span className="graffiti-line" style={{ background: p.color }} />
            )}
          </span>
        );
      })}
    </div>
  );
};
