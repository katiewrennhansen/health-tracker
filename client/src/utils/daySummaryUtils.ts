/** Small formatting helpers for the day and week summaries, unit tested without React. */

/** Minutes as "15 h 30 m" (or "45 m" under an hour). */
export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${m} m` : `${m} m`;
};
