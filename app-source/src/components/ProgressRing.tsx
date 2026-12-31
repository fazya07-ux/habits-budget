import React from 'react';

interface ProgressRingProps {
  pct: number; // 0..1
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  pct,
  size = 128,
  stroke = 11,
  color = 'var(--habits)',
  label,
  sublabel,
}) => {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(pct) ? pct : 0));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = clamped * circ;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0 select-none"
      role="img"
      aria-label={label || `${Math.round(clamped * 100)}% complete`}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--line-soft)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circ}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="transition-[stroke-dasharray] duration-300 ease-out"
      />
      <text
        x="50%"
        y={sublabel ? '47%' : '52%'}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="var(--text)"
        fontFamily="var(--font-display)"
        fontWeight="700"
        fontSize={Math.round(size * 0.21)}
      >
        {label ?? `${Math.round(clamped * 100)}%`}
      </text>
      {sublabel && (
        <text
          x="50%"
          y="63%"
          textAnchor="middle"
          dominantBaseline="middle"
          fill="var(--muted)"
          fontSize={Math.max(10, Math.round(size * 0.09))}
        >
          {sublabel}
        </text>
      )}
    </svg>
  );
};
