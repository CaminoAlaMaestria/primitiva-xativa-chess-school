import { Chess } from 'chess.js';
import { supabase } from '@/integrations/supabase/client';
import {
  analyzePositionOffline,
  flushPendingLessonMoves,
  formatEvalScore,
  LessonMarksController,
  readPendingLessonMoves,
  saveLessonMovesOfflineFirst,
} from '@/lib/lesson-marks';
import { figurine } from '@/lib/figurine';
import { revealBoard } from '@/lib/reveal-board';
import p1 from '@/assets/tablero/pagina-1.jpg.asset.json';
import p2 from '@/assets/tablero/pagina-2.jpg.asset.json';
import p3 from '@/assets/tablero/pagina-3.jpg.asset.json';
import p4 from '@/assets/tablero/pagina-4.jpg.asset.json';
import p5 from '@/assets/tablero/ejercicios.jpg.asset.json';
const SOURCE_PAGES = [p1.url, p2.url, p3.url, p4.url, p5.url];
const SOURCE_TITLES = { 5: 'Ejercicios 1 · Nivel básico' };
import bakedPositions from './baked-positions.json';
import { parseStoredObject, sanitizeBoardStyle, sanitizePositions, sanitizeTexts } from '@/lesson/storage.js';

// Los diagramas de iniciación no siempre tienen reyes (tablero vacío, solo peones):
// se cargan sin la validación completa de chess.js.
const mkChess = (fen) => new Chess(fen, { skipValidation: true });
const hasBothKings = (fen) => { const b = String(fen).split(' ')[0]; return b.split('K').length === 2 && b.split('k').length === 2; };
const NO_KINGS_MSG = 'El motor necesita un rey de cada color en el tablero.';
// La clave interna cumple la norma de claves de la nube; `label` es el nombre del diagrama en el material.
const labelOf = (key) => (positions[key] && positions[key].label) || key;
const boardMarks = new LessonMarksController('el-tablero-y-los-peones', () => MARK_PRESETS);
let cancelMainEng = null;
const sectionEngCancel = { ejercicio: null, partida: null };

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const lessonUnits = {
 "tablero": {
  "number": "01",
  "title": "El tablero: filas, columnas y casillas",
  "page": "Página 1 · Diagramas B1 y B1a",
  "text": "El tablero es un cuadrado de 64 casillas, ocho por lado, blancas y negras alternativamente. Los números del 1 al 8 indican las <b>filas</b> y las letras de la a a la h, las <b>columnas</b>. Igual que en el juego de los barquitos, cada casilla tiene nombre y apellido: la letra de su columna y el número de su fila. Filas y columnas se cuentan desde la primera casilla izquierda del lado de las blancas, y los diagramas se ven siempre desde el punto de vista de las blancas.",
  "question": "Señala en el tablero vacío las casillas c5 y c6. ¿De qué color es cada una?",
  "points": [
   "<b>Atención:</b> el tablero se coloca de modo que cada jugador tenga una casilla blanca en su esquina derecha.",
   "Ocho filas (horizontales, del 1 al 8) y ocho columnas (verticales, de la a a la h).",
   "Cada casilla se nombra con la letra de su columna y el número de su fila: a1, e4, h8…"
  ],
  "position": "B1",
  "audio": "",
  "audioLabel": ""
 },
 "centro": {
  "number": "02",
  "title": "Centro, flancos, campos y diagonales",
  "page": "Páginas 1–2 · Diagramas B2, B2a, B2b y B3",
  "text": "Las casillas d4, e4, d5 y e5 forman el <b>centro clásico</b>; el cuadrado c3-c6-f3-f6 es el <b>centro ampliado</b>. Dominar el centro supone una ventaja considerable, porque desde él las piezas son más activas: dominan mayor número de casillas. Una frontera imaginaria entre las columnas d y e separa el <b>flanco de dama</b> (izquierda) del <b>flanco de rey</b> (derecha); las cuatro primeras filas son el <b>campo blanco</b> y las cuatro últimas, el <b>campo negro</b>.",
  "question": "¿Por qué una pieza situada en el centro es más activa que una situada en una esquina?",
  "points": [
   "Centro clásico: d4, e4, d5 y e5. Centro ampliado: de c3 a f6.",
   "Flanco de rey: columnas e–h, donde empiezan los reyes. Flanco de dama: columnas a–d.",
   "Las dos diagonales más largas (a1-h8 y h1-a8) se llaman <b>grandes diagonales</b>."
  ],
  "position": "B2",
  "audio": "",
  "audioLabel": ""
 },
 "inicial": {
  "number": "03",
  "title": "La posición inicial y la partida",
  "page": "Páginas 2–3 · Diagrama B4",
  "text": "En el tablero hay 32 piezas, 16 de cada color: un rey, una dama, dos torres, dos alfiles, dos caballos y ocho peones. Para anotar basta anteponer la figurita de la pieza (o su inicial) al nombre de la casilla que ocupa. Al combate se le llama <b>partida</b> y consta de <b>jugadas</b>: empiezan siempre las blancas y después se juega alternativamente; no se puede pasar el turno. Solo se mueve una pieza cada vez (salvo en el enroque) y, al ocupar una casilla con pieza enemiga, esta se <b>captura</b> y se retira del tablero.",
  "question": "Coloca de memoria la dama y el rey de cada bando. ¿Qué dos trucos te ayudan a no equivocarte?",
  "points": [
   "<b>Recuerde:</b> ambas damas se sitúan en la columna d y en una casilla de su mismo color; los reyes, no.",
   "Torres en los rincones, caballos a su lado, alfiles a continuación; los peones en la segunda y la séptima fila.",
   "<b>Regla importante:</b> «pieza tocada, pieza jugada». Para centrar una pieza en su casilla hay que decir antes «compongo»."
  ],
  "position": "B4",
  "audio": "",
  "audioLabel": ""
 },
 "peones": {
  "number": "04",
  "title": "Los peones",
  "page": "Páginas 3–4 · Diagramas B5, B6, B6a y B7",
  "text": "Los peones son la infantería del ajedrez: nunca retroceden. Avanzan una sola casilla por su columna, pero desde su posición inicial (segunda fila los blancos, séptima los negros) pueden avanzar una o dos, a elección del jugador. Es la única pieza que no toma como juega: <b>captura en diagonal</b>, una casilla hacia delante, y pasa a la columna vecina. Si encuentra un obstáculo en su columna, propio o ajeno, queda bloqueado. Su jugada se anota sin inicial ni figurita: e4, d5; las capturas llevan el signo x: exd5.",
  "question": "En B6, ¿qué capturas son posibles para cada bando y cómo se anotan?",
  "points": [
   "Avance: una casilla; una o dos desde la casilla inicial. Es ilegal mover dos peones a la vez.",
   "Captura: en diagonal, una casilla hacia delante (exd5, dxe4).",
   "<b>El gran premio:</b> el peón que llega a la última fila se transforma en otra pieza de su color, excepto el rey; casi siempre en dama."
  ],
  "position": "B5",
  "audio": "",
  "audioLabel": ""
 }
};

