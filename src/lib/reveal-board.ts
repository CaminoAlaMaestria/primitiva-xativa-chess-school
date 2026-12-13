const BOARD = '[data-board], .kv-board, #chessboard';

/**
 * Lleva la pantalla al tablero que controla un selector de posiciones
 * (diagrama, ejercicio, partida o hito), para no tener que bajar a mano.
 * `from` es el botón pulsado o cualquier elemento cercano al tablero.
 * La búsqueda sube hasta el primer contenedor con tablero y no pasa de un
 * `data-reveal-scope`; si ahí no hay tablero (un hito de solo pregunta) se
 * muestra su `data-reveal-fallback`, nunca el tablero de otra sección.
 */
export function revealBoard(from: Element | null | undefined): void {
  if (!from || typeof window === 'undefined') return;
  let scope: Element | null = from;
  while (scope && !scope.hasAttribute('data-reveal-scope') && !scope.querySelector(BOARD)) scope = scope.parentElement;
  const container = scope;
  if (!container) return;
  // Se espera al siguiente fotograma: el tablero puede volver a pintarse tras el clic.
  window.requestAnimationFrame(() => {
    const board = container.querySelector<HTMLElement>(BOARD) ?? container.querySelector<HTMLElement>('[data-reveal-fallback]');
    if (!board) return;
    const rect = board.getBoundingClientRect();
    if (rect.top >= 0 && rect.bottom <= window.innerHeight) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    board.style.scrollMarginTop = '12px';
    board.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  });
}
