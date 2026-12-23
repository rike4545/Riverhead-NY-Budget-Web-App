import outline from '../public/data/geo/riverhead-outline.json'

// The Town of Riverhead's outline, from the County's election districts
// (etl/build_town_shape.py). Page headers and the footer carry it in their own
// colours; it is a picture and says nothing, so it is hidden from screen readers.
export const TOWN_VIEWBOX = `-4 -4 ${outline.width + 8} ${outline.height + 8}`
export const townOutline = outline.path

export default function TownShape({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={TOWN_VIEWBOX} aria-hidden="true" focusable="false">
      <path d={townOutline} />
    </svg>
  )
}
