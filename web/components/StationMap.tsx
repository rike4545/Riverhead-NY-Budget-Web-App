// A sketch of the two lots by the train station, for /train-station/. It is
// traced from two Town documents: the aerial photograph in the 2021 request
// (Figure 3) and the site plan in the 2022 hearing slides (slide 19). The Town's
// lot is filled and the County's is an outline, so who owns which doesn't depend
// on colour. Street names are HTML over the drawing, not SVG text, so they keep
// their size on a phone; the one that doesn't fit there (is-wide) is left out.

const VIEW = { x: 60, y: 115, w: 700, h: 370 }
const at = (x: number, y: number, turn = 0) => ({ left: `${((x - VIEW.x) / VIEW.w) * 100}%`, top: `${((y - VIEW.y) / VIEW.h) * 100}%`, '--turn': `${turn}deg` }) as React.CSSProperties

const STREETS = [
  'M60 252 L320 236 L505 196 L760 160', // Railroad Street, which becomes Railroad Avenue
  'M75 235 L212 455', // Osborne Avenue
  'M320 236 L382 384', // Cedar Avenue
  'M212 455 L585 300', // Court Street
  'M505 170 L640 372 L706 480', // Griffing Avenue
]

export default function StationMap() {
  return (
    <figure className="rbl-fig">
      <figcaption>
        <div className="rbl-fig-title">The Town’s lot faces the station. The County’s is a block east.</div>
      </figcaption>
      <div className="rbl-fig-plot">
        <div className="rbl-chart">
          <div
            className="rbl-station-map"
            role="img"
            aria-label="Sketch map with north at the top. The Town’s lot is just south of the train station, between Osborne Avenue, Railroad Street, Cedar Avenue and Court Street. The County’s lot is one block east, at Griffing and Railroad Avenues. The County courts are south of Court Street, between the two lots."
          >
            <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true" focusable="false">
              {STREETS.map((d) => <path key={d} d={d} fill="none" stroke="var(--rbl-track)" strokeWidth={18} strokeLinejoin="round" />)}
              <path d="M60 196 L760 122" stroke="var(--rbl-text-muted)" strokeWidth={3} />
              <path d="M60 196 L760 122" stroke="var(--rbl-text-muted)" strokeWidth={11} strokeDasharray="2 10" />
              <polygon points="236,190 304,183 306,205 238,212" fill="var(--rbl-surface-3)" stroke="var(--rbl-text-muted)" strokeWidth={1.5} />
              <polygon points="408,393 588,318 662,430 455,474" fill="var(--rbl-surface-3)" stroke="var(--rbl-border-strong)" strokeWidth={1.5} />
              <polygon points="104,266 306,253 352,370 222,436" fill="var(--rbl-series-blue)" />
              <polygon points="548,207 668,181 748,300 648,354" fill="var(--rbl-surface)" stroke="var(--rbl-series-teal)" strokeWidth={5} strokeLinejoin="round" />
            </svg>
            <span style={at(270, 148)}>Train station</span>
            <span className="is-lot is-filled" style={at(240, 334)}>Town lot</span>
            <span className="is-lot" style={at(654, 266)}>County<br />lot</span>
            <span style={at(536, 402)}>County courts</span>
            <span style={at(150, 216, -4)}>Railroad St</span>
            <span className="is-wide" style={at(432, 240, -12)}>Railroad Ave</span>
            <span style={at(119, 360, 58)}>Osborne Ave</span>
            <span style={at(377, 298, 67)}>Cedar Ave</span>
            <span style={at(308, 446, -22.6)}>Court St</span>
            <span style={at(708, 426, 58.6)}>Griffing Ave</span>
          </div>
        </div>
      </div>
      <div className="rbl-fig-foot">
        <p className="rbl-fig-source">A rough sketch with north at the top. Traced from the aerial photograph in the Town’s 2021 request and the site plan in the developers’ 2022 slides.</p>
      </div>
    </figure>
  )
}
