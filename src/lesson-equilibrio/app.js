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
import p1 from '@/assets/equilibrio/pagina-1.jpg.asset.json';
import p2 from '@/assets/equilibrio/pagina-2.jpg.asset.json';
import p3 from '@/assets/equilibrio/pagina-3.jpg.asset.json';
import p4 from '@/assets/equilibrio/pagina-4.jpg.asset.json';
import p5 from '@/assets/equilibrio/ejercicios.png.asset.json';
const SOURCE_PAGES = [p1.url, p2.url, p3.url, p4.url, p5.url];
const SOURCE_TITLES = { 5: 'Ejercicios 4 · Página 8' };
import bakedPositions from './baked-positions.json';
import { parseStoredObject, sanitizeBoardStyle, sanitizePositions, sanitizeTexts } from '@/lesson/storage.js';

const boardMarks = new LessonMarksController('alteracion-del-equilibrio');
let cancelMainEng = null;
const sectionEngCancel = { ejercicio: null, partida: null };

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const lessonUnits = {
 "equilibrio": {
  "number": "01",
  "title": "Equilibrio evidente y dinámico",
  "page": "Página 13 · Diagramas A44–A45",
  "text": "Hoy se estima que las negras pueden igualar en cualquier apertura entre las jugadas 10 y 15. En una posición equilibrada cualquier imprecisión basta para alterarla: el equilibrio solo se rompe por error de uno de los bandos. Puede ser evidente (posiciones simétricas o muy claras) o dinámico (desequilibrios con compensaciones recíprocas).",
  "question": "En A45, ¿qué tiene cada bando a su favor y por qué se compensan?",
  "points": [
   "Equilibrio evidente: material y estructura claros o simétricos.",
   "Equilibrio dinámico: cada bando tiene ventajas de distinto tipo que se compensan.",
   "El equilibrio no se rompe solo: hace falta un error."
  ],
  "position": "A44",
  "audio": "",
  "audioLabel": ""
 },
 "prematuro": {
  "number": "02",
  "title": "Iniciativa y ataque prematuro",
  "page": "Página 14 · Diagramas A46–A48",
  "text": "En la apertura cuentan el centro, el espacio y el desarrollo. Tener la iniciativa significa marcar el ritmo de la lucha y obligar al rival a atender amenazas. El ataque prematuro es un ataque erróneo: altera el equilibrio en contra de quien lo emprende.",
  "question": "En A47, cuenta las piezas desarrolladas de cada bando. ¿Quién tiene ahora la iniciativa?",
  "points": [
   "Antes de atacar, compara el desarrollo de los dos bandos.",
   "Una dama que sale pronto regala tiempos al rival.",
   "Devolver material a cambio de desarrollo suele ser un buen negocio."
  ],
  "position": "A46",
  "audio": "",
  "audioLabel": ""
 },
 "errores": {
  "number": "03",
  "title": "Notas discordantes",
  "page": "Páginas 14–15 · Diagramas A49–A52",
  "text": "Hay distintos tipos de errores que alteran el equilibrio y permiten una refutación rápida de la estrategia de apertura: omitir una amenaza, debilitar el propio rey con un avance, una jugada pasiva o un cambio inoportuno.",
  "question": "En A50, ¿qué casillas alrededor del rey blanco han quedado sin defensa tras el avance del peón g?",
  "points": [
   "Antes de capturar, pregunta qué amenaza el rival.",
   "Cada avance de peón junto al rey deja casillas débiles.",
   "Tras el error, juega con amenazas directas: no des tiempo a consolidar."
  ],
  "position": "A49",
  "audio": "",
  "audioLabel": ""
 },
 "aperturas": {
  "number": "04",
  "title": "Variantes que hay que desechar",
  "page": "Páginas 15–16 · Diagramas A53–A58",
  "text": "Algunas líneas de apertura quedan refutadas en cuanto se conoce el castigo. En la Eslava, la Cuatro Caballos y la Jänisch un bando rompe el equilibrio por una imprecisión de desarrollo o por querer quedarse con material de más.",
  "question": "En A57, ¿por qué es peligroso capturar el caballo con el peón? ¿Qué pieza negra debería jugar en su lugar?",
  "points": [
   "Un peón de más no compensa un rey en el centro.",
   "Las piezas activas del rival señalan dónde caerá el golpe (f7, h2).",
   "Conocer la refutación evita repetir el error en tus partidas."
  ],
  "position": "A53",
  "audio": "",
  "audioLabel": ""
 }
};

