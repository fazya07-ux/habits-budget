import React from 'react';
import { Flame, Sparkle } from 'lucide-react';

// Shown the moment the app opens, while the session and cloud data load.
// A ring draws itself in, the brand glyph settles in the middle, and a
// small sparkle catches the light where the ring closes.
export const SplashScreen: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--bg)]">
    <div className="splash-mark" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="splash-ring">
        <circle cx="60" cy="60" r="50" className="splash-ring-track" />
        <circle cx="60" cy="60" r="50" className="splash-ring-draw" />
      </svg>
      <Flame className="splash-glyph" />
      <Sparkle className="splash-glint" />
    </div>
    <p className="text-sm font-medium text-[var(--muted)]">{label ?? 'Getting things ready…'}</p>
  </div>
);
