/** 順位軸の目盛り。両端を必ず含め、間は整数の等間隔にする。 */
export function getRankTicks(min: number, max: number, maxIntervals = 6): number[] {
  if (max <= min) return [min];
  const step = Math.max(1, Math.ceil((max - min) / maxIntervals));
  const ticks: number[] = [];
  for (let rank = min; rank < max; rank += step) ticks.push(rank);
  // 最後の間隔が狭いと文字が重なるため、直前の目盛りを省く。
  if (ticks.length > 1 && max - ticks.at(-1)! < step / 2) ticks.pop();
  ticks.push(max);
  return ticks;
}
