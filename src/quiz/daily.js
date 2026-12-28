// The daily session is reproducible on reload without storing its questions.
// Seed a small deterministic generator with the local calendar date.
export const DAILY_COUNT = 5;

export function dailyRandom(dateKey) {
  let state = Number(dateKey.replaceAll('-', ''));
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  // Discard the strongly correlated first values from neighboring dates.
  next();
  next();
  return next;
}