const positions = {
 "B1": {
  "page": 1,
  "title": "El tablero vacío",
  "subtitle": "Filas y columnas",
  "fen": "8/8/8/8/8/8/8/8 w - - 0 1",
  "unit": "tablero",
  "line": [],
  "note": "<b>Filas y columnas:</b> los números de la izquierda, del 1 al 8, indican las filas; las letras de abajo, de la a a la h, las columnas. El tablero tiene ocho horizontales: la primera, de a1 a h1; la segunda, de a2 a h2; la tercera, de a3 a h3, etc."
 },
 "B101": {
  "label": "B1a",
  "page": 1,
  "title": "El nombre de cada casilla",
  "subtitle": "Letra de la columna y número de la fila",
  "fen": "8/8/8/8/8/8/8/8 w - - 0 1",
  "unit": "tablero",
  "line": [],
  "names": true,
  "note": "<b>Nombre y apellido:</b> cada casilla se designa con la letra que le corresponde por su columna y el número de su fila, como en el juego de los barquitos (c5, tocado; c6, hundido)."
 },
 "B2": {
  "page": 2,
  "title": "Centro y centro ampliado",
  "subtitle": "d4, e4, d5, e5 · de c3 a f6",
  "fen": "8/8/8/8/8/8/8/8 w - - 0 1",
  "unit": "centro",
  "line": [],
  "tints": {
   "gold": [
    "d4",
    "d5",
    "e4",
    "e5"
   ],
   "teal": [
    "c3",
    "c4",
    "c5",
    "c6",
    "d3",
    "d6",
    "e3",
    "e6",
    "f3",
    "f4",
    "f5",
    "f6"
   ]
  },
  "captions": [
   {
    "text": "Centro",
    "from": "d5",
    "to": "e4"
   },
   {
    "text": "Centro ampliado",
    "from": "c3",
    "to": "f3"
   }
  ],
  "note": "<b>Centro clásico:</b> el cuadrado formado por d4, e4, d5 y e5. El cuadrado c3-c6-f3-f6 recibe el nombre de <b>centro ampliado</b>. Dominar el centro supone una ventaja considerable: desde él las piezas dominan mayor número de casillas."
 },
 "B201": {
  "label": "B2a",
  "page": 2,
  "title": "Flanco de dama y flanco de rey",
  "subtitle": "Frontera entre las columnas d y e",
  "fen": "8/8/8/8/8/8/8/8 w - - 0 1",
  "unit": "centro",
  "line": [],
  "tints": {
   "teal": [
    "a1",
    "a2",
    "a3",
    "a4",
    "a5",
    "a6",
    "a7",
    "a8",
    "b1",
    "b2",
    "b3",
    "b4",
    "b5",
    "b6",
    "b7",
    "b8",
    "c1",
    "c2",
    "c3",
    "c4",
    "c5",
    "c6",
    "c7",
    "c8",
    "d1",
    "d2",
    "d3",
    "d4",
    "d5",
    "d6",
    "d7",
    "d8"
   ],
   "gold": [
    "e1",
    "e2",
    "e3",
    "e4",
    "e5",
    "e6",
    "e7",
    "e8",
    "f1",
    "f2",
    "f3",
    "f4",
    "f5",
    "f6",
    "f7",
    "f8",
    "g1",
    "g2",
    "g3",
    "g4",
    "g5",
    "g6",
    "g7",
    "g8",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "h7",
    "h8"
   ]
  },
  "captions": [
   {
    "text": "Flanco de dama",
    "from": "a5",
    "to": "d4"
   },
   {
    "text": "Flanco de rey",
    "from": "e5",
    "to": "h4"
   }
  ],
  "note": "<b>Dos mitades:</b> la mitad derecha, desde la perspectiva de las blancas, es el <b>flanco de rey</b>, porque en ella están los reyes al principio de la partida; la de la izquierda es el <b>flanco de dama</b>."
 },
 "B202": {
  "label": "B2b",
  "page": 2,
  "title": "Campo blanco y campo negro",
  "subtitle": "Cuatro filas para cada bando",
  "fen": "8/8/8/8/8/8/8/8 w - - 0 1",
  "unit": "centro",
  "line": [],
  "tints": {
   "gold": [
    "a1",
    "a2",
    "a3",
    "a4",
    "b1",
    "b2",
    "b3",
    "b4",
    "c1",
    "c2",
    "c3",
    "c4",
    "d1",
    "d2",
    "d3",
    "d4",
    "e1",
    "e2",
    "e3",
    "e4",
    "f1",
    "f2",
    "f3",
    "f4",
    "g1",
    "g2",
    "g3",
    "g4",
    "h1",
    "h2",
    "h3",
    "h4"
   ],
   "teal": [
    "a5",
    "a6",
    "a7",
    "a8",
    "b5",
    "b6",
    "b7",
    "b8",
    "c5",
    "c6",
    "c7",
    "c8",
    "d5",
    "d6",
    "d7",
    "d8",
    "e5",
    "e6",
    "e7",
    "e8",
    "f5",
    "f6",
    "f7",
    "f8",
    "g5",
    "g6",
    "g7",
    "g8",
    "h5",
    "h6",
    "h7",
    "h8"
   ]
  },
  "captions": [
   {
    "text": "Campo negro",
    "from": "b6",
    "to": "g6"
   },
   {
    "text": "Campo blanco",
    "from": "b3",
    "to": "g3"
   }
  ],
  "note": "<b>División horizontal:</b> las cuatro primeras filas forman el <b>campo blanco</b> y las cuatro últimas, el <b>campo negro</b>."
 },
 "B3": {
  "page": 2,
  "title": "Las diagonales",
  "subtitle": "a1-h8, a5-d8, f1-h3 y a8-h1",
  "fen": "8/8/8/8/8/8/8/8 w - - 0 1",
  "unit": "centro",
  "line": [],
  "note": "<b>Diagonales:</b> se han trazado a1-h8, a5-d8, f1-h3 y a8-h1. Las dos más largas (a1-h8 y h1-a8) reciben el nombre de <b>grandes diagonales</b>."
 },
 "B4": {
  "page": 3,
  "title": "La posición inicial",
  "subtitle": "32 piezas, 16 de cada color",
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "unit": "inicial",
  "line": [],
  "note": "<b>Blancas:</b> ♖a1, ♘b1, ♗c1, ♕d1, ♔e1, ♗f1, ♘g1, ♖h1 y peones en a2, b2, c2, d2, e2, f2, g2 y h2. <b>Negras:</b> ♜a8, ♞b8, ♝c8, ♛d8, ♚e8, ♝f8, ♞g8, ♜h8 y peones en a7, b7, c7, d7, e7, f7, g7 y h7. Ambas damas van en la columna d y en casilla de su color."
 },
 "B5": {
  "page": 4,
  "title": "El avance del peón",
  "subtitle": "Una o dos casillas desde la posición inicial",
  "fen": "8/2p5/8/8/8/8/4P3/8 w - - 0 1",
  "unit": "peones",
  "line": [
   "e2e4",
   "c7c5"
  ],
  "note": "<b>Primer movimiento:</b> el peón blanco de e2 puede avanzar dos pasos (a e4) o uno solo (a e3). El peón negro de c7 puede avanzar a c6 o a c5. En cualquier otra fila los peones avanzan de una en una."
 },
 "B6": {
  "page": 4,
  "title": "La captura del peón",
  "subtitle": "En diagonal, una casilla hacia delante",
  "fen": "8/8/8/3p4/4P3/8/8/8 w - - 0 1",
  "unit": "peones",
  "line": [
   "e4d5"
  ],
  "note": "<b>Las capturas se indican con el signo x:</b> las blancas pueden jugar exd5 y las negras dxe4. Tras la captura, el peón sigue avanzando por su nueva columna hasta que efectúe otra captura."
 },
 "B601": {
  "label": "B6a",
  "page": 4,
  "title": "Tras la captura exd5",
  "subtitle": "El peón blanco ha capturado al negro",
  "fen": "8/8/8/3P4/8/8/8/8 w - - 0 1",
  "unit": "peones",
  "line": [],
  "note": "<b>Resultado de exd5:</b> el peón blanco ocupa el lugar del peón capturado y ahora avanza por la columna d."
 },
 "B7": {
  "page": 4,
  "title": "Peones bloqueados",
  "subtitle": "g4 y g5 · b3 y b4",
  "fen": "8/8/8/6p1/1p4P1/1P6/8/8 w - - 0 1",
  "unit": "peones",
  "line": [],
  "note": "<b>Obstáculo en la columna:</b> si el peón se topa con una pieza, propia o ajena, se queda donde está. Los peones de g4 y g5 se inmovilizan el uno al otro, lo mismo que los de b3 y b4."
 },
 "B8": {
  "page": 0,
  "group": "ejercicio",
  "fen": "rbnqknbr/pppppppp/8/8/8/8/PPPPPPPP/RBNQKNBR w - - 0 1",
  "line": [],
  "title": "5 · ¿Posición inicial correcta?",
  "subtitle": "Diagrama B8",
  "question": "¿Es correcta esta disposición de las piezas al comienzo de la partida? ¿Por qué?",
  "solution": "No. Alfiles y caballos tienen intercambiadas sus posiciones.",
  "note": "¿Es correcta esta disposición de las piezas al comienzo de la partida? ¿Por qué?"
 },
 "B9": {
  "page": 0,
  "group": "ejercicio",
  "fen": "8/8/8/8/8/8/8/8 w - - 0 1",
  "line": [],
  "title": "6 · Dos diagonales",
  "subtitle": "Diagrama B9",
  "question": "¿Qué casillas componen las dos diagonales marcadas en este diagrama?",
  "solution": "a4, b5, c6, d7 y e8 (diagonal a4-e8), y c1, d2, e3, f4, g5 y h6 (diagonal c1-h6).",
  "note": "¿Qué casillas componen las dos diagonales marcadas en este diagrama?"
 },
 "B10": {
  "page": 0,
  "group": "ejercicio",
  "fen": "8/5p2/8/8/8/1P6/8/8 w - - 0 1",
  "line": [],
  "title": "7 · ¿Uno o dos pasos?",
  "subtitle": "Diagrama B10",
  "question": "¿Puede el peón blanco jugar, en un solo movimiento, a b5? ¿Puede el peón negro avanzar hasta f5 en un solo movimiento?",
  "solution": "El peón blanco no puede jugar a b5 en un solo movimiento, puesto que ya ha jugado, pero el peón negro sí puede llegar a f5 en una sola jugada, porque aún no ha jugado.",
  "note": "¿Puede el peón blanco jugar, en un solo movimiento, a b5? ¿Puede el peón negro avanzar hasta f5 en un solo movimiento?"
 },
 "B11": {
  "page": 0,
  "group": "ejercicio",
  "fen": "8/2p5/1P1P4/8/8/8/8/8 b - - 0 1",
  "line": [],
  "title": "8 · Las jugadas del peón",
  "subtitle": "Diagrama B11 · juegan negras",
  "question": "¿Qué jugadas puede realizar el peón negro?",
  "solution": "El peón de c7 dispone de cuatro jugadas distintas: capturar el peón b, capturar el peón d, avanzar a c6 y avanzar a c5.",
  "note": "¿Qué jugadas puede realizar el peón negro?"
 }
};
const MARK_PRESETS = {"B3:0": {"arrows": [{"from": "a1", "to": "h8", "color": "Y"}, {"from": "a8", "to": "h1", "color": "Y"}, {"from": "a5", "to": "d8", "color": "B"}, {"from": "f1", "to": "h3", "color": "B"}], "squares": []}, "B5:0": {"arrows": [{"from": "e2", "to": "e4", "color": "G"}, {"from": "c7", "to": "c5", "color": "G"}], "squares": []}, "B9:0": {"arrows": [{"from": "a4", "to": "e8", "color": "Y"}, {"from": "c1", "to": "h6", "color": "B"}], "squares": []}, "ejercicio:B9:0": {"arrows": [{"from": "a4", "to": "e8", "color": "Y"}, {"from": "c1", "to": "h6", "color": "B"}], "squares": []}};
const originalMoves = Object.fromEntries(Object.entries(positions).map(([key, position]) => [key, position.moves ? [...position.moves] : []]));
const originalFens = Object.fromEntries(Object.entries(positions).map(([key, position]) => [key, position.fen]));
const originalLines = Object.fromEntries(Object.entries(positions).map(([key, position]) => [key, [...position.line]]));

function readStored(key, fallback) {
  try {
    const parsed = parseStoredObject(localStorage.getItem(key));
    return parsed === null ? fallback : parsed;
  } catch { return fallback; }
}
function writeStored(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* almacenamiento no disponible */ }
}

const { positions: storedPositions, changed: storedChanged } = sanitizePositions(
  readStored('tablero-peones-positions', {}),
  Object.keys(positions),
  fen => validityOf(fen) === null
);
Object.entries(storedPositions).forEach(([key, value]) => {
  positions[key].fen = value.fen;
  positions[key].line = [];
});
if (storedChanged) writeStored('tablero-peones-positions', storedPositions);