const positions = {
 "A44": {
  "page": 1,
  "title": "Equilibrio evidente",
  "subtitle": "Té Kolsté – Réti, Baden-Baden 1925",
  "fen": "8/4pp1p/2kp2p1/4r3/1pP5/1P1R1KP1/P4P1P/8 w - - 0 1",
  "note": "<b>Equilibrio material y estratégico:</b> pese al peón retrasado de a2, las blancas pueden defenderse. Té Kolsté ofreció el cambio de torres y perdió. Lasker corrige a Réti: tras 1.a3 bxa3 2.b4 a2 3.Ta3 d5 lo correcto es <b>4.Ta6+!</b> y 5.Txa2 dxc4 6.Tc2, con total seguridad.",
  "unit": "equilibrio",
  "line": [
   "a2a3",
   "b4a3",
   "b3b4",
   "a3a2",
   "d3a3",
   "d6d5",
   "a3a6",
   "c6d7",
   "a6a2",
   "d5c4",
   "a2c2"
  ]
 },
 "A45": {
  "page": 1,
  "title": "Equilibrio dinámico",
  "subtitle": "Lalic – Miles, Hastings 1995-96 · juegan negras",
  "fen": "r2qnrk1/1p3pp1/p1nP4/4p1QP/2B5/5P2/PP2N3/1K4RR b - - 0 29",
  "note": "<b>Compensaciones recíprocas:</b> las blancas presionan por las columnas g y h con el alfil de c4, pero el cambio de damas y el peón abandonado de d6 igualan. Lo correcto era 29...Dxg5 30.Txg5 Td8!. Miles jugó <b>29...Rh8?</b> y llegó 30.Dg6!.",
  "unit": "equilibrio",
  "line": [
   "g8h8",
   "g5g6",
   "d8f6",
   "e2c3",
   "c6d4",
   "c3e4"
  ]
 },
 "A46": {
  "page": 2,
  "title": "El ataque prematuro",
  "subtitle": "Meek – Morphy, Mobile 1855 · tras 4...exd4",
  "fen": "r1bqk1nr/pppp1ppp/2n5/2b5/2BpP3/5N2/PPP2PPP/RNBQK2R w KQkq - 0 5",
  "note": "<b>¿Se puede atacar ya?</b> Las blancas creen que sí y juegan <b>5.Cg5?!</b>. Toda la idea se apoya en 8.Dh5+, que recupera la pieza en c5 y deja al rey negro sin enroque.",
  "unit": "prematuro",
  "line": [
   "f3g5",
   "g8h6",
   "g5f7",
   "h6f7",
   "c4f7",
   "e8f7",
   "d1h5",
   "g7g6",
   "h5c5"
  ]
 },
 "A47": {
  "page": 2,
  "title": "Piezas sin desarrollar",
  "subtitle": "Meek – Morphy · tras 9.Dxc5",
  "fen": "r1bq3r/pppp1k1p/2n3p1/2Q5/3pP3/8/PPP2PPP/RNB1K2R b KQ - 0 9",
  "note": "<b>El precio del ataque:</b> las blancas tienen la dama en juego y todo lo demás en casa. Morphy gana tiempos atacando a la dama: 9...d6 10.Db5 Te8, una torre muy activa que prepara el enroque artificial.",
  "unit": "prematuro",
  "line": [
   "d7d6",
   "c5b5",
   "h8e8",
   "b5b3",
   "d6d5",
   "f2f3",
   "c6a5",
   "b3d3",
   "d5e4",
   "f3e4",
   "d8h4",
   "g2g3",
   "e8e4",
   "e1f2",
   "h4e7",
   "b1d2",
   "e4e3",
   "d3b5",
   "c7c6",
   "b5f1",
   "c8h3"
  ]
 },
 "A48": {
  "page": 2,
  "title": "El castigo",
  "subtitle": "Meek – Morphy · tras 19...Ah3!",
  "fen": "r7/pp2qk1p/2p3p1/n7/3p4/4r1Pb/PPPN1K1P/R1B2Q1R w - - 2 20",
  "note": "<b>Todas las piezas negras juegan:</b> hay que evitar ...Te2+ y ...De3. Tras 20.Dd1 Tf8 21.Cf3 Re8 las blancas se rindieron.",
  "unit": "prematuro",
  "line": [
   "f1d1",
   "a8f8",
   "d2f3",
   "f7e8"
  ]
 },
 "A49": {
  "page": 2,
  "title": "Omitir una amenaza",
  "subtitle": "Tras 12...Dxg5 · juegan blancas",
  "fen": "r1b1k1nr/ppp2ppp/1b6/n2BN1q1/4P3/1QP5/P4PPP/RN3RK1 w - - 0 13",
  "note": "<b>Nota discordante:</b> las negras confían en su pieza de ventaja y en que la dama blanca está atacada, pero olvidan a su rey. <b>13.Ac6+!</b> Re7 (13...Cxc6 o 13...bxc6 14.Dxf7+ Rd8 15.Df8#) 14.Dxf7+ Rd6 15.Td1+ y no hay defensa contra el mate.",
  "unit": "errores",
  "line": [
   "d5c6",
   "e8e7",
   "b3f7",
   "e7d6",
   "f1d1",
   "d6e5",
   "d1d5",
   "e5e4",
   "f7f3"
  ]
 },
 "A50": {
  "page": 3,
  "title": "Un avance que debilita",
  "subtitle": "Contraataque Traxler · tras 13.g4?",
  "fen": "r2q1r2/ppp1k1p1/5n1p/2p1p2b/3nP1P1/1B1P1N1P/PPPN1P2/R2QK2R b KQ - 0 13",
  "note": "<b>Optimismo castigado:</b> 13.g4? deja muy débil al rey blanco. Con <b>13...Cxg4!</b> quedan a la vista todas las miserias: si 14.hxg4 Axg4 la presión sobre f3 decide; tras 14.Cxd4 Dxd4! las blancas se rindieron por la amenaza sobre f2.",
  "unit": "errores",
  "line": [
   "f6g4",
   "f3d4",
   "d8d4"
  ]
 },
 "A51": {
  "page": 3,
  "title": "Gambito Evans",
  "subtitle": "Winawer – André · tras 6...Af6?",
  "fen": "r1bqk1nr/pppp1ppp/2n2b2/4p3/2BPP3/2P2N2/P4PPP/RNBQK2R w KQkq - 1 7",
  "note": "<b>Una jugada rompe el equilibrio:</b> lo correcto era 6...Ca5! (7.Cxe5 Cxc4). Tras 6...Af6? las blancas abren el juego y el rey negro queda expuesto: 9.Axf7+! Rxf7 10.Dd5+.",
  "unit": "errores",
  "line": [
   "d4e5",
   "c6e5",
   "f3e5",
   "f6e5",
   "c4f7",
   "e8f7",
   "d1d5",
   "f7f6",
   "f2f4",
   "e5c3",
   "b1c3",
   "c7c6",
   "d5g5"
  ]
 },
 "A52": {
  "page": 3,
  "title": "Un cambio inoportuno",
  "subtitle": "Lichtenhein – Morphy · tras 10.Axe4",
  "fen": "r2qk2r/p1pb1ppp/2p5/2bpP3/4B3/8/PPP2PPP/RNBQK2R b KQkq - 0 10",
  "note": "<b>El error:</b> 10.Axe4 rompe el equilibrio. Morphy responde <b>10...Dh4!</b>, que amenaza el alfil y, sobre todo, f2. Más tarde 14...Dd8! gana un tiempo decisivo amenazando mate en d1.",
  "unit": "errores",
  "line": [
   "d8h4",
   "d1e2",
   "d5e4",
   "c1e3",
   "d7g4",
   "e2c4",
   "c5e3",
   "g2g3",
   "h4d8",
   "f2e3",
   "d8d1",
   "e1f2",
   "d1f3",
   "f2g1",
   "g4h3",
   "c4c6",
   "e8f8",
   "c6a8",
   "f8e7"
  ]
 },
 "A53": {
  "page": 3,
  "title": "Defensa Eslava",
  "subtitle": "Tras 9.Ch4 · juegan negras",
  "fen": "rn1q1rk1/pp2bppp/2p1pn2/5b2/P1BP3N/2N1P3/1P3PPP/R1BQ1RK1 b - - 4 9",
  "note": "<b>Dos imprecisiones seguidas:</b> a 7...Ae7?! (mejor 7...Ab4) se suma <b>9...Te8?</b> (en lugar de 9...Ag6). Tras 10.Cxf5 exf5 el peón queda doblado y se abre la diagonal a2–g8 para el alfil de c4.",
  "unit": "aperturas",
  "line": [
   "f8e8",
   "h4f5",
   "e6f5",
   "c3e2",
   "f6e4",
   "e2f4",
   "b8d7"
  ]
 },
 "A54": {
  "page": 3,
  "title": "El punto f7",
  "subtitle": "Defensa Eslava · tras 12...Cd7?",
  "fen": "r2qr1k1/pp1nbppp/2p5/5p2/P1BPnN2/4P3/1P3PPP/R1BQ1RK1 w - - 4 13",
  "note": "<b>Un nuevo error, castigado al instante:</b> las piezas blancas están muy activas. 13.Axf7+! Rxf7 14.Db3+ Rf6 15.De6+ Rg5 16.h4+! Rxh4 17.g3+ Rg5 18.Ch3+ Rh5 19.Dxf5+ y las negras abandonaron.",
  "unit": "aperturas",
  "line": [
   "c4f7",
   "g8f7",
   "d1b3",
   "f7f6",
   "b3e6",
   "f6g5",
   "h2h4",
   "g5h4",
   "g2g3",
   "h4g5",
   "f4h3",
   "g5h5",
   "e6f5"
  ]
 },
 "A55": {
  "page": 4,
  "title": "Apertura Cuatro Caballos",
  "subtitle": "Abonyi – Hromadka, Praga 1908 · tras 9.De1",
  "fen": "r2qk2r/pp3ppp/2pp1n2/2b5/B2nP1b1/2NN4/PPPP1PPP/R1B1QRK1 b kq - 3 9",
  "note": "<b>Un peón envenenado:</b> 7.Cxe5? (lo normal es 7.d3) deja a las blancas casi perdidas. <b>9...Cf3+!!</b> 10.gxf3 Axf3 amenaza la maniobra de mate ...Dd7–g4+.",
  "unit": "aperturas",
  "line": [
   "d4f3",
   "g2f3",
   "g4f3",
   "e4e5",
   "e8g8",
   "e5d6",
   "f6g4",
   "e1e7"
  ]
 },
 "A56": {
  "page": 4,
  "title": "El dedo en la llaga",
  "subtitle": "Abonyi – Hromadka · tras 13.De7",
  "fen": "r2q1rk1/pp2Qppp/2pP4/2b5/B5n1/2NN1b2/PPPP1P1P/R1B2RK1 b - - 2 13",
  "note": "<b>Remate:</b> 13...Axd6! y las blancas se rinden (0-1): si 14.Dxd8 Axh2#. Las negras explotaron la temeraria captura del peón.",
  "unit": "aperturas",
  "line": [
   "c5d6",
   "e7d8",
   "d6h2"
  ]
 },
 "A57": {
  "page": 4,
  "title": "Española · Variante Jänisch",
  "subtitle": "Tras 7.Cxc6 · juegan negras",
  "fen": "r1bqkbnr/ppp3pp/2N5/1B6/4p3/8/PPPP1PPP/R1BQK2R b KQkq - 0 7",
  "note": "<b>No hay que quedarse con material:</b> el contrajuego negro pasa por 7...Dd5 o 7...Dg5. Con <b>7...bxc6?</b> 8.Axc6+ Ad7 9.Dh5+ Re7 10.De5+ Ae6 11.f4! el rey negro queda en el centro.",
  "unit": "aperturas",
  "line": [
   "b7c6",
   "b5c6",
   "c8d7",
   "d1h5",
   "e8e7",
   "h5e5",
   "d7e6",
   "f2f4",
   "g8h6",
   "f4f5"
  ]
 },
 "A58": {
  "page": 4,
  "title": "El rey en el centro",
  "subtitle": "Variante Jänisch · tras 12.f5!",
  "fen": "r2q1b1r/p1p1k1pp/2B1b2n/4QP2/4p3/8/PPPP2PP/R1B1K2R b KQ - 0 12",
  "note": "<b>Ataque justificado:</b> 12...Cxf5 13.Tf1 Cd4 14.Dc5+ y las negras se rinden: si 14...Dd6 15.Dxd6+ y 16.Axa8.",
  "unit": "aperturas",
  "line": [
   "h6f5",
   "h1f1",
   "f5d4",
   "e5c5",
   "d8d6",
   "c5d6",
   "e7d6",
   "c6a8"
  ]
 },
 "A59": {
  "page": 0,
  "fen": "r1bqk1nr/pppnbppp/3p4/8/2BNP3/8/PPP2PPP/RNBQK2R w KQkq - 1 6",
  "line": [
   "c4f7",
   "e8f7",
   "d4e6",
   "d8e8",
   "e6c7",
   "e8f8",
   "d1h5",
   "g7g6",
   "h5d5",
   "f7f6",
   "c1g5",
   "f6g7",
   "c7e6"
  ],
  "note": "Esta posición se produce en la Defensa Philidor, después de 1.e4 e5 2.Cf3 d6 3.Ac4 Ae7 4.d4 exd4 5.Cxd4 Cd7? ¿Por qué se considera esta jugada un error, y cómo se refuta?",
  "group": "ejercicio",
  "set": "hoja",
  "title": "Un desarrollo que debilita",
  "subtitle": "Defensa Philidor · tras 5...Cd7?",
  "question": "Esta posición se produce en la Defensa Philidor, después de 1.e4 e5 2.Cf3 d6 3.Ac4 Ae7 4.d4 exd4 5.Cxd4 Cd7? ¿Por qué se considera esta jugada un error, y cómo se refuta?",
  "solution": "5...Cd7 es un error porque debilita la casilla e6 (ciega la diagonal del alfil), permitiendo la combinación <b>6.Axf7+!</b> Rxf7 7.Ce6 De8 8.Cxc7 Df8 9.Dh5+ g6 10.Dd5+ Rf6 11.Ag5+ Rg7 12.Ce6+ (1-0). Lo correcto es 5...Cf6."
 },
 "A60": {
  "page": 0,
  "fen": "r1b1kb1r/1p4pp/p2ppn2/8/2qNP3/2N1B3/PPP3PP/R2Q1RK1 w kq - 0 13",
  "line": [
   "f1f6",
   "g7f6",
   "d1h5",
   "e8d8",
   "h5f7",
   "f8e7",
   "d4f5",
   "h8e8",
   "e3b6",
   "d8d7",
   "a1d1"
  ],
  "note": "Aquí tenemos una posición de la Defensa Siciliana, en la que el rey negro sigue en el centro y sus alfiles aún no están desarrollados. Demasiados factores negativos para que queden impunes. ¿Cómo deben jugar las blancas?",
  "group": "ejercicio",
  "set": "hoja",
  "title": "El rey en el centro",
  "subtitle": "Defensa Siciliana · juegan blancas",
  "question": "Aquí tenemos una posición de la Defensa Siciliana, en la que el rey negro sigue en el centro y sus alfiles aún no están desarrollados. Demasiados factores negativos para que queden impunes. ¿Cómo deben jugar las blancas?",
  "solution": "<b>13.Txf6!</b> gxf6 14.Dh5+ Rd8 15.Df7 Ae7 16.Cf5! (1-0). Si 16...Te8 17.Ab6+ Rd7 18.Td1, con ataque decisivo."
 },
 "A61": {
  "page": 0,
  "fen": "r1bq1rk1/pp3ppp/4pb2/1PPp1n2/3P4/P1QBBN2/5PPP/1R3RK1 b - - 0 16",
  "line": [
   "f5e3",
   "f2e3",
   "c8d7"
  ],
  "note": "Las negras quisieron crear aquí un contrapeso a las acciones blancas en el flanco de dama, jugando 16...g5? y las blancas consiguieron ventaja. En lugar de ello, ¿cómo podrían haber igualado, sin alterar el equilibrio de la posición?",
  "group": "ejercicio",
  "set": "hoja",
  "title": "Sin alterar el equilibrio",
  "subtitle": "Juegan negras · en lugar de 16...g5?",
  "question": "Las negras quisieron crear aquí un contrapeso a las acciones blancas en el flanco de dama, jugando 16...g5? y las blancas consiguieron ventaja. En lugar de ello, ¿cómo podrían haber igualado, sin alterar el equilibrio de la posición?",
  "solution": "La maniobra correcta era <b>16...Cxe3!</b> (asegurándose la pareja de alfiles) 17.fxe3 Ad7."
 },
 "A62": {
  "page": 0,
  "fen": "r2q1rk1/2p2p1p/ppn1bbp1/7R/3P4/P1PB1N1P/5PP1/2BQR1K1 w - - 0 18",
  "line": [
   "f3g5",
   "f6g5",
   "c1g5",
   "d8d5",
   "d3e4",
   "d5b3",
   "d1d2",
   "f7f6",
   "e4c6",
   "g6h5",
   "g5h6"
  ],
  "note": "Con 17...g6 las negras creían haber neutralizado el ataque de la torre sobre h7. Sin embargo, la ofensiva era correcta. ¿De qué forma prosiguen su ataque las piezas blancas?",
  "group": "ejercicio",
  "set": "hoja",
  "title": "El ataque era correcto",
  "subtitle": "Gipslis – Rothflus, 1996 · juegan blancas",
  "question": "Con 17...g6 las negras creían haber neutralizado el ataque de la torre sobre h7. Sin embargo, la ofensiva era correcta. ¿De qué forma prosiguen su ataque las piezas blancas?",
  "solution": "Con <b>18.Cg5!!</b> Axg5 (si 18...gxh5, 19.Dxh5 Te8 20.Txe6! Axg5 21.Dxh7+ Rf8 22.Dh8#) 19.Axg5 (1-0). Si 19...Dd5, 20.Ae4 Db3 21.Dd2! f6 22.Axc6 gxh5 23.Ah6, con ventaja decisiva. Gipslis – Rothflus (1996)."
 },
 "E1": {
  "page": 0,
  "fen": "r2qnr1k/1p3pp1/p1nP4/4p1QP/2B5/5P2/PP2N3/1K4RR w - - 1 30",
  "line": [
   "g5g6",
   "d8f6",
   "e2c3",
   "c6d4",
   "d6d7",
   "e8d6",
   "c3d5",
   "f6f5",
   "c4d3",
   "f7g6",
   "h5g6",
   "h8g8",
   "d5e7"
  ],
  "note": "Las negras acaban de alejar su rey en lugar de cambiar damas. Juegan blancas: ¿qué pieza puede ofrecerse para abrir las columnas contra el enroque?",
  "group": "ejercicio",
  "title": "Las columnas g y h",
  "subtitle": "Lalic – Miles, Hastings 1995-96",
  "question": "Las negras acaban de alejar su rey en lugar de cambiar damas. Juegan blancas: ¿qué pieza puede ofrecerse para abrir las columnas contra el enroque?",
  "solution": "<b>30.Dg6!</b> Si 30...fxg6?? 31.hxg6+ y mate. Tras 30...Df6 31.Cc3 Cd4 lo más fuerte era 32.d7! Cd6 33.Cd5 Df5+ 34.Ad3! fxg6 35.hxg6+ Rg8 36.Ce7# (análisis de B. Lalic)."
 },
 "E2": {
  "page": 0,
  "fen": "r1bqk1nr/pppp1ppp/8/4b3/2B1P3/2P5/P4PPP/RNBQK2R w KQkq - 0 9",
  "line": [
   "c4f7",
   "e8f7",
   "d1d5",
   "f7f6",
   "f2f4",
   "e5c3",
   "b1c3",
   "c7c6",
   "d5g5"
  ],
  "note": "Las negras han perdido tiempo con su alfil y su rey sigue en el centro. Juegan blancas: ¿cómo se saca partido de la diagonal del alfil de c4?",
  "group": "ejercicio",
  "title": "El rey sin enroque",
  "subtitle": "Winawer – André · Gambito Evans",
  "question": "Las negras han perdido tiempo con su alfil y su rey sigue en el centro. Juegan blancas: ¿cómo se saca partido de la diagonal del alfil de c4?",
  "solution": "<b>9.Axf7+!</b> Rxf7 10.Dd5+ Rf6 11.f4 Axc3+ 12.Cxc3 c6?? 13.Dg5+ y las negras abandonaron. Era mejor 12...Re7, pero tras 13.Aa3+ d6 14.O-O-O la posición blanca es abrumadora."
 },
 "E3": {
  "page": 0,
  "fen": "r1b5/pp2qk1p/2p3p1/n7/3p4/4r1P1/PPPN1K1P/R1B2Q1R b - - 1 19",
  "line": [
   "c8h3",
   "f1d1",
   "a8f8",
   "d2f3",
   "f7e8"
  ],
  "note": "El rey blanco está expuesto y sus piezas siguen sin desarrollar. Juegan negras: ¿qué pieza falta por incorporar al ataque, ganando además un tiempo?",
  "group": "ejercicio",
  "title": "Todas las piezas al ataque",
  "subtitle": "Meek – Morphy, Mobile 1855 · juegan negras",
  "question": "El rey blanco está expuesto y sus piezas siguen sin desarrollar. Juegan negras: ¿qué pieza falta por incorporar al ataque, ganando además un tiempo?",
  "solution": "<b>19...Ah3!</b> 20.Dd1 (hay que evitar ...Te2+ y ...De3) 20...Tf8 21.Cf3 Re8 y las blancas se rindieron."
 },
 "E4": {
  "page": 0,
  "fen": "r3k2r/p1p2ppp/2p5/4P3/2Q1p1bq/4b1P1/PPP2P1P/RN2K2R b KQkq - 0 14",
  "line": [
   "h4d8",
   "f2e3",
   "d8d1",
   "e1f2",
   "d1f3",
   "f2g1",
   "g4h3",
   "c4c6",
   "e8f8",
   "c6a8",
   "f8e7"
  ],
  "note": "La dama negra está atacada. Juegan negras: en vez de retirarla sin más, busca la retirada que crea una amenaza directa contra el rey.",
  "group": "ejercicio",
  "title": "Un tiempo decisivo",
  "subtitle": "Lichtenhein – Morphy · juegan negras",
  "question": "La dama negra está atacada. Juegan negras: en vez de retirarla sin más, busca la retirada que crea una amenaza directa contra el rey.",
  "solution": "<b>14...Dd8!</b> amenaza mate en d1. 15.fxe3 Dd1+ 16.Rf2 Df3+ 17.Rg1 Ah3 18.Dxc6+ Rf8 19.Dxa8+ Re7! y las blancas no pueden seguir jugando."
 },
 "E5": {
  "page": 0,
  "fen": "r2qr3/pp1nb1pp/2p1Q3/5pk1/P2PnN2/4P3/1P3PPP/R1B2RK1 w - - 4 16",
  "line": [
   "h2h4",
   "g5h4",
   "g2g3",
   "h4g5",
   "f4h3",
   "g5h5",
   "e6f5"
  ],
  "note": "El rey negro ha salido hasta g5. Juegan blancas: ¿cómo se le impide volver, aunque cueste un peón?",
  "group": "ejercicio",
  "title": "La caza del rey",
  "subtitle": "Defensa Eslava · juegan blancas",
  "question": "El rey negro ha salido hasta g5. Juegan blancas: ¿cómo se le impide volver, aunque cueste un peón?",
  "solution": "<b>16.h4+!</b> Rxh4 17.g3+ Rg5 18.Ch3+ Rh5 19.Dxf5+ y las negras abandonaron."
 },
 "E6": {
  "page": 0,
  "fen": "r2q1rk1/pp3ppp/2pP1n2/2b5/B7/2NN1b2/PPPP1P1P/R1B1QRK1 b - - 0 12",
  "line": [
   "f6g4",
   "e1e7",
   "c5d6",
   "e7d8",
   "d6h2"
  ],
  "note": "El enroque blanco está destrozado y el alfil de f3 domina las casillas blancas. Juegan negras: ¿qué pieza debe acercarse para crear dos amenazas a la vez?",
  "group": "ejercicio",
  "title": "La llaga de la posición",
  "subtitle": "Abonyi – Hromadka, Praga 1908 · juegan negras",
  "question": "El enroque blanco está destrozado y el alfil de f3 domina las casillas blancas. Juegan negras: ¿qué pieza debe acercarse para crear dos amenazas a la vez?",
  "solution": "<b>12...Cg4!</b> amenaza tanto 13...Dh4 como 13...Axd6. Tras 13.De7 Axd6! las blancas se rindieron: si 14.Dxd8 Axh2#."
 },
 "G1": {
  "page": 0,
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "line": [
   "e2e4",
   "e7e5",
   "g1f3",
   "b8c6",
   "f1c4",
   "f8c5",
   "d2d4",
   "e5d4",
   "f3g5",
   "g8h6",
   "g5f7",
   "h6f7",
   "c4f7",
   "e8f7",
   "d1h5",
   "g7g6",
   "h5c5",
   "d7d6",
   "c5b5",
   "h8e8",
   "b5b3",
   "d6d5",
   "f2f3",
   "c6a5",
   "b3d3",
   "d5e4",
   "f3e4",
   "d8h4",
   "g2g3",
   "e8e4",
   "e1f2",
   "h4e7",
   "b1d2",
   "e4e3",
   "d3b5",
   "c7c6",
   "b5f1",
   "c8h3",
   "f1d1",
   "a8f8",
   "d2f3",
   "f7e8"
  ],
  "note": "Las blancas atacan en la jugada 5 con dos piezas. Morphy devuelve el material, desarrolla todo su ejército y castiga a la dama y al rey enemigos.",
  "group": "partida",
  "unitLabel": "02 · Ataque prematuro",
  "title": "Meek – Morphy",
  "subtitle": "Mobile 1855 · 0-1 · partida completa",
  "question": "Las blancas atacan en la jugada 5 con dos piezas. Morphy devuelve el material, desarrolla todo su ejército y castiga a la dama y al rey enemigos.",
  "solution": "El ataque prematuro altera el equilibrio en contra de quien lo emprende: tras 9.Dxc5 las blancas solo tienen la dama en juego."
 },
 "G2": {
  "page": 0,
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "line": [
   "e2e4",
   "e7e5",
   "g1f3",
   "b8c6",
   "d2d4",
   "e5d4",
   "f1c4",
   "g8f6",
   "e4e5",
   "d7d5",
   "c4b5",
   "f6e4",
   "f3d4",
   "c8d7",
   "d4c6",
   "b7c6",
   "b5d3",
   "f8c5",
   "d3e4",
   "d8h4",
   "d1e2",
   "d5e4",
   "c1e3",
   "d7g4",
   "e2c4",
   "c5e3",
   "g2g3",
   "h4d8",
   "f2e3",
   "d8d1",
   "e1f2",
   "d1f3",
   "f2g1",
   "g4h3",
   "c4c6",
   "e8f8",
   "c6a8",
   "f8e7"
  ],
  "note": "Un solo cambio inoportuno, 10.Axe4, basta para romper el equilibrio. Observa cómo cada jugada negra crea una amenaza.",
  "group": "partida",
  "unitLabel": "03 · Notas discordantes",
  "title": "Lichtenhein – Morphy",
  "subtitle": "Nueva York 1857 · 0-1 · partida completa",
  "question": "Un solo cambio inoportuno, 10.Axe4, basta para romper el equilibrio. Observa cómo cada jugada negra crea una amenaza.",
  "solution": "10...Dh4! ataca e4 y f2; 14...Dd8! gana el tiempo decisivo. Al final ni dos torres de ventaja salvan al rey blanco."
 },
 "G3": {
  "page": 0,
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "line": [
   "e2e4",
   "e7e5",
   "g1f3",
   "b8c6",
   "b1c3",
   "g8f6",
   "f1b5",
   "c6d4",
   "b5a4",
   "c7c6",
   "e1g1",
   "f8c5",
   "f3e5",
   "d7d6",
   "e5d3",
   "c8g4",
   "d1e1",
   "d4f3",
   "g2f3",
   "g4f3",
   "e4e5",
   "e8g8",
   "e5d6",
   "f6g4",
   "e1e7",
   "c5d6"
  ],
  "note": "Capturar el peón de e5 en la jugada 7 cuesta la partida en solo trece jugadas.",
  "group": "partida",
  "unitLabel": "04 · Aperturas",
  "title": "Abonyi – Hromadka",
  "subtitle": "Praga 1908 · 0-1 · partida completa",
  "question": "Capturar el peón de e5 en la jugada 7 cuesta la partida en solo trece jugadas.",
  "solution": "9...Cf3+!! destruye el enroque; 12...Cg4! y 13...Axd6! rematan: si 14.Dxd8 Axh2#."
 }
};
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
  readStored('equilibrio-posicion-positions', {}),
  Object.keys(positions),
  fen => validityOf(fen) === null
);
Object.entries(storedPositions).forEach(([key, value]) => {
  positions[key].fen = value.fen;
  positions[key].line = [];
});
if (storedChanged) writeStored('equilibrio-posicion-positions', storedPositions);

