import { parseGame, pathTo, type PgnGame } from '@/lib/pgn';
import study from './abierta/estudio.pgn?raw';
import p1 from './abierta/ejercicio-1.pgn?raw';
import p2 from './abierta/ejercicio-2.pgn?raw';
import p3 from './abierta/ejercicio-3.pgn?raw';
import p4 from './abierta/ejercicio-4.pgn?raw';
import p5 from './abierta/ejercicio-5.pgn?raw';
import p6 from './abierta/ejercicio-6.pgn?raw';
import karpov from './abierta/karpov-korchnoi-1978.pgn?raw';
import kasparov from './abierta/kasparov-anand-1995.pgn?raw';

export const ABIERTA_STUDY = parseGame(study);
export const ABIERTA_FAMOUS = [
  { title: 'Kárpov – Korchnói', detail: 'Baguio 1978 · Mundial, partida 8 · C80 · 1–0', intro: 'La primera victoria del match: Kárpov transforma la actividad de sus piezas en un ataque con torres y caballo.', game: parseGame(karpov) },
  { title: 'Kaspárov – Anand', detail: 'Nueva York 1995 · Mundial PCA, partida 10 · C80 · 1–0', intro: 'Kaspárov responde a su derrota anterior con una preparación en la Española Abierta: ofrece una torre y mantiene la iniciativa hasta el final.', game: parseGame(kasparov) },
];
export type StudyExercise = { id: number; game: PgnGame; startId: number; solutionId: number; hint: string };
const positions = [
  { pgn: p1, ply: 20, san: 'Qh4', hint: 'Busca cómo eliminar una pieza atacante con jaque y reducir después la fuerza del ataque mediante cambios.' },
  { pgn: p2, ply: 16, san: 'd5', hint: 'Una torre atacada no siempre tiene que retirarse: compara las capturas centrales y el orden de los cambios.' },
  { pgn: p3, ply: 30, san: 'Bf6', hint: 'Valora una entrega de calidad por casillas fuertes para tu caballo y debilidades permanentes en los peones rivales.' },
  { pgn: p4, ply: 32, san: 'Bd6', hint: 'La actividad y un puesto avanzado pueden compensar material. Mejora tu pieza menos activa sin apresurarte a retirar la torre.' },
  { pgn: p5, ply: 33, san: 'Nxd5', hint: 'Juegan las negras. Busca coordinar tus torres en la columna abierta y reforzar la defensa antes de atender al caballo.' },
  { pgn: p6, ply: 32, san: 'Qc8', hint: 'La dama defiende varios puntos: estudia cómo desviarla aprovechando la columna abierta y los jaques contra el rey central.' },
];
export const ABIERTA_EXERCISES: StudyExercise[] = positions.map((p, i) => {
  const game = parseGame(p.pgn);
  const node = game.nodes.find(n => n.ply === p.ply && n.san === p.san);
  const solutionId = node?.children[0];
  if (!node || solutionId === undefined) throw new Error(`Falta la posición del ejercicio ${i + 1}`);
  return { id: i + 1, game, startId: node.id, solutionId, hint: p.hint };
});

export function exercisePath(exercise: StudyExercise) {
  return pathTo(exercise.game, exercise.startId);
}