let activeUnit = 'tablero';
let activePosition = 'B1';
let baseFen = positions[activePosition].fen;
let game;
try { game = mkChess(baseFen); } catch { baseFen = originalFens[activePosition]; positions[activePosition].fen = baseFen; game = mkChess(baseFen); }
let orientation = 'white';
let selectedSquare = null;
let selectedMoves = [];
let isReplaying = false;
// Partida anotada del diagrama activo: [{ uci, san, nag }] y cursor = jugadas mostradas.
let lineMoves = [];
let cursor = 0;
const NAGS = ['!', '!!', '?', '??', '!?', '?!'];
function sanitizeMoves(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  try {
    const g = mkChess(baseFen);
    for (const m of raw) {
      if (!m || typeof m.uci !== 'string') break;
      const mv = g.move({ from: m.uci.slice(0,2), to: m.uci.slice(2,4), promotion: m.uci[4] || 'q' });
      if (!mv) break;
      out.push({ uci: m.uci, san: mv.san, nag: NAGS.includes(m.nag) ? m.nag : '' });
    }
  } catch { /* jugada no válida: se corta la línea */ }
  return out;
}
function goToPly(ply) {
  if (isReplaying) return;
  cursor = Math.max(0, Math.min(ply, lineMoves.length));
  game = mkChess(baseFen);
  for (const m of lineMoves.slice(0, cursor)) game.move({ from: m.uci.slice(0,2), to: m.uci.slice(2,4), promotion: m.uci[4] || 'q' });
  selectedSquare = null; selectedMoves = [];
  const cur = lineMoves[cursor - 1];
  $('#boardHint').textContent = cur ? `Jugada ${Math.ceil(cursor/2)}: ${figurine(cur.san)}${cur.nag}` : 'Posición inicial del diagrama.';
  renderBoard();
  clearEngineDisplay('La posición ha cambiado. Vuelve a analizar cuando tengas un nuevo plan.');
}
function setNag(nag) {
  const m = lineMoves[cursor - 1];
  if (!m) { $('#boardHint').textContent = 'Selecciona primero una jugada.'; return; }
  m.nag = m.nag === nag ? '' : nag;
  renderMoveLog();
}
function saveMoves() {
  const key = activePosition;
  const moves = lineMoves.map(({ uci, nag }) => ({ uci, nag }));
  positions[key].moves = moves;
  $('#movesStatus').textContent = 'Guardando partida…';
  saveLessonMovesOfflineFirst('el-tablero-y-los-peones', key, positions[key].fen, moves).then((res) => {
    $('#movesStatus').textContent = res.cloud
      ? `Partida de ${labelOf(key)} guardada aquí y en la nube.`
      : `Partida de ${labelOf(key)} guardada localmente · se subirá al volver internet.`;
  });
}
let boardEditMode = false;
let editTool = null;
let textEditMode = false;
let engine = null;
let engineReady = false;
let engineLines = new Map();
let currentDepth = 12;
let sourcePage = 1;
let boardSettings = sanitizeBoardStyle(readStored('tablero-peones-board-style', {}));
const textOverrides = sanitizeTexts(readStored('tablero-peones-texts', {}), Object.keys(lessonUnits));

// Las rutas se calculan desde el documento para funcionar igual en Vite, Lovable y una vista previa estática.
function assetUrl(path) {
  return new URL(path, document.baseURI).toString();
}
function pieceImage(piece) {
  const color = piece.color === 'w' ? 'w' : 'b';
  return assetUrl(`assets/pieces/${boardSettings.theme}/${color}${piece.type.toUpperCase()}.svg`);
}

function applyBoardStyle() {
  document.documentElement.style.setProperty('--cream-square', boardSettings.light);
  document.documentElement.style.setProperty('--blue-square', boardSettings.dark);
  const lightInput = $('#lightSquareColor');
  const darkInput = $('#darkSquareColor');
  const themeSelect = $('#pieceTheme');
  if (lightInput) lightInput.value = boardSettings.light;
  if (darkInput) darkInput.value = boardSettings.dark;
  if (themeSelect) themeSelect.value = boardSettings.theme;
  renderPiecePalette();
  renderBoard();
}

function saveBoardStyle() {
  writeStored('tablero-peones-board-style', boardSettings);
}

function displaySide() {
  return game.turn() === 'w' ? 'Blancas' : 'Negras';
}

function getBoardSquares() {
  const files = orientation === 'white' ? ['a','b','c','d','e','f','g','h'] : ['h','g','f','e','d','c','b','a'];
  const ranks = orientation === 'white' ? [8,7,6,5,4,3,2,1] : [1,2,3,4,5,6,7,8];
  return ranks.flatMap(rank => files.map(file => `${file}${rank}`));
}

function colorFor(square) {
  const files = 'abcdefgh';
  return ((files.indexOf(square[0]) + Number(square[1])) % 2 === 1) ? 'dark' : 'light';
}

let mainEng = false, mainEngFen = '';
function updateMainEngine(force) {
  const out = document.getElementById('mainEngOut'), btn = document.getElementById('mainEngToggle');
  if (!out || !btn) return;
  btn.textContent = mainEng ? 'Activado' : 'Desactivado'; btn.classList.toggle('on', mainEng);
  if (!mainEng) {
    if (cancelMainEng) { cancelMainEng(); cancelMainEng = null; }
    out.textContent = 'Motor apagado.';
    mainEngFen = '';
    return;
  }
  const reqFen = game.fen(); if (!force && reqFen === mainEngFen) return; mainEngFen = reqFen;
  if (cancelMainEng) { cancelMainEng(); cancelMainEng = null; }
  if (!hasBothKings(reqFen)) { out.textContent = NO_KINGS_MSG; return; }
  out.textContent = 'Analizando localmente sin conexión…';
  cancelMainEng = analyzePositionOffline(
    reqFen,
    13,
    (ev) => {
      if (!mainEng || mainEngFen !== reqFen) return;
      const score = formatEvalScore(ev);
      const tail = ev.terminal ? '' : `<span>Mejor línea: ${ev.line.map(figurine).join(' ')} (prof. ${ev.depth})</span>`;
      out.innerHTML = `<b class="kv-eng-score">${score}</b>${tail}`;
    },
    (err) => {
      if (mainEng && mainEngFen === reqFen) out.textContent = err || 'No se pudo analizar la posición.';
    },
  );
}
function renderBoard() {
  setTimeout(() => updateMainEngine(false), 0);
  const board = $('#chessboard');
  const history = game.history({ verbose: true });
  const lastMove = history.at(-1);
  const legalDestinations = new Map(selectedMoves.map(move => [move.to, move]));
  board.innerHTML = '';
  // Los rótulos solo acompañan al diagrama tal como viene en el material, no a una posición editada.
  const overlay = cursor === 0 && !boardEditMode && game.fen() === originalFens[activePosition] ? positions[activePosition] : null;

  getBoardSquares().forEach((square, index) => {
    const piece = game.get(square);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = `square ${colorFor(square)}`;
    cell.dataset.square = square;
    cell.setAttribute('aria-label', piece ? `${square}: ${piece.color === 'w' ? 'pieza blanca' : 'pieza negra'} ${piece.type}` : `${square}: casilla vacía`);
    if (square === selectedSquare) cell.classList.add('selected');
    if (lastMove && (square === lastMove.from || square === lastMove.to)) cell.classList.add('last-move');
    if (legalDestinations.has(square)) cell.classList.add(legalDestinations.get(square).captured ? 'capture' : 'legal');

    const rankIndex = Math.floor(index / 8);
    const fileIndex = index % 8;
    if (fileIndex === 0) {
      const rank = document.createElement('span');
      rank.className = 'coord-rank';
      rank.textContent = square[1];
      cell.append(rank);
    }
    if (rankIndex === 7) {
      const file = document.createElement('span');
      file.className = 'coord-file';
      file.textContent = square[0];
      cell.append(file);
    }
    if (piece) {
      const icon = document.createElement('span');
      icon.className = 'piece';
      icon.style.backgroundImage = `url("${pieceImage(piece)}")`;
      icon.setAttribute('aria-hidden', 'true');
      cell.append(icon);
    }
    if (overlay) {
      const zone = Object.keys(overlay.tints || {}).find(name => overlay.tints[name].includes(square));
      if (zone) cell.classList.add('zone-' + zone);
      if (overlay.names) { const tag = document.createElement('span'); tag.className = 'sq-name'; tag.textContent = square; cell.append(tag); }
    }
    cell.addEventListener('click', () => handleSquare(square));
    board.append(cell);
  });
  (overlay && overlay.captions || []).forEach(({ text, from, to }) => {
    const col = (sq) => { const f = 'abcdefgh'.indexOf(sq[0]); return orientation === 'white' ? f : 7 - f; };
    const row = (sq) => { const r = 8 - Number(sq[1]); return orientation === 'white' ? r : 7 - r; };
    const tag = document.createElement('span');
    tag.className = 'board-caption';
    tag.style.left = `${Math.min(col(from), col(to)) * 12.5}%`;
    tag.style.top = `${Math.min(row(from), row(to)) * 12.5}%`;
    tag.style.width = `${(Math.abs(col(from) - col(to)) + 1) * 12.5}%`;
    tag.style.height = `${(Math.abs(row(from) - row(to)) + 1) * 12.5}%`;
    tag.innerHTML = `<b>${text}</b>`;
    board.append(tag);
  });
  const markKey = `${activePosition}:${cursor}`;
  const boardCol = board.closest('.board-col');
  let marksHost = document.getElementById('mainMarksToolbar');
  if (!marksHost && boardCol) {
    marksHost = document.createElement('div');
    marksHost.id = 'mainMarksToolbar';
    boardCol.append(marksHost);
  }
  const redrawMain = () => renderBoard();
  boardMarks.decorateBoard(board, markKey, orientation === 'black', redrawMain);
  boardMarks.renderToolbar(marksHost, markKey, redrawMain);
  $('#turnLabel').textContent = boardEditMode ? 'Edición' : (hasBothKings(game.fen()) && game.isGameOver() ? 'Partida terminada' : displaySide());
  renderMoveLog();
}

