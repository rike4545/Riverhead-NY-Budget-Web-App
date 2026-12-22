import type { ReactNode } from 'react'

// The flat card every infographic sits in, so a chart looks the same on every
// page. It is a size container: with room, the words sit beside the plot (site.css).
export default function ChartCard({ children, id }: { children: ReactNode; id?: string }) {
  return <section id={id} data-infographic className="rbl-infographic">{children}</section>
}
