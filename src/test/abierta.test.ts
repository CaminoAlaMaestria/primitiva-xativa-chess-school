import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { ABIERTA_EXERCISES, ABIERTA_FAMOUS, ABIERTA_STUDY } from '@/data/abierta';
import { FICHAS } from '@/routes/apertura-espanola';

describe('Variante Abierta', () => {
  it('is unlocked in Apertura Española', () => {
    expect(FICHAS.find(f => f.title === 'Variante Abierta')?.to).toBe('/espanola-abierta');
  });
  it('preserves all six diagram exercises', () => {
    expect(ABIERTA_EXERCISES).toHaveLength(6);
  });
  it('includes two famous Open Spanish games won by White', () => {
    expect(ABIERTA_FAMOUS).toHaveLength(2);
    for (const { game } of ABIERTA_FAMOUS) {
      expect(game.headers['Result']).toBe('1-0');
      const opening = game.nodes.find(n => n.ply === 10);
      expect(opening?.san).toBe('Nxe4');
      expect(game.headers['ECO']).toBe('C80');
    }
  });
  const cases = [
    [1, 20, 'Qh4', 'Rxe4+', 'w'],
    [2, 16, 'd5', 'Nxe5', 'w'],
    [3, 30, 'Bf6', 'Rxe6', 'w'],
    [4, 32, 'Bd6', 'Nc5', 'w'],
    [5, 33, 'Nxd5', 'Re8', 'b'],
    [6, 32, 'Qc8', 'Nxb5', 'w'],
  ] as const;
  for (const [id, ply, san, answer, turn] of cases) {
    it(`exercise ${id} matches its uploaded diagram and PGN continuation`, () => {
      const exercise = ABIERTA_EXERCISES.find(ex => ex.id === id);
      expect(exercise).toBeDefined();
      if (!exercise) throw new Error('Missing exercise');
      const start = exercise.game.nodes[exercise.startId];
      expect(start?.ply).toBe(ply);
      expect(start?.san).toBe(san);
      expect(exercise.game.nodes[exercise.solutionId]?.san).toBe(answer);
      expect(new Chess(start?.fen).turn()).toBe(turn);
    });
  }
  it('keeps the study variations', () => {
    expect(ABIERTA_STUDY.nodes.some(n => n.children.length > 1)).toBe(true);
    expect(ABIERTA_STUDY.nodes.some(n => n.san === 'Bxh7+')).toBe(true);
  });
});