function handleSquare(square) {
  if (isReplaying) return;
  if (boardEditMode) {
    editPositionSquare(square);
    return;
  }
  const piece = game.get(square);
  const possible = selectedMoves.find(move => move.to === square);
  if (selectedSquare && possible) {
    try {
      const move = game.move({ from: selectedSquare, to: square, promotion: 'q' });
      selectedSquare = null;
      selectedMoves = [];
      if (move) {
        const uci = move.from + move.to + (move.promotion || '');
        if (lineMoves[cursor]?.uci === uci) cursor++;
        else { lineMoves = lineMoves.slice(0, cursor); lineMoves.push({ uci, san: move.san, nag: '' }); cursor++; }
        $('#boardHint').textContent = `${figurine(move.san)} jugada. Ahora juegan ${displaySide().toLowerCase()}.`;
        renderBoard();
        clearEngineDisplay('La posición ha cambiado. Vuelve a analizar cuando tengas un nuevo plan.');
      }
    } catch (error) {
      $('#boardHint').textContent = 'Ese movimiento no es legal en esta posición.';
      selectedSquare = null;
      selectedMoves = [];
      renderBoard();
    }
    return;
  }
  if (piece && piece.color === game.turn()) {
    selectedSquare = square;
    selectedMoves = game.moves({ square, verbose: true });
    $('#boardHint').textContent = selectedMoves.length ? `${selectedMoves.length} destino${selectedMoves.length === 1 ? '' : 's'} legal${selectedMoves.length === 1 ? '' : 'es'}.` : 'Esta pieza no tiene destinos legales.';
  } else {
    selectedSquare = null;
    selectedMoves = [];
    $('#boardHint').textContent = piece ? 'Es el turno del otro bando.' : 'Selecciona una pieza del bando que juega.';
  }
  renderBoard();
}

function renderPiecePalette() {
  const palette = $('#piecePalette');
  if (!palette) return;
  const options = [
    ['w', 'k'], ['w', 'q'], ['w', 'r'], ['w', 'b'], ['w', 'n'], ['w', 'p'],
    ['b', 'k'], ['b', 'q'], ['b', 'r'], ['b', 'b'], ['b', 'n'], ['b', 'p']
  ];
  const names = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };
  palette.innerHTML = options.map(([color, type]) => {
    const token = `${color}${type}`;
    return `<button class="palette-piece ${editTool === token ? 'active' : ''}" data-piece="${token}" title="${names[type]} ${color === 'w' ? 'blanco' : 'negro'}"><span style="background-image:url('${assetUrl(`assets/pieces/${boardSettings.theme}/${color}${type.toUpperCase()}.svg`)}')"></span></button>`;
  }).join('');
  $$('.palette-piece').forEach(button => button.addEventListener('click', () => {
    editTool = button.dataset.piece;
    boardEditMode = true;
    updatePositionEditorUI('Pieza seleccionada. Haz clic en una casilla para colocarla.');
    renderPiecePalette();
    renderBoard();
  }));
}

function validityOf(fen) {
  const parts = String(fen).trim().split(/\s+/);
  const rows = (parts[0] || '').split('/');
  const rowOk = (row) => /^[pnbrqkPNBRQK1-8]+$/.test(row) && [...row].reduce((n, ch) => n + (/\d/.test(ch) ? Number(ch) : 1), 0) === 8;
  if (rows.length !== 8 || !rows.every(rowOk)) return 'el tablero debe tener ocho filas de ocho casillas';
  if (parts[1] !== 'w' && parts[1] !== 'b') return 'falta indicar a quién le toca jugar';
  try { mkChess(fen); return null; } catch (e) { return e instanceof Error ? e.message : 'FEN no válida'; }
}

function updatePositionEditorUI(message = '') {
  const status = $('#editModeStatus');
  const toggle = $('#togglePositionEdit');
  if (!status || !toggle) return;
  status.textContent = boardEditMode ? 'Modo edición' : 'Modo juego';
  status.classList.toggle('editing', boardEditMode);
  toggle.textContent = boardEditMode ? '✓ Terminar edición' : '✎ Editar piezas';
  toggle.classList.toggle('active', boardEditMode);
  $('#eraseTool')?.classList.toggle('active', editTool === 'erase');
  if (message) $('#positionEditorStatus').textContent = message;
  const fen = game.fen();
  const parts = fen.split(' ');
  $('#fenEditor').value = fen;
  $('#editorTurn').value = parts[1];
  ['K', 'Q', 'k', 'q'].forEach(k => { $('#castle' + k).checked = parts[2].includes(k); });
  $('#editorEp').value = parts[3];
  const err = validityOf(fen);
  const box = $('#fenValidity');
  box.hidden = !err;
  box.textContent = err ? `Posición no válida: ${err}` : '';
  $('#savePosition').disabled = !!err;
}

function loadDraft(fen) {
  const next = new Chess(fen, { skipValidation: true });
  game = next;
  baseFen = next.fen();
  selectedSquare = null;
  selectedMoves = [];
  isReplaying = false;
  updatePositionEditorUI();
  renderBoard();
  clearEngineDisplay('La posición ha cambiado. Vuelve a analizar cuando tengas un nuevo plan.');
}
function resetEditedGame(nextGame) { loadDraft(nextGame.fen()); }

function draftFromControls() {
  const parts = game.fen().split(' ');
  parts[1] = $('#editorTurn').value;
  parts[2] = ['K', 'Q', 'k', 'q'].filter(k => $('#castle' + k).checked).join('') || '-';
  const ep = $('#editorEp').value.trim();
  parts[3] = /^[a-h][36]$/.test(ep) ? ep : '-';
  loadDraft(parts.join(' '));
}

function editPositionSquare(square) {
  if (!editTool) {
    $('#boardHint').textContent = 'Elige una pieza o la goma en el editor.';
    updatePositionEditorUI('Elige primero una pieza de la paleta o la goma.');
    return;
  }
  const current = game.get(square);
  const same = current && editTool !== 'erase' && current.color === editTool[0] && current.type === editTool[1];
  game.remove(square);
  if (editTool !== 'erase' && !same) game.put({ color: editTool[0], type: editTool[1] }, square);
  loadDraft(game.fen());
  updatePositionEditorUI(same || editTool === 'erase' ? `Se eliminó la pieza de ${square}.` : `Pieza colocada en ${square}.`);
}

function applyFenFromEditor() {
  const fen = $('#fenEditor').value.trim();
  try {
    loadDraft(fen);
    updatePositionEditorUI('FEN aplicada. Guarda el diagrama si quieres conservar el cambio.');
  } catch {
    updatePositionEditorUI('FEN no legible. Comprueba las ocho filas y los campos finales.');
  }
}

function emptyCurrentBoard() {
  loadDraft('8/8/8/8/8/8/8/8 w - - 0 1');
  editTool = null;
  boardEditMode = true;
  updatePositionEditorUI('Tablero vacío. Coloca los dos reyes antes de analizar.');
  renderPiecePalette();
}

function saveCurrentPosition() {
  if (validityOf(game.fen())) { updatePositionEditorUI('Corrige la posición antes de guardarla.'); return; }
  positions[activePosition].fen = game.fen();
  positions[activePosition].line = [];
  positions[activePosition].moves = [];
  baseFen = game.fen();
  const stored = readStored('tablero-peones-positions', {});
  stored[activePosition] = { fen: baseFen };
  writeStored('tablero-peones-positions', stored);
  const key = activePosition, fen = baseFen;
  updatePositionEditorUI(`Guardando ${labelOf(key)} en la nube…`);
  supabase.from('diagram_positions').upsert({ key, fen, moves: [], updated_at: new Date().toISOString() }).then(({ error }) => {
    updatePositionEditorUI(error ? `No se pudo guardar en la nube (${labelOf(key)} queda solo en este navegador).` : `${labelOf(key)} guardado en la nube: se verá así en todos los dispositivos.`);
  });
}

function restoreOriginalPosition() {
  positions[activePosition].fen = originalFens[activePosition];
  positions[activePosition].line = [...originalLines[activePosition]];
  const stored = readStored('tablero-peones-positions', {});
  delete stored[activePosition];
  writeStored('tablero-peones-positions', stored);
  supabase.from('diagram_positions').delete().eq('key', activePosition).then(({ error }) => { if (error) console.error(error); });
  loadPosition(activePosition);
  updatePositionEditorUI('Se restauró la transcripción original del diagrama.');
}

async function copyFen() {
  const fen = game.fen();
  try {
    await navigator.clipboard.writeText(fen);
    updatePositionEditorUI('FEN copiada al portapapeles.');
  } catch {
    $('#fenEditor').select();
    document.execCommand('copy');
    updatePositionEditorUI('FEN preparada para copiar.');
  }
}

function renderMoveLog() {
  const log = $('#moveLog');
  if (!lineMoves.length) {
    log.innerHTML = '<li class="empty-moves">Aún no hay jugadas.</li>';
    return;
  }
  const cell = (i) => {
    const m = lineMoves[i];
    if (!m) return '';
    return `<button class="ply ${i + 1 === cursor ? 'current' : ''}" data-ply="${i + 1}">${figurine(m.san)}${m.nag ? `<em class="nag">${m.nag}</em>` : ''}</button>`;
  };
  const pairs = [];
  for (let i = 0; i < lineMoves.length; i += 2) pairs.push(`<li><b>${Math.floor(i / 2) + 1}.</b> ${cell(i)} ${cell(i + 1)}</li>`);
  log.innerHTML = pairs.join('');
  log.querySelectorAll('.ply').forEach(b => b.addEventListener('click', () => goToPly(Number(b.dataset.ply))));
  log.querySelector('.ply.current')?.scrollIntoView({ block: 'nearest' });
}

function lessonMarkup(unit) {
  return `
    <span class="section-kicker">UNIDAD ${unit.number}</span>
    <h2 data-edit-block="title">${unit.title}</h2>
    <p class="page-reference">${unit.page}</p>
    <p data-edit-block="intro">${unit.text}</p>
    <div class="focus-question"><b>Reto para el grupo</b><p data-edit-block="question">${unit.question}</p></div>
    <ul class="plan-points" data-edit-block="points">${unit.points.map((point, index) => `<li><span>${index + 1}</span><div>${point}</div></li>`).join('')}</ul>
    <button class="open-position" id="openUnitPosition">Abrir ${labelOf(unit.position)} en el tablero →</button>
  `;
}

