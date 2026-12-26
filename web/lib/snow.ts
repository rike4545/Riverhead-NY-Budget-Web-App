// Snow, drawn two ways: at the top of a page when it is snowing in Riverhead (components/WeatherScene.tsx), and over the whole
// page when a reader asks for it (components/Snowfall.tsx).

const part = (n: number) => n - Math.floor(n)
/** Where the nth flake goes, across and down, each from 0 to 1. They are spread evenly (the R2 sequence) and then nudged, so they make no clumps and no rows, and are the same every time. */
export const scatter = (n: number): [across: number, down: number] => [part(n * 0.7548776662 + 0.05 * Math.sin(n * 7.3)), part(n * 0.569840291 + 0.05 * Math.cos(n * 5.1))]
