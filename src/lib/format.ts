/** 把纳米长度写成带单位的通俗读数。 */
export function formatNm(nm: number): string {
  const trim = (v: number) => `${Number(v.toPrecision(2))}`;
  if (nm >= 1e9) return `${trim(nm / 1e9)} 米`;
  if (nm >= 1e7) return `${trim(nm / 1e7)} 厘米`;
  if (nm >= 1e6) return `${trim(nm / 1e6)} 毫米`;
  if (nm >= 1e3) return `${trim(nm / 1e3)} 微米`;
  return `${trim(nm)} 纳米`;
}

/** 对数标尺上的位置（0–100），范围 0.1 纳米 … 10 厘米。 */
export function logPosition(nm: number, minNm = 0.1, maxNm = 1e8): number {
  const v = Math.log10(Math.max(minNm, Math.min(maxNm, nm)));
  const lo = Math.log10(minNm);
  const hi = Math.log10(maxNm);
  return ((v - lo) / (hi - lo)) * 100;
}