function setTextEditState() {
  const lesson = $('#lessonContent');
  lesson.classList.toggle('editing', textEditMode);
  lesson.querySelectorAll('[data-edit-block]').forEach(element => {
    element.contentEditable = String(textEditMode);
    element.spellcheck = textEditMode;
  });
  const button = $('#toggleTextEdit');
  const status = $('#textEditorStatus');
  if (button) button.textContent = textEditMode ? '✓ Terminar edición de texto' : '✎ Activar edición de texto';
  if (status) {
    status.textContent = textEditMode ? 'Modo edición activo: escribe directamente en los bloques marcados.' : 'Modo lectura';
    status.classList.toggle('editing', textEditMode);
  }
}

function storeCurrentLesson() {
  if (!textEditMode) return;
  textOverrides[activeUnit] = $('#lessonContent').innerHTML;
  writeStored('tablero-peones-texts', textOverrides);
}

function renderLesson() {
  const unit = lessonUnits[activeUnit];
  $('#lessonContent').innerHTML = textOverrides[activeUnit] || lessonMarkup(unit);
  $('#audioLabel').textContent = unit.audioLabel;
  const audio = $('#lessonAudio');
  audio.pause();
  audio.currentTime = 0;
  if (unit.audio) audio.src = unit.audio; else audio.removeAttribute('src');
  $('#playAudio').textContent = '▶';
  $('#openUnitPosition')?.addEventListener('click', () => loadPosition(unit.position, true));
  setTextEditState();
  $('#lessonContent').addEventListener('input', () => {
    if (textEditMode) {
      textOverrides[activeUnit] = $('#lessonContent').innerHTML;
      writeStored('tablero-peones-texts', textOverrides);
      $('#textSaveStatus').textContent = 'Cambios de texto guardados automáticamente en este navegador.';
    }
  });
}

function renderUnitTabs() {
  $$('.lesson-tab').forEach(tab => {
    const isActive = tab.dataset.unit === activeUnit;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });
}

function renderDiagramList() {
  const list = $('#diagramList');
  list.innerHTML = Object.entries(positions).filter(([, position]) => !position.group).map(([key, position]) => `
    <button class="diagram-button ${key === activePosition ? 'active' : ''}" data-position="${key}">
      ${labelOf(key)}<small>pág. ${position.page}</small>
    </button>`).join('');
  $$('.diagram-button').forEach(button => button.addEventListener('click', () => loadPosition(button.dataset.position, true)));
}

function renderExtraSections() {
  const card = (key, p, i) => `
    <article class="extra-card ${key === activePosition ? 'active' : ''}">
      <span class="concept-number">${p.group === 'partida' ? p.unitLabel : key}</span>
      <h3>${p.title}</h3><small>${p.subtitle}</small>
      <p>${p.question}</p>
      <div class="extra-actions">
        <button class="extra-load" data-extra="${key}">${p.group === 'partida' ? '▶ Abrir partida' : '♟ Resolver en el tablero'}</button>
      </div>
      <details><summary>${p.group === 'partida' ? 'Idea clave' : 'Ver solución'}</summary><p>${p.solution}</p></details>
    </article>`;
  const fill = (id, group) => {
    const el = $(id); if (!el) return;
    el.innerHTML = Object.entries(positions).filter(([, p]) => p.group === group).map(([k, p], i) => card(k, p, i)).join('');
  };
  fill('#exerciseList', 'ejercicio');
  fill('#famousList', 'partida');
  renderSectionViewer('ejercicio');
  renderSectionViewer('partida');
  $$('.extra-load').forEach(b => b.addEventListener('click', () => loadPosition(b.dataset.extra, true)));
}

function loadPosition(key, scrollToBoard = false) {
  const position = positions[key];
  if (!position) return;
  activePosition = key;
  baseFen = position.fen;
  try {
    game = mkChess(baseFen);
  } catch (error) {
    console.error(error);
    $('#boardHint').textContent = 'No se ha podido cargar esta posición.';
    return;
  }
  lineMoves = sanitizeMoves(position.moves);
  if (!lineMoves.length && Array.isArray(position.line) && position.line.length) lineMoves = sanitizeMoves(position.line.map(uci => ({ uci })));
  cursor = 0;
  if ($('#movesStatus')) $('#movesStatus').textContent = lineMoves.length ? `${lineMoves.length} jugadas. Usa ▶ o pulsa una jugada para verla.` : '';
  selectedSquare = null;
  selectedMoves = [];
  isReplaying = false;
  $('#positionKicker').textContent = position.group === 'partida' ? `PARTIDA FAMOSA · ${position.unitLabel}` : position.group === 'ejercicio' ? `EJERCICIO · DIAGRAMA ${labelOf(key)}` : `DIAGRAMA ${labelOf(key)} · PÁGINA ${position.page}`;
  $('#positionName').textContent = position.title;
  $('#positionNote').innerHTML = position.note;
  $('#boardHint').textContent = 'Selecciona una pieza para ver sus destinos.';
  renderBoard();
  renderDiagramList();
  renderExtraSections();
  updatePositionEditorUI();
  clearEngineDisplay('Posición cargada. Formula un plan y después consulta el motor.');
  if (scrollToBoard) revealBoard($('.board-panel'));
}

function resetBoard() {
  goToPly(0);
}

function undoMove() {
  if (isReplaying) return;
  if (!cursor) { $('#boardHint').textContent = 'No hay jugadas que deshacer.'; return; }
  goToPly(cursor - 1);
}

let mainPlaying = false;
function setMainPlayIcon() { const b = $('#mainPlay'); if (b) { b.textContent = mainPlaying ? '❚❚' : '▷'; b.setAttribute('aria-label', mainPlaying ? 'Pausa' : 'Reproducir'); } }
async function mainPlayToggle() {
  if (mainPlaying) { mainPlaying = false; isReplaying = false; setMainPlayIcon(); return; }
  if (!lineMoves.length) { const line = positions[activePosition].line || []; if (!line.length) { $('#boardHint').textContent = 'Este diagrama no tiene secuencia para reproducir.'; return; }
    const g = mkChess(baseFen); const lm = [];
    for (const u of line) { try { const m = g.move({ from: u.slice(0,2), to: u.slice(2,4), promotion: u[4] || 'q' }); if (!m) break; lm.push({ uci: m.from + m.to + (m.promotion || ''), san: m.san, nag: '' }); } catch { break; } }
    lineMoves = lm; goToPly(0); }
  if (cursor >= lineMoves.length) goToPly(0);
  mainPlaying = true; setMainPlayIcon();
  while (mainPlaying && cursor < lineMoves.length) { await sleep(900); if (!mainPlaying) break; goToPly(cursor + 1); }
  mainPlaying = false; setMainPlayIcon();
}
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
async function replayLine() {
  if (lineMoves.length) {
    goToPly(0);
    isReplaying = true;
    await sleep(500);
    while (isReplaying && cursor < lineMoves.length) { isReplaying = false; goToPly(cursor + 1); isReplaying = true; await sleep(900); }
    isReplaying = false;
    return;
  }
  const line = positions[activePosition].line;
  if (!line.length) {
    $('#boardHint').textContent = 'Este diagrama está preparado como ejercicio libre: crea tu propia variante.';
    return;
  }
  isReplaying = true;
  game = mkChess(baseFen);
  lineMoves = []; cursor = 0;
  selectedSquare = null;
  selectedMoves = [];
  $('#boardHint').textContent = 'Reproduciendo secuencia didáctica…';
  renderBoard();
  await sleep(500);
  for (const uci of line) {
    if (!isReplaying) break;
    try {
      const move = game.move({ from: uci.slice(0,2), to: uci.slice(2,4), promotion: uci[4] || 'q' });
      if (!move) break;
      lineMoves.push({ uci: move.from + move.to + (move.promotion || ''), san: move.san, nag: '' }); cursor = lineMoves.length;
      $('#boardHint').textContent = `Secuencia: ${figurine(move.san)}`;
      renderBoard();
      await sleep(780);
    } catch (error) {
      console.warn('Línea no reproducible', uci, error);
      $('#boardHint').textContent = 'La secuencia se detuvo en una jugada no válida.';
      break;
    }
  }
  isReplaying = false;
  $('#boardHint').textContent = 'Secuencia terminada. Modifica la posición o consulta el motor.';
  clearEngineDisplay('La posición ha cambiado. Vuelve a analizar cuando tengas un nuevo plan.');
}

let engineAuto = false, engineAutoTimer = null;
function clearEngineDisplay(message) {
  if (engineAuto && message && !/^(Stockfish necesita|No se pudo)/.test(message)) { clearTimeout(engineAutoTimer); engineAutoTimer = setTimeout(() => { try { analyzePosition(); } catch {} }, 350); }
  engineLines.clear();
  const text = message || 'El motor mostrará aquí evaluación, mejor línea y profundidad.';
  $('#engineOutput').innerHTML = `<div class="engine-empty"><span>♞</span><p>${text}</p></div>`;
}

