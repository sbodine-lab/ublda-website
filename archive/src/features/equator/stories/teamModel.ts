/* The model in Hong and Page, "Groups of diverse problem solvers can outperform
   groups of high-ability problem solvers" (PNAS, 2004), on a smaller ring.

   Each spot on a ring has a random value from 0 to 100. A solver has three
   different step sizes from 1 to 12 and moves to any higher spot it can reach.
   A team works as a relay: each member starts where the last one got stuck,
   until nobody can climb. A score is the average over every starting spot. */
export const SPOTS = 500;
const REACH = 12;
const TEAM = 10;

type Solver = [number, number, number];
export type Result = { best: number; mixed: number };

function climb(ring: Float64Array, solver: Solver, from: number) {
  let at = from;
  let misses = 0;
  for (let i = 0; misses < 3; i = (i + 1) % 3) {
    const next = (at + solver[i]) % ring.length;
    if (ring[next] > ring[at]) {
      at = next;
      misses = 0;
    } else misses += 1;
  }
  return at;
}

const average = (ring: Float64Array, finish: (from: number) => number) => {
  let total = 0;
  for (let from = 0; from < ring.length; from++) total += ring[finish(from)];
  return total / ring.length;
};

export function relay(ring: Float64Array, team: Solver[]) {
  return average(ring, (from) => {
    let at = from;
    let quiet = 0;
    for (let i = 0; quiet < team.length; i = (i + 1) % team.length) {
      const next = climb(ring, team[i], at);
      quiet = next === at ? quiet + 1 : 0;
      at = next;
    }
    return at;
  });
}

const solvers: Solver[] = [];
for (let a = 1; a <= REACH; a++)
  for (let b = 1; b <= REACH; b++)
    for (let c = 1; c <= REACH; c++)
      if (a !== b && b !== c && a !== c) solvers.push([a, b, c]);

export function runTeams(random: () => number = Math.random): Result {
  const ring = Float64Array.from({ length: SPOTS }, () => random() * 100);
  const ranked = solvers
    .map((solver) => ({ solver, score: average(ring, (from) => climb(ring, solver, from)) }))
    .sort((a, b) => b.score - a.score);
  const pool = [...solvers];
  const mixed = Array.from({ length: TEAM }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return { best: relay(ring, ranked.slice(0, TEAM).map((r) => r.solver)), mixed: relay(ring, mixed) };
}
