// A tiny pub/sub so any component can trigger the on-screen "graffiti" burst
// (scattered confetti-like marks) when a habit is completed, without having
// to render the overlay itself or prop-drill a callback down to every card.

export interface GraffitiEvent {
  x: number;
  y: number;
  color: string;
}

const EVENT = 'habit-graffiti';

export function fireGraffiti(x: number, y: number, color: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<GraffitiEvent>(EVENT, { detail: { x, y, color } }));
}

export function onGraffiti(cb: (e: GraffitiEvent) => void): () => void {
  const handler = (e: Event) => cb((e as CustomEvent<GraffitiEvent>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