function formatEvaluation(type, raw) {
  if (type === 'mate') return raw > 0 ? `#${raw}` : `#${raw}`;
  const value = Number(raw) / 100;
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}`;
}

function uciLineToSan(pv, fen) {
  let clone;
  try { clone = mkChess(fen); } catch { return pv; }
  const sans = [];
  for (const uci of pv.trim().split(/\s+/).slice(0, 8)) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) continue;
    try {
      const move = clone.move({ from: uci.slice(0,2), to: uci.slice(2,4), promotion: uci[4] || 'q' });
      if (move) sans.push(move.san);
    } catch { break; }
  }
  return sans.length ? sans.join('  ') : pv;
}

function renderEngineLines(depth = null) {
  if (!engineLines.size) return;
  const lines = [...engineLines.entries()].sort((a,b) => a[0] - b[0]).slice(0, 3);
  $('#engineOutput').innerHTML = `
    <div class="analysis-lines">
      ${lines.map(([multi, data]) => `<span class="pv-number">${multi}</span><span class="pv-moves">${uciLineToSan(data.pv, data.fen)}</span><span class="eval">${formatEvaluation(data.type, data.score)}</span>`).join('')}
    </div>
    <div class="engine-progress">Profundidad ${depth || Math.max(...lines.map(([, item]) => item.depth))} · principal variation · las cifras positivas favorecen al bando que evalúa el motor.</div>`;
}

function initEngine() {
  const badge = $('.engine-badge');
  const status = $('#engineStatus');
  const analyzeButton = $('#analyzeBtn');
  analyzeButton.disabled = true;
  try {
    engine = new Worker(assetUrl('assets/stockfish/stockfish-19-lite-single.js'));
    engine.onmessage = ({ data }) => {
      if (typeof data !== 'string') {
        if (data && data.percent !== undefined) {
          status.textContent = `Cargando motor ${Math.round(data.percent * 100)}%…`;
        }
        return;
      }
      if (data === 'uciok') {
        engine.postMessage('setoption name MultiPV value 3');
        engine.postMessage('isready');
        return;
      }
      if (data === 'readyok') {
        engineReady = true;
        badge.classList.remove('working');
        badge.classList.add('ready');
        status.textContent = 'Stockfish 19 listo';
        analyzeButton.disabled = false;
        return;
      }
      if (data.startsWith('info ')) {
        if (/\b(upperbound|lowerbound)\b/.test(data)) return;
        const depthMatch = data.match(/\bdepth (\d+)/);
        const multiMatch = data.match(/\bmultipv (\d+)/);
        const scoreMatch = data.match(/\bscore (cp|mate) (-?\d+)/);
        const pvMatch = data.match(/\bpv (.+)$/);
        if (depthMatch && scoreMatch && pvMatch) {
          const multi = Number(multiMatch?.[1] || 1);
          const sign = game.turn() === 'w' ? 1 : -1;
          engineLines.set(multi, {
            depth: Number(depthMatch[1]),
            type: scoreMatch[1],
            score: Number(scoreMatch[2]) * sign,
            pv: pvMatch[1],
            fen: game.fen()
          });
          renderEngineLines(Number(depthMatch[1]));
        }
        return;
      }
      if (data.startsWith('bestmove')) {
        badge.classList.remove('working');
        badge.classList.add('ready');
        status.textContent = 'Stockfish 19 listo';
        $('#analyzeBtn').disabled = false;
        $('#stopBtn').disabled = true;
      }
    };
    engine.onerror = () => {
      engineReady = false;
      badge.classList.remove('working', 'ready');
      status.textContent = 'Motor no disponible';
      clearEngineDisplay('No se pudo iniciar Stockfish en este navegador. El tablero sigue funcionando.');
    };
    engine.postMessage('uci');
  } catch (error) {
    console.error(error);
    status.textContent = 'Motor no disponible';
  }
}

function analyzePosition() {
  if (!engine || !engineReady) return;
  const pieces = game.board().flat().filter(Boolean);
  if (pieces.filter(piece => piece.type === 'k' && piece.color === 'w').length !== 1 || pieces.filter(piece => piece.type === 'k' && piece.color === 'b').length !== 1) {
    clearEngineDisplay('Stockfish necesita exactamente un rey blanco y un rey negro. Completa la posición en el editor antes de analizar.');
    return;
  }
  const badge = $('.engine-badge');
  engineLines.clear();
  badge.classList.remove('ready');
  badge.classList.add('working');
  $('#engineStatus').textContent = `Analizando a profundidad ${currentDepth}…`;
  $('#analyzeBtn').disabled = true;
  $('#stopBtn').disabled = false;
  $('#engineOutput').innerHTML = '<div class="engine-empty"><span>✦</span><p>Stockfish está examinando variantes…</p></div>';
  engine.postMessage('stop');
  engine.postMessage('setoption name MultiPV value 3');
  engine.postMessage(`position fen ${game.fen()}`);
  engine.postMessage(`go depth ${currentDepth}`);
}

function stopAnalysis() {
  if (!engine) return;
  engine.postMessage('stop');
  $('#stopBtn').disabled = true;
  $('#analyzeBtn').disabled = !engineReady;
  $('.engine-badge').classList.remove('working');
  if (engineReady) $('.engine-badge').classList.add('ready');
  $('#engineStatus').textContent = 'Análisis detenido';
}

function changeOrientation() {
  orientation = orientation === 'white' ? 'black' : 'white';
  renderBoard();
}

function toggleFullscreen() {
  const panel = $('.board-panel');
  if (document.fullscreenElement) document.exitFullscreen();
  else panel.requestFullscreen?.();
}

document.addEventListener('fullscreenchange', () => {
  const panel = $('.board-panel');
  const isFullscreen = document.fullscreenElement === panel;
  panel.classList.toggle('board-fullscreen', isFullscreen);
  $('#fullscreenBtn').textContent = isFullscreen ? '⛶ Salir de pantalla' : '⛶ Pantalla completa';
});

function setSourcePage(next) {
  sourcePage = ((next - 1 + SOURCE_PAGES.length) % SOURCE_PAGES.length) + 1;
  $('#sourceTitle').textContent = SOURCE_TITLES[sourcePage] || `Página ${sourcePage}`;
  $('#sourceImage').src = SOURCE_PAGES[sourcePage - 1];
  $('#sourceCounter').textContent = `${sourcePage} / ${SOURCE_PAGES.length}`;
}

function openSources() {
  setSourcePage(sourcePage);
  $('#sourceModal').classList.add('open');
  $('#sourceModal').setAttribute('aria-hidden', 'false');
}
function closeSources() {
  $('#sourceModal').classList.remove('open');
  $('#sourceModal').setAttribute('aria-hidden', 'true');
}

function openDrawer(id) {
  closeDrawers();
  const drawer = $(`#${id}`);
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  $('#drawerBackdrop').classList.add('open');
  if (id === 'boardEditor') {
    updatePositionEditorUI();
    renderPiecePalette();
  }
}
function closeDrawers() {
  $$('.editor-drawer').forEach(drawer => {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  });
  $('#drawerBackdrop')?.classList.remove('open');
}

function textTargetElement() {
  const target = $('#textTarget').value;
  if (target === 'selection') return null;
  return $(`#lessonContent [data-edit-block="${target}"]`);
}
function selectionIsInLesson() {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return false;
  const range = selection.getRangeAt(0);
  return $('#lessonContent').contains(range.commonAncestorContainer);
}
function rememberTextChange(message) {
  textOverrides[activeUnit] = $('#lessonContent').innerHTML;
  writeStored('tablero-peones-texts', textOverrides);
  if (message) $('#textSaveStatus').textContent = message;
}
function execTextCommand(command, value) {
  return typeof document.execCommand === 'function' ? document.execCommand(command, false, value) : false;
}
function applyTextCommand(command, value) {
  if (!textEditMode) {
    textEditMode = true;
    setTextEditState();
  }
  const target = textTargetElement();
  const hasSelection = selectionIsInLesson();
  execTextCommand('styleWithCSS', true);
  if (hasSelection && execTextCommand(command, value)) {
    // El navegador aplicó el formato a la selección actual.
  } else if (target) {
    if (command === 'bold') target.style.fontWeight = target.style.fontWeight === '800' ? '400' : '800';
    if (command === 'foreColor') target.style.color = value;
    if (command === 'fontName') target.style.fontFamily = value;
  } else {
    $('#textSaveStatus').textContent = 'Selecciona un texto o elige un bloque en “Aplicar a”.';
    return;
  }
  rememberTextChange('Formato actualizado y guardado en este navegador.');
}
function applyTextSize(size) {
  if (!textEditMode) {
    textEditMode = true;
    setTextEditState();
  }
  const target = textTargetElement();
  if (selectionIsInLesson() && execTextCommand('fontSize', '7')) {
    const fonts = [...$('#lessonContent').querySelectorAll('font[size="7"]')];
    fonts.forEach(font => { font.style.fontSize = `${size}px`; font.removeAttribute('size'); });
  } else if (target) {
    target.style.fontSize = `${size}px`;
  } else {
    $('#textSaveStatus').textContent = 'Selecciona un texto o elige un bloque para cambiar el tamaño.';
    return;
  }
  rememberTextChange('Tamaño actualizado y guardado en este navegador.');
}
function resetTextFormatting() {
  const target = textTargetElement();
  if (!target) {
    $('#textSaveStatus').textContent = 'Elige un bloque para restaurar su formato.';
    return;
  }
  target.removeAttribute('style');
  rememberTextChange('Formato del bloque restaurado.');
}
function restoreCurrentText() {
  delete textOverrides[activeUnit];
  writeStored('tablero-peones-texts', textOverrides);
  renderLesson();
  $('#textSaveStatus').textContent = 'Se restauró el texto original de esta unidad.';
}

