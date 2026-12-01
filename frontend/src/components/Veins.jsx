const TRUNKS = [
  'M-40 640 C160 570 250 710 420 650 S650 520 770 565 S990 705 1150 640 S1390 520 1500 560',
  'M1500 110 C1320 160 1250 70 1100 135 S900 265 815 220 S640 115 540 165 S380 250 300 200',
  'M-40 170 C110 215 170 110 310 160 S430 270 380 360 S300 470 340 560',
  'M1500 830 C1350 780 1300 880 1170 845 S960 760 880 840 S760 960 700 980',
]
const BRANCHES = [
  'M420 650 C470 585 525 565 560 470 S640 360 705 330',
  'M770 565 C810 625 865 665 905 765 S965 880 1005 950',
  'M1100 135 C1080 200 1125 260 1065 325 S990 420 1010 480',
  'M815 220 C790 280 835 335 780 400',
  'M310 160 C330 90 400 60 450 -20',
  'M1150 640 C1210 600 1250 520 1330 500 S1430 430 1500 440',
  'M1170 845 C1150 790 1090 760 1080 700',
  'M380 360 C440 380 470 430 540 420',
  'M565 470 C600 500 650 490 680 520',
  'M1065 325 C1120 340 1160 390 1230 380',
]

export default function Veins({ subtle = false }) {
  return (
    <div className={`veins ${subtle ? 'veins--subtle' : ''}`} aria-hidden>
      <span className="veins__orb veins__orb--a" />
      <span className="veins__orb veins__orb--b" />
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" focusable="false">
        <defs>
          <linearGradient id="vein-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1D4ED8" />
            <stop offset=".5" stopColor="#3B82F6" />
            <stop offset="1" stopColor="#38BDF8" />
          </linearGradient>
          <filter id="vein-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
          <radialGradient id="vein-fade" cx=".5" cy=".45" r=".6">
            <stop offset="0" stopColor="#fff" stopOpacity=".25" />
            <stop offset=".55" stopColor="#fff" stopOpacity=".7" />
            <stop offset="1" stopColor="#fff" stopOpacity="1" />
          </radialGradient>
          <mask id="vein-mask"><rect width="1440" height="900" fill="url(#vein-fade)" /></mask>
        </defs>
        <g mask="url(#vein-mask)" fill="none" strokeLinecap="round">
          <g className="veins__glow" stroke="url(#vein-grad)" strokeWidth="6" filter="url(#vein-glow)">
            {TRUNKS.map((d, i) => <path key={i} d={d} />)}
          </g>
          <g className="veins__lines" stroke="url(#vein-grad)">
            {TRUNKS.map((d, i) => <path key={i} d={d} strokeWidth="1.6" />)}
            {BRANCHES.map((d, i) => <path key={i} d={d} strokeWidth=".9" opacity=".75" />)}
          </g>
          <g className="veins__nodes">
            {[[420, 650], [770, 565], [1100, 135], [815, 220], [310, 160], [1150, 640], [1170, 845], [380, 360], [565, 470], [1065, 325]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="2.6" />
            ))}
          </g>
        </g>
      </svg>
    </div>
  )
}
