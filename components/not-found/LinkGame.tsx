'use client';
// The 404 puzzle: turn the tiles until the broken link runs from "You" to "Home". Every tile is a straight or a corner
// piece, so the link is a single line that can be followed tile by tile. A solvable route is laid first, then scrambled.
import { useEffect, useRef, useState } from 'react';

const N = 1, E = 2, S = 4, W = 8; // the sides a piece opens to
const SIDES = [[N, 0, -1, S, 'top'], [E, 1, 0, W, 'right'], [S, 0, 1, N, 'bottom'], [W, -1, 0, E, 'left']] as const;
const SIZES = [[4, 3], [4, 4], [5, 4], [5, 5]] as const; // columns × rows, one step harder each round

type Tile = { base: number; turns: number };
type Puzzle = { cols: number; rows: number; from: number; to: number; tiles: Tile[]; route: [cell: number, open: number][] };

const rand = (n: number) => Math.floor(Math.random() * n);
/** the sides a piece opens to after `turns` quarter turns clockwise */
const openings = ({ base, turns }: Tile) => { let m = base; for (let i = 0; i < turns % 4; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };

/** follows the link from "You": the tiles it reaches, and whether it gets to "Home" */
function trace(p: Puzzle) {
  const lit = new Set<number>();
  let cell = p.from * p.cols, entry: number = W;
  while (!lit.has(cell)) {
    const open = openings(p.tiles[cell]);
    if (!(open & entry)) break;
    lit.add(cell);
    const [, dx, dy, opposite] = SIDES.find((s) => s[0] === (open & ~entry))!;
    const x = (cell % p.cols) + dx, y = Math.floor(cell / p.cols) + dy;
    if (x === p.cols && y === p.to) return { lit, solved: true };
    if (x < 0 || y < 0 || x >= p.cols || y >= p.rows) break;
    cell = y * p.cols + x;
    entry = opposite;
  }
  return { lit, solved: false };
}

/** a random walk from the left edge (row `from`) to the right edge (row `to`) that never crosses itself */
function walk(cols: number, rows: number, from: number, to: number) {
  const seen = new Set<number>(), path: number[] = [];
  const step = (cell: number): boolean => {
    seen.add(cell); path.push(cell);
    if (cell === to * cols + cols - 1) return true;
    for (const [, dx, dy] of [...SIDES].sort(() => Math.random() - 0.5)) {
      const x = (cell % cols) + dx, y = Math.floor(cell / cols) + dy;
      if (x >= 0 && y >= 0 && x < cols && y < rows && !seen.has(y * cols + x) && step(y * cols + x)) return true;
    }
    path.pop();
    return false;
  };
  step(from * cols);
  return path;
}

function makePuzzle(round: number): Puzzle {
  const [cols, rows] = SIZES[round % SIZES.length];
  let from = 0, to = 0, path: number[] = [];
  for (let tries = 0; tries < 30 && path.length < cols + 2; tries++) {
    from = rand(rows); to = rand(rows);
    path = walk(cols, rows, from, to);
  }
  const side = (a: number, b: number) => (b === a - cols ? N : b === a + cols ? S : b === a + 1 ? E : W);
  const route = path.map((cell, i): [number, number] =>
    [cell, (i === 0 ? W : side(cell, path[i - 1])) | (i === path.length - 1 ? E : side(cell, path[i + 1]))]);
  const wanted = new Map(route);
  const tiles = Array.from({ length: cols * rows }, (_, cell) => {
    const open = wanted.get(cell);
    const straight = open === undefined ? Math.random() < 0.4 : open === (N | S) || open === (E | W);
    return { base: straight ? N | S : N | E, turns: rand(4) };
  });
  const puzzle = { cols, rows, from, to, tiles, route };
  while (trace(puzzle).solved) tiles[path[rand(path.length)]].turns++; // never hand out a finished puzzle
  return puzzle;
}

export default function LinkGame({ action }: { action: { href: string; label: string } }) {
  const [round, setRound] = useState(0);
  const [puzzle, setPuzzle] = useState(() => makePuzzle(0)); // client only (loaded with ssr: false), so random is fine
  const [moves, setMoves] = useState(0);
  const [at, setAt] = useState(0); // the one tile reached by Tab; arrow keys move from there
  const board = useRef<HTMLDivElement>(null), go = useRef<HTMLAnchorElement>(null);
  const { cols, rows, from, to, tiles } = puzzle;
  const { lit, solved } = trace(puzzle);

  useEffect(() => {
    board.current?.closest('.bl-404')?.classList.toggle('is-solved', solved); // the big 404 celebrates too
    if (solved && board.current?.contains(document.activeElement)) go.current?.focus();
  }, [solved]);

  const turn = (cell: number, by = 1) => {
    if (solved) return;
    setPuzzle((p) => ({ ...p, tiles: p.tiles.map((t, i) => (i === cell ? { ...t, turns: t.turns + by } : t)) }));
    setMoves((m) => m + 1);
    setAt(cell);
  };
  const hint = () => {
    const wrong = puzzle.route.find(([cell, open]) => openings(tiles[cell]) !== open);
    if (!wrong) return;
    let by = 1;
    while (by < 4 && openings({ ...tiles[wrong[0]], turns: tiles[wrong[0]].turns + by }) !== wrong[1]) by++;
    turn(wrong[0], by);
  };
  const start = (next: number) => { setRound(next); setPuzzle(makePuzzle(next)); setMoves(0); setAt(0); };
  const arrows = (e: React.KeyboardEvent) => {
    const move = { ArrowUp: -cols, ArrowDown: cols, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const next = at + move;
    if (next < 0 || next >= cols * rows || (Math.abs(move) === 1 && Math.floor(next / cols) !== Math.floor(at / cols))) return;
    setAt(next);
    board.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  };

  return (
    <section className={`bl-game${solved ? ' is-solved' : ''}`} aria-labelledby="bl-game-title">
      <div className="bl-game__head">
        <h2 id="bl-game-title">Reconnect the broken link</h2>
        <p>Round {round + 1} · {moves} {moves === 1 ? 'move' : 'moves'}</p>
      </div>

      <div className="bl-game__board" ref={board} onKeyDown={arrows} role="group"
        aria-label={`Puzzle board. You are on the left of row ${from + 1}, home is on the right of row ${to + 1}. Arrow keys move, Enter turns a tile.`}
        style={{ gridTemplateColumns: `36px repeat(${cols}, minmax(0, 1fr)) 36px` }}>
        {tiles.map((tile, cell) => {
          const open = openings(tile), straight = tile.base === (N | S);
          return (
            <button key={`${round}-${cell}`} type="button" tabIndex={cell === at ? 0 : -1} aria-disabled={solved}
              className={`bl-game__tile${lit.has(cell) ? ' is-lit' : ''}`}
              style={{ gridColumn: (cell % cols) + 2, gridRow: Math.floor(cell / cols) + 1 }}
              aria-label={`Row ${Math.floor(cell / cols) + 1}, column ${(cell % cols) + 1}: ${straight ? 'straight' : 'corner'} piece joining ${SIDES.filter((s) => open & s[0]).map((s) => s[4]).join(' and ')}${lit.has(cell) ? ', linked' : ''}`}
              onClick={() => turn(cell)}>
              <svg viewBox="0 0 40 40" aria-hidden="true" style={{ transform: `rotate(${tile.turns * 90}deg)` }}>
                <path d={straight ? 'M20 0V40' : 'M20 0A20 20 0 0 0 40 20'} />
              </svg>
            </button>
          );
        })}
        <span className="bl-game__node" style={{ gridColumn: 1, gridRow: from + 1 }}>
          <i className="bl-game__dot is-lit" />You
        </span>
        <span className="bl-game__node bl-game__node--home" style={{ gridColumn: cols + 2, gridRow: to + 1 }}>
          <i className={`bl-game__dot${solved ? ' is-lit' : ''}`}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 7.5 8 3l5.5 4.5M4 6.8V13h8V6.8" /></svg>
          </i>Home
          {solved && <span className="bl-game__burst" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--turn': `${i * 20}deg`, '--far': `${46 + (i % 3) * 22}px` } as React.CSSProperties} />)}</span>}
        </span>
      </div>

      <p className="bl-game__status" role="status">
        {solved ? `Link restored in ${moves} ${moves === 1 ? 'move' : 'moves'}.` : 'Tap a tile to turn it. Join You to Home.'}
      </p>
      <div className="bl-game__actions">
        {solved ? (
          <>
            <a ref={go} href={action.href} className="bl-404__btn bl-404__btn--accent">{action.label}</a>
            <button type="button" className="bl-404__btn bl-404__btn--quiet" onClick={() => start(round + 1)}>Next puzzle</button>
          </>
        ) : (
          <>
            <button type="button" className="bl-404__btn bl-404__btn--quiet" onClick={hint}>Hint</button>
            <button type="button" className="bl-404__btn bl-404__btn--quiet" onClick={() => start(round)}>New puzzle</button>
          </>
        )}
      </div>
    </section>
  );
}