function initializeEvents() {
  $$('.lesson-tab').forEach(tab => tab.addEventListener('click', () => {
    storeCurrentLesson();
    activeUnit = tab.dataset.unit;
    renderUnitTabs();
    renderLesson();
  }));
  $('#playAudio').addEventListener('click', () => {
    const audio = $('#lessonAudio');
    if (audio.paused) audio.play(); else audio.pause();
  });
  $('#lessonAudio').addEventListener('play', () => { $('#playAudio').textContent = '❚❚'; });
  $('#lessonAudio').addEventListener('pause', () => { $('#playAudio').textContent = '▶'; });
  $('#lessonAudio').addEventListener('ended', () => { $('#playAudio').textContent = '▶'; });
  $('#resetBoard').addEventListener('click', resetBoard);
  $('#undoMove').addEventListener('click', undoMove);
  $('#replayLine').addEventListener('click', replayLine);
  $('#clearLog').addEventListener('click', () => { lineMoves = []; goToPly(0); });
  $('#firstPly').addEventListener('click', () => goToPly(0));
  $('#prevPly').addEventListener('click', () => goToPly(cursor - 1));
  $('#nextPly').addEventListener('click', () => goToPly(cursor + 1));
  $('#lastPly').addEventListener('click', () => goToPly(lineMoves.length));
  $$('.nag-button').forEach(b => b.addEventListener('click', () => setNag(b.dataset.nag)));
  $('#saveMoves').addEventListener('click', saveMoves);
  $('#flipBoard').addEventListener('click', changeOrientation);
  $('#fullscreenBtn').addEventListener('click', toggleFullscreen);
  $('#depthRange').addEventListener('input', (event) => {
    currentDepth = Number(event.target.value);
    $('#depthValue').textContent = currentDepth;
  });
  $('#analyzeBtn').addEventListener('click', analyzePosition);
  $('#stopBtn').addEventListener('click', stopAnalysis);
  $('#openSourceBtn').addEventListener('click', openSources);
  $('#closeSourceBtn').addEventListener('click', closeSources);
  $('#prevSource').addEventListener('click', () => setSourcePage(sourcePage - 1));
  $('#nextSource').addEventListener('click', () => setSourcePage(sourcePage + 1));
  $('#sourceModal').addEventListener('click', event => { if (event.target.id === 'sourceModal') closeSources(); });

  $('#openBoardEditorBtn').addEventListener('click', () => openDrawer('boardEditor'));
  $('#closeBoardEditorBtn').addEventListener('click', closeDrawers);
  $('#openTextEditorBtn').addEventListener('click', () => openDrawer('textEditor'));
  $('#closeTextEditorBtn').addEventListener('click', closeDrawers);
  $('#drawerBackdrop').addEventListener('click', closeDrawers);
  $('#pieceTheme').addEventListener('change', event => {
    boardSettings.theme = event.target.value;
    saveBoardStyle();
    applyBoardStyle();
  });
  $('#lightSquareColor').addEventListener('input', event => {
    boardSettings.light = event.target.value;
    saveBoardStyle();
    applyBoardStyle();
  });
  $('#darkSquareColor').addEventListener('input', event => {
    boardSettings.dark = event.target.value;
    saveBoardStyle();
    applyBoardStyle();
  });
  $$('.preset-row button').forEach(button => button.addEventListener('click', () => {
    const palettes = {
      projector: { light: '#fff1c6', dark: '#126a8c' },
      wood: { light: '#f0d9b5', dark: '#b58863' },
      slate: { light: '#d7e1e7', dark: '#456577' }
    };
    Object.assign(boardSettings, palettes[button.dataset.preset]);
    saveBoardStyle();
    applyBoardStyle();
  }));
  $('#resetBoardStyle').addEventListener('click', () => {
    boardSettings = { light: '#f5eacc', dark: '#92c4b7', theme: 'merida' };
    saveBoardStyle();
    applyBoardStyle();
  });
  $('#togglePositionEdit').addEventListener('click', () => {
    boardEditMode = !boardEditMode;
    if (!boardEditMode) editTool = null;
    updatePositionEditorUI(boardEditMode ? 'Modo edición activo. Selecciona una pieza y modifica el tablero.' : 'Modo juego activado.');
    renderPiecePalette();
    renderBoard();
  });
  $('#eraseTool').addEventListener('click', () => {
    boardEditMode = true;
    editTool = 'erase';
    updatePositionEditorUI('Goma seleccionada. Haz clic en una casilla para eliminar la pieza.');
    renderPiecePalette();
    renderBoard();
  });
  $('#emptyBoard').addEventListener('click', emptyCurrentBoard);
  $('#startPosition').addEventListener('click', () => { loadDraft('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'); updatePositionEditorUI('Posición inicial colocada.'); });
  $('#editorFlip').addEventListener('click', changeOrientation);
  ['#editorTurn', '#castleK', '#castleQ', '#castlek', '#castleq', '#editorEp'].forEach(id => $(id).addEventListener('change', draftFromControls));
  $('#applyFen').addEventListener('click', applyFenFromEditor);
  $('#copyFen').addEventListener('click', copyFen);
  $('#savePosition').addEventListener('click', saveCurrentPosition);
  $('#restorePosition').addEventListener('click', restoreOriginalPosition);

  $('#toggleTextEdit').addEventListener('click', () => {
    textEditMode = !textEditMode;
    setTextEditState();
    $('#textSaveStatus').textContent = textEditMode ? 'Escribe directamente en los bloques marcados. Los cambios se guardan automáticamente.' : 'Modo lectura activado.';
  });
  $('#textColor').addEventListener('input', event => applyTextCommand('foreColor', event.target.value));
  $('#fontFamily').addEventListener('change', event => applyTextCommand('fontName', event.target.value));
  $('#textSize').addEventListener('input', event => {
    $('#textSizeLabel').textContent = `${event.target.value} px`;
    applyTextSize(event.target.value);
  });
  $('#textBold').addEventListener('click', () => applyTextCommand('bold'));
  $('#resetTextFormat').addEventListener('click', resetTextFormatting);
  $('#saveText').addEventListener('click', () => {
    rememberTextChange('Textos guardados en este navegador.');
  });
  $('#restoreText').addEventListener('click', restoreCurrentText);

  let teacherOk = false;
  ['#openBoardEditorBtn', '#openTextEditorBtn', '#saveMoves', '#savePosition', '#saveText'].forEach(id => {
    const b = $(id); if (!b) return;
    b.addEventListener('click', (e) => {
      if (teacherOk) return;
      const pw = window.prompt('Contraseña del profesor:');
      if (pw === '2222') { teacherOk = true; document.body.classList.add('teacher-ok'); return; }
      e.stopImmediatePropagation(); e.preventDefault();
      if (pw !== null) window.alert('Contraseña incorrecta.');
    }, true);
  });
  $('#engineToggle').addEventListener('click', () => {
    engineAuto = !engineAuto;
    const b = $('#engineToggle'); b.setAttribute('aria-pressed', String(engineAuto));
    b.textContent = engineAuto ? '⏻ Motor encendido' : '⏻ Motor apagado';
    b.classList.toggle('on', engineAuto);
    if (engineAuto) analyzePosition(); else stopAnalysis();
  });
  $('#mainFirst').addEventListener('click', () => $('#firstPly').click());
  $('#mainPrev').addEventListener('click', () => $('#prevPly').click());
  $('#mainPlay').addEventListener('click', mainPlayToggle);
  $('#mainEngToggle')?.addEventListener('click', () => { mainEng = !mainEng; updateMainEngine(true); });
  $('#mainNext').addEventListener('click', () => $('#nextPly').click());
  $('#mainLast').addEventListener('click', () => $('#lastPly').click());
  let activeBoard = 'main';
  [['main', '.board-panel'], ['ejercicio', '#exerciseViewer'], ['partida', '#famousViewer']].forEach(([k, sel]) => {
    const el = $(sel); if (!el) return;
    el.addEventListener('pointerdown', () => { activeBoard = k; });
    el.addEventListener('pointerenter', () => { activeBoard = k; });
  });
  document.addEventListener('keydown', event => {
    const t = event.target;
    const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const map = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'last', Home: 'first', End: 'last' };
    if (!typing && map[event.key]) {
      event.preventDefault();
      const a = map[event.key];
      if (activeBoard === 'main') {
        ({ prev: '#prevPly', next: '#nextPly', first: '#firstPly', last: '#lastPly' })[a] && $(({ prev: '#prevPly', next: '#nextPly', first: '#firstPly', last: '#lastPly' })[a]).click();
      } else {
        const host = $(activeBoard === 'partida' ? '#famousViewer' : '#exerciseViewer');
        host?.querySelector(`[data-nav="${a}"]`)?.click();
      }
      return;
    }
    if (event.key === 'Escape') {
      closeSources();
      closeDrawers();
    }
  });
}

let lessonStarted = false;
export function startLesson() {
  if (lessonStarted) return;
  lessonStarted = true;
  boardMarks.initSync(() => {
    renderBoard();
    renderSectionViewer('ejercicio');
    renderSectionViewer('partida');
  });
  window.addEventListener('online', () => {
    flushPendingLessonMoves('el-tablero-y-los-peones').then((n) => {
      if (n > 0) syncCloudPositions();
    });
  });
  [renderUnitTabs, renderLesson, renderDiagramList, () => loadPosition(activePosition), initializeEvents, applyBoardStyle, initEngine]
    .forEach(step => { try { step(); } catch (error) { console.error('Error al iniciar la clase:', error); } });
  syncCloudPositions();
}

async function syncCloudPositions() {
  try {
    await flushPendingLessonMoves('el-tablero-y-los-peones');
    const pendingMoves = readPendingLessonMoves('el-tablero-y-los-peones');
    const { data, error } = await supabase.from('diagram_positions').select('key, fen, moves');
    if (error || !data) return;
    const cloudKeys = new Set();
    const local = {};
    data.forEach(({ key, fen, moves }) => {
      if (!positions[key] || validityOf(fen) !== null) return;
      cloudKeys.add(key);
      if (pendingMoves[key]) {
        local[key] = { fen: pendingMoves[key].fen };
        positions[key].fen = pendingMoves[key].fen;
        positions[key].line = [];
        positions[key].moves = pendingMoves[key].moves;
        return;
      }
      local[key] = { fen };
      positions[key].fen = fen;
      positions[key].line = [];
      positions[key].moves = Array.isArray(moves) ? moves : [];
    });
    Object.keys(positions).forEach(key => {
      if (pendingMoves[key]) {
        local[key] = { fen: pendingMoves[key].fen };
        positions[key].fen = pendingMoves[key].fen;
        positions[key].line = [];
        positions[key].moves = pendingMoves[key].moves;
      } else if (!cloudKeys.has(key)) {
        positions[key].moves = [...originalMoves[key]]; positions[key].fen = originalFens[key]; positions[key].line = [...originalLines[key]];
      }
    });
    writeStored('tablero-peones-positions', local);
    renderDiagramList();
    loadPosition(activePosition);
  } catch (error) { console.error('No se pudieron cargar las posiciones de la nube:', error); }
}