let activeUnit = 'equilibrio';
let activePosition = 'A44';
let baseFen = positions[activePosition].fen;
let game;
try { game = new Chess(baseFen); } catch { baseFen = originalFens[activePosition]; positions[activePosition].fen = baseFen; game = new Chess(baseFen); }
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
    const g = new Chess(baseFen);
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
  game = new Chess(baseFen);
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
  saveLessonMovesOfflineFirst('alteracion-del-equilibrio', key, positions[key].fen, moves).then((res) => {
    $('#movesStatus').textContent = res.cloud
      ? `Partida de ${key} guardada aquí y en la nube.`
      : `Partida de ${key} guardada localmente · se subirá al volver internet.`;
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
let boardSettings = sanitizeBoardStyle(readStored('equilibrio-posicion-board-style', {}));
const textOverrides = sanitizeTexts(readStored('equilibrio-posicion-texts', {}), Object.keys(lessonUnits));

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
  writeStored('equilibrio-posicion-board-style', boardSettings);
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
    cell.addEventListener('click', () => handleSquare(square));
    board.append(cell);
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
  $('#turnLabel').textContent = boardEditMode ? 'Edición' : (game.isGameOver() ? 'Partida terminada' : displaySide());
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
  try { new Chess(fen); return null; } catch (e) { return e instanceof Error ? e.message : 'FEN no válida'; }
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
  const stored = readStored('equilibrio-posicion-positions', {});
  stored[activePosition] = { fen: baseFen };
  writeStored('equilibrio-posicion-positions', stored);
  const key = activePosition, fen = baseFen;
  updatePositionEditorUI(`Guardando ${key} en la nube…`);
  supabase.from('diagram_positions').upsert({ key, fen, moves: [], updated_at: new Date().toISOString() }).then(({ error }) => {
    updatePositionEditorUI(error ? `No se pudo guardar en la nube (${key} queda solo en este navegador).` : `${key} guardado en la nube: se verá así en todos los dispositivos.`);
  });
}

function restoreOriginalPosition() {
  positions[activePosition].fen = originalFens[activePosition];
  positions[activePosition].line = [...originalLines[activePosition]];
  const stored = readStored('equilibrio-posicion-positions', {});
  delete stored[activePosition];
  writeStored('equilibrio-posicion-positions', stored);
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
    <button class="open-position" id="openUnitPosition">Abrir ${unit.position} en el tablero →</button>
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
  writeStored('equilibrio-posicion-texts', textOverrides);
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
      writeStored('equilibrio-posicion-texts', textOverrides);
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
      ${key}<small>pág. ${position.page + 12}</small>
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
    game = new Chess(baseFen);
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
  $('#positionKicker').textContent = position.group === 'partida' ? `PARTIDA FAMOSA · ${position.unitLabel}` : position.group === 'ejercicio' ? `EJERCICIO · DIAGRAMA ${key}` : `DIAGRAMA ${key} · PÁGINA ${position.page + 12}`;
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
    const g = new Chess(baseFen); const lm = [];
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
  game = new Chess(baseFen);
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
  try { clone = new Chess(fen); } catch { return pv; }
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
  $('#sourceTitle').textContent = SOURCE_TITLES[sourcePage] || `Página ${sourcePage + 12}`;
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
  writeStored('equilibrio-posicion-texts', textOverrides);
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
  writeStored('equilibrio-posicion-texts', textOverrides);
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
    flushPendingLessonMoves('alteracion-del-equilibrio').then((n) => {
      if (n > 0) syncCloudPositions();
    });
  });
  [renderUnitTabs, renderLesson, renderDiagramList, () => loadPosition(activePosition), initializeEvents, applyBoardStyle, initEngine]
    .forEach(step => { try { step(); } catch (error) { console.error('Error al iniciar la clase:', error); } });
  syncCloudPositions();
}

