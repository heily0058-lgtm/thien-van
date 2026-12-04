import React from 'react';

// Subtle astrophotography-inspired Milky Way backdrop for secondary pages
// Uses layered CSS gradients + crisp SVG pinpoint stars (zero backdrop-filter, zero external image 404s)
const STAR_POINTS: { x: number; y: number; r: number; o: number; warm?: boolean }[] = Array.from(
  { length: 140 },
  (_, i) => {
    // Deterministic spread concentrated subtly along a diagonal Milky Way band
    const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 4.56) * 28411.1234;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const inBand = i < 95;
    const x = r1 * 100;
    // Diagonal band from bottom-left (y=85) to top-right (y=15)
    const bandY = 82 - x * 0.65 + (r2 - 0.5) * 32;
    const y = inBand ? Math.max(2, Math.min(98, bandY)) : r2 * 100;
    const r = i % 11 === 0 ? 1.4 : i % 4 === 0 ? 1.0 : 0.7;
    const o = i % 9 === 0 ? 0.85 : 0.3 + (i % 5) * 0.1;
    return { x, y, r, o, warm: i % 3 === 0 };
  },
);

export const CosmicBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#04060d]"
    >
      {/* Subtle diagonal Milky Way galactic core mist & cool nocturnal outer glow */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            'radial-gradient(ellipse 68% 36% at 54% 46%, rgba(164, 134, 102, 0.14) 0%, rgba(72, 86, 126, 0.08) 42%, rgba(4, 6, 13, 0) 76%)',
            'radial-gradient(ellipse 95% 42% at 50% 48%, rgba(56, 78, 122, 0.14) 0%, rgba(12, 18, 36, 0.08) 52%, rgba(4, 6, 13, 0) 82%)',
            'linear-gradient(148deg, rgba(4, 6, 13, 1) 12%, rgba(16, 22, 42, 0.65) 48%, rgba(4, 6, 13, 1) 88%)',
          ].join(', '),
          transform: 'rotate(-16deg) scale(1.22)',
        }}
      />

      {/* Organic dark cosmic dust rift slicing softly across the diagonal band */}
      <div
        className="absolute inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(ellipse 75% 8% at 52% 47%, rgba(3, 5, 11, 0.82) 0%, rgba(3, 5, 11, 0.45) 55%, rgba(3, 5, 11, 0) 100%)',
          transform: 'rotate(-20deg) scale(1.2)',
        }}
      />

      {/* Crisp SVG pinpoint starfield */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {STAR_POINTS.map((st, idx) => (
          <circle
            key={idx}
            cx={st.x}
            cy={st.y}
            r={st.r * 0.12}
            fill={st.warm ? '#f7e6c4' : '#e2ecff'}
            opacity={st.o}
          />
        ))}
      </svg>
    </div>
  );
};