// Visor estilo Kárpov para Ejercicios y Partidas famosas (no modifica los datos guardados).
const sectionState = { ejercicio: { key: null, ply: 0, solved: {}, pick: null, msg: '' }, partida: { key: null, ply: 0 } };
function sectionMoves(p) {
  const out = [];
  try {
    const g = mkChess(p.fen);
    const raw = Array.isArray(p.moves) && p.moves.length ? p.moves.map(m => m && m.uci) : (p.line || []);
    for (const u of raw) {
      if (typeof u !== 'string') break;
      const mv = g.move({ from: u.slice(0,2), to: u.slice(2,4), promotion: u[4] || 'q' });
      if (!mv) break;
      out.push({ san: mv.san, from: mv.from, to: mv.to, fen: g.fen() });
    }
  } catch { /* línea no válida */ }
  return out;
}
function sectionLine(group, p) {
  const st = sectionState[group];
  const base = sectionMoves(p);
  const alt = st.alt;
  if (!alt || alt.key !== st.key || !alt.moves.length) return base;
  return base.slice(0, alt.at).concat(alt.moves);
}
function renderSectionViewer(group) {
  const host = $(group === 'partida' ? '#famousViewer' : '#exerciseViewer');
  if (!host) return;
  const entries = Object.entries(positions).filter(([, p]) => p.group === group);
  if (!entries.length) { host.innerHTML = ''; return; }
  const st = sectionState[group];
  if (!st.key || !positions[st.key]) { st.key = entries[0][0]; st.ply = 0; }
  const p = positions[st.key];
  const moves = sectionLine(group, p);
  const altOn = Boolean(st.alt && st.alt.key === st.key && st.alt.moves.length);
  st.ply = Math.max(0, Math.min(st.ply, moves.length));
  const fen = st.ply ? moves[st.ply - 1].fen : p.fen;
  const last = st.ply ? moves[st.ply - 1] : null;
  let g; try { g = mkChess(fen); } catch { return; }
  const rows = g.board();
  let sq = '';
  for (let vr = 0; vr < 8; vr++) for (let vc = 0; vc < 8; vc++) {
    const r = st.flip ? 7 - vr : vr, c = st.flip ? 7 - vc : vc;
    const name = 'abcdefgh'[c] + (8 - r);
    const pc = rows[r][c];
    const light = (r + c) % 2 === 0;
    const hl = (last && (name === last.from || name === last.to)) || st.pick === name;
    sq += `<div data-sq="${name}" class="kv-sq ${light ? 'l' : 'd'} ${hl ? 'hl' : ''}">${vc === 0 ? `<i class="kv-rank">${8 - r}</i>` : ''}${vr === 7 ? `<i class="kv-file">${'abcdefgh'[c]}</i>` : ''}${pc ? `<img src="${pieceImage(pc)}" alt="" draggable="false">` : ''}</div>`;
  }
  const startNo = Number(p.fen.split(' ')[5]) || 1;
  const blackFirst = p.fen.split(' ')[1] === 'b';
  let notation = '';
  moves.forEach((m, i) => {
    const idx = i + (blackFirst ? 1 : 0);
    if (idx % 2 === 0) notation += `<span class="kv-no">${startNo + idx / 2}.</span>`;
    else if (i === 0) notation += `<span class="kv-no">${startNo}...</span>`;
    notation += `<button class="kv-mv ${i + 1 === st.ply ? 'on' : ''} ${altOn && i >= st.alt.at ? 'alt' : ''}" data-ply="${i + 1}">${figurine(m.san)}</button>`;
  });
  if (altOn) notation += `<button class="kv-back" data-back>↩ Volver a ${group === 'partida' ? 'la partida' : 'la solución'}</button>`;
  // Un ejercicio sin secuencia propia (pregunta de respuesta escrita) se puede explorar libremente.
  const solved = group !== 'ejercicio' || !sectionMoves(p).length || st.solved[st.key];
  if (!solved) notation = `<em>${st.msg || 'Haz la primera jugada en el tablero para ver las jugadas.'}</em>`;
  const label = group === 'partida' ? 'Idea clave' : 'Solución';
  const tabRow = (list) => `<div class="kv-tabs">${list.map(([k, x]) => `<button class="kv-tab ${k === st.key ? 'on' : ''}" data-key="${k}"><b>${x.title}</b><small>${x.subtitle || k}</small></button>`).join('')}</div>`;
  const sheet = entries.filter(([, x]) => x.set === 'hoja');
  const review = entries.filter(([, x]) => x.set !== 'hoja');
  const tabsHtml = group === 'ejercicio' && sheet.length && review.length
    ? `<h3 class="kv-group-title">Ejercicios</h3>${tabRow(sheet)}<h3 class="kv-group-title">Ejercicios repaso</h3>${tabRow(review)}`
    : tabRow(entries);
  host.innerHTML = `
    ${tabsHtml}
    <div class="kv-grid">
      <div class="kv-left">
        <div class="kv-board">${sq}</div>
        <div class="kv-nav">
          <button data-nav="first" aria-label="Inicio">⏮</button><button data-nav="prev" aria-label="Anterior">◀</button><button data-nav="play" aria-label="Reproducir">▷</button><button data-nav="next" aria-label="Siguiente">▶</button><button data-nav="last" aria-label="Final">⏭</button><button data-flip aria-label="Girar tablero" title="Girar tablero">⇅</button>
        </div>
        <div class="kv-marks-host"></div>
      </div>
      <div class="kv-right">
        <div class="kv-comment"><span>${last ? `Jugada ${startNo - 1 + Math.ceil((st.ply + (blackFirst ? 1 : 0)) / 2)}. ${figurine(last.san)}` : (group === 'partida' ? 'Partida famosa' : 'Ejercicio · diagrama ' + labelOf(st.key))}</span><p>${p.question || p.note || ''}</p></div>
        <details class="kv-sol"><summary>${label}</summary><p>${p.solution || ''}</p></details>
        <div class="kv-notation">${notation || '<em>Sin jugadas: analiza la posición en el tablero.</em>'}</div>
        <div class="kv-engine"><div class="kv-engine-head"><span>Módulo de análisis local (Stockfish 19)</span><button class="kv-eng-toggle ${st.eng ? 'on' : ''}" data-eng>${st.eng ? 'Activado' : 'Desactivado'}</button></div><div class="kv-eng-out">${st.eng ? 'Analizando localmente sin conexión…' : 'Motor apagado.'}</div></div>
      </div>
    </div>`;
  const secMarkKey = `${group}:${st.key}:${st.ply}`;
  const redrawSection = () => renderSectionViewer(group);
  boardMarks.decorateBoard(host.querySelector('.kv-board'), secMarkKey, Boolean(st.flip), redrawSection);
  boardMarks.renderToolbar(host.querySelector('.kv-marks-host'), secMarkKey, redrawSection);
  host.querySelectorAll('.kv-tab').forEach(b => b.addEventListener('click', () => { stopSectionPlay(group); st.key = b.dataset.key; st.ply = 0; st.pick = null; st.msg = ''; st.alt = null; renderSectionViewer(group); revealBoard(host); }));
  host.querySelectorAll('.kv-mv').forEach(b => b.addEventListener('click', () => { stopSectionPlay(group); st.ply = Number(b.dataset.ply); renderSectionViewer(group); }));
  if (!solved) host.querySelectorAll('.kv-sq').forEach(d => d.addEventListener('click', () => {
    if (st.ply !== 0) { st.ply = 0; }
    const name = d.dataset.sq, m0 = moves[0];
    if (!st.pick) { if (d.querySelector('img')) { st.pick = name; st.msg = ''; renderSectionViewer(group); } return; }
    if (st.pick === name) { st.pick = null; renderSectionViewer(group); return; }
    if (st.pick === m0.from && name === m0.to) { st.solved[st.key] = true; st.pick = null; st.msg = ''; st.ply = 1; }
    else if (d.querySelector('img') && !(st.pick && name === m0.to)) { st.pick = name; }
    else { st.pick = null; st.msg = 'No es la jugada. ¡Inténtalo de nuevo!'; }
    renderSectionViewer(group);
  }));
  else host.querySelectorAll('.kv-sq').forEach(d => d.addEventListener('click', () => {
    const name = d.dataset.sq;
    const pc = g.get(name);
    const own = Boolean(pc && pc.color === g.turn());
    if (!st.pick || st.pick === name) { st.pick = own && st.pick !== name ? name : null; renderSectionViewer(group); return; }
    const next = mkChess(fen);
    let mv = null;
    try { mv = next.move({ from: st.pick, to: name, promotion: 'q' }); } catch { mv = null; }
    if (!mv) { st.pick = own ? name : null; renderSectionViewer(group); return; }
    stopSectionPlay(group);
    st.pick = null;
    const expected = moves[st.ply];
    if (!expected || expected.from !== mv.from || expected.to !== mv.to) {
      const rec = { san: mv.san, from: mv.from, to: mv.to, fen: next.fen() };
      st.alt = altOn && st.ply >= st.alt.at
        ? { key: st.key, at: st.alt.at, moves: st.alt.moves.slice(0, st.ply - st.alt.at).concat(rec) }
        : { key: st.key, at: st.ply, moves: [rec] };
    }
    st.ply++;
    renderSectionViewer(group);
  }));
  host.querySelector('[data-back]')?.addEventListener('click', () => { stopSectionPlay(group); st.ply = Math.min(st.ply, st.alt.at); st.alt = null; st.pick = null; renderSectionViewer(group); });
  host.querySelector('[data-flip]').addEventListener('click', () => { st.flip = !st.flip; renderSectionViewer(group); });
  host.querySelector('[data-eng]').addEventListener('click', () => { st.eng = !st.eng; renderSectionViewer(group); });
  if (sectionEngCancel[group]) { sectionEngCancel[group](); sectionEngCancel[group] = null; }
  if (st.eng && !hasBothKings(fen)) host.querySelector('.kv-eng-out').textContent = NO_KINGS_MSG;
  else if (st.eng) {
    const out = host.querySelector('.kv-eng-out');
    const reqFen = fen;
    sectionEngCancel[group] = analyzePositionOffline(
      reqFen,
      13,
      (ev) => {
        if (!out || !out.isConnected) return;
        const score = formatEvalScore(ev);
        const tail = ev.terminal ? '' : `<span>Mejor línea: ${ev.line.map(figurine).join(' ')} (prof. ${ev.depth})</span>`;
        out.innerHTML = `<b class="kv-eng-score">${score}</b>${tail}`;
      },
      (err) => {
        if (out && out.isConnected) out.textContent = err || 'No se pudo analizar la posición.';
      },
    );
  }
  host.querySelector(".kv-open")?.addEventListener("click", () => loadPosition(st.key, true));
  host.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.nav;
    if (a === 'play') { if (st.timer) stopSectionPlay(group); else { if (st.ply >= moves.length) st.ply = 0; st.timer = setInterval(() => { if (st.ply >= sectionLine(group, positions[st.key]).length) return stopSectionPlay(group); st.ply++; renderSectionViewer(group); }, 900); } return; }
    stopSectionPlay(group);
    st.ply = a === 'first' ? 0 : a === 'last' ? moves.length : a === 'prev' ? st.ply - 1 : st.ply + 1;
    renderSectionViewer(group);
  }));
}
function stopSectionPlay(group) { const st = sectionState[group]; if (st.timer) { clearInterval(st.timer); st.timer = null; } }
