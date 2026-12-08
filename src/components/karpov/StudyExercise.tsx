import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { ArrowUpDown, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { figurine } from '@/lib/figurine';
import { InteractiveBoard } from './PgnBoard';
import { PgnStudyViewer } from './PgnStudyViewer';
import type { StudyExercise } from '@/data/abierta';

export function StudyExerciseBoard({ exercise }: { exercise: StudyExercise }) {
  const [solved, setSolved] = useState(false);
  const [selected, setSelected] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState(false);
  const start = exercise.game.nodes[exercise.startId];
  const solution = exercise.game.nodes[exercise.solutionId];
  const chess = useMemo(() => new Chess(start?.fen), [start?.fen]);
  useEffect(() => {
    try { setSolved(localStorage.getItem(`abierta:solved:${exercise.id}`) === 'true'); } catch { /* Storage may be unavailable. */ }
  }, [exercise.id]);
  if (!start || !solution) return null;
  const choose = (name: string) => {
    const square = name as Square;
    if (selected) {
      let move;
      try { move = chess.move({ from: selected, to: square }); } catch { move = null; }
      if (move) {
        chess.undo();
        if (move.san === solution.san) {
          setSolved(true);
          try { localStorage.setItem(`abierta:solved:${exercise.id}`, 'true'); } catch { /* Still playable. */ }
        } else { setWrong(true); }
        setSelected(null);
        return;
      }
    }
    setSelected(chess.get(square)?.color === chess.turn() ? square : null);
  };
  return <div className="space-y-5">
    <h3 className="font-display text-xl font-bold">Ejercicio {exercise.id}</h3>
    {solved ? <>
      <p role="status" className="text-lg font-semibold text-primary">¡Correcto! {figurine(solution.san)}</p>
      <PgnStudyViewer game={exercise.game} studyId={`abierta-exercise-${exercise.id}`} initialNodeId={exercise.solutionId} />
    </> : <div className="grid gap-6 lg:grid-cols-[minmax(0,500px)_1fr]">
      <div>
        <InteractiveBoard fen={start.fen} lastMove={start} flipped={flipped} selected={selected} onSquareClick={choose} />
        <div className="mt-3 flex justify-center gap-2">
          <Button variant="outline" size="icon" title="Girar tablero" aria-label="Girar tablero del ejercicio" onClick={() => setFlipped(v => !v)}><ArrowUpDown /></Button>
        </div>
      </div>
      <div className="space-y-4">
        <p className="text-xl font-semibold">Juegan las {chess.turn() === 'w' ? 'blancas' : 'negras'}. Encuentra la continuación.</p>
        <Button variant="outline" onClick={() => setHint(v => !v)}><Lightbulb />Pista</Button>
        {wrong && <p role="status" className="text-destructive">No es la continuación del estudio. Inténtalo de nuevo.</p>}
        {hint && <p className="text-lg leading-relaxed">{exercise.hint}</p>}
      </div>
    </div>}
  </div>;
}