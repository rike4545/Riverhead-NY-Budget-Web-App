// Short money and percent formats shared by the budget infographics.
export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
export const signedMoney = (n: number) => `${n < 0 ? '−' : '+'}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`
/** "$11.4M", "$550K", "$60K": for a bar with no room for the exact figure, which its table or detail line gives. */
export const shortMoney = (n: number) => {
  const a = Math.abs(n)
  if (a >= 999_500) return `$${(a / 1_000_000).toFixed(1)}M`
  return a >= 1000 ? `$${Math.round(a / 1000)}K` : `$${Math.round(a)}`
}
export const signedShort = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n) >= 999_500 ? `$${(Math.abs(n) / 1_000_000).toFixed(2)}M` : shortMoney(n)}`
export const pct1 = (n: number) => `${n.toFixed(1)}%`
export const pct2 = (n: number) => `${n.toFixed(2)}%`
