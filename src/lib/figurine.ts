const FIGURINES: Record<string, string> = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞" };

/** Shows the piece letters of an English SAN move as figurines; pawn moves and castling stay as written. */
export function figurine(san: string): string {
  return san.replace(/[KQRBN]/g, (letter) => FIGURINES[letter] ?? letter);
}