async function syncCloudPositions() {
  try {
    await flushPendingLessonMoves('alteracion-del-equilibrio');
    const pendingMoves = readPendingLessonMoves('alteracion-del-equilibrio');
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
    writeStored('equilibrio-posicion-positions', local);
    renderDiagramList();
    loadPosition(activePosition);
  } catch (error) { console.error('No se pudieron cargar las posiciones de la nube:', error); }
}


// Visor estilo Kárpov para Ejercicios y Partidas famosas (no modifica los datos guardados).
const sectionState = { ejercicio: { key: null, ply: 0, solved: {}, pick: null, msg: '' }, partida: { key: null, ply: 0 } };
function sectionMoves(p) {
  const out = [];
  try {
    const g = new Chess(p.fen);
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
  let g; try { g = new Chess(fen); } catch { return; }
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
  const solved = group !== 'ejercicio' || !moves.length || st.solved[st.key];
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
        <div class="kv-comment"><span>${last ? `Jugada ${startNo - 1 + Math.ceil((st.ply + (blackFirst ? 1 : 0)) / 2)}. ${figurine(last.san)}` : (group === 'partida' ? 'Partida famosa' : 'Ejercicio ' + st.key)}</span><p>${p.question || p.note || ''}</p></div>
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
    const next = new Chess(fen);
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
  if (st.eng) {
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
