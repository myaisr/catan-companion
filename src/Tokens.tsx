import { colors, goods, type Color, type Good } from './game'

export function House({ color }: { color: Color }) {
  return (
    <svg
      className="house"
      viewBox="0 0 32 32"
      role="img"
      aria-label={colors[color][0]}
      fill={colors[color][1]}
      strokeLinejoin="round"
    >
      <path
        d="M2 14 11 4l10-2 9 10v14l-11 4L2 26Z"
        stroke={color === 'white' ? '#727c77' : '#0003'}
        strokeWidth={color === 'white' ? 1.6 : 1}
      />
      <path d="M11 4 21 2l9 10-11 3Z" fill="#fff" opacity=".19" />
      <path d="M19 15 30 12v14l-11 4Z" fill="#301009" opacity=".24" />
      <path d="m2 14 9-10 8 11" stroke="#fff" opacity=".44" strokeWidth="1.2" fill="none" />
      <path d="M2 24l17 4 11-4v2l-11 4-17-4Z" fill="#220902" opacity=".12" />
    </svg>
  )
}

function Log({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`} stroke="#683518" strokeWidth="1.4">
      <path fill="#8a491f" d="M-3-6 12-12C19-15 26-4 20 0L3 7Z" />
      <path fill="#bb7432" stroke="none" d="M-2-5 13-11Q17-12 19-8L3-2Z" />
      <path d="m5 1 12-5M11-7l5-2" fill="none" strokeLinecap="round" />
      <ellipse rx="6.2" ry="7.3" transform="rotate(-28)" fill="#ffc377" />
      <ellipse rx="2.8" ry="3.8" transform="rotate(-30)" fill="#eda354" stroke="#a65d26" />
    </g>
  )
}
function Brick({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <path d="m0 0 16-6 9 4v8L9 13l-9-5Z" fill="#cf5229" stroke="#913419" strokeWidth="1.2" />
      <path d="M0 0 16-6 25-2 9 5Z" fill="#ff9760" />
      <path d="M9 5 25-2v8L9 13Z" fill="#ad3b23" />
      <path d="m1 1 8 4 15-7" fill="none" stroke="#ffc092" />
    </g>
  )
}
function Ear({ angle }: { angle: number }) {
  return (
    <g transform={`rotate(${angle} 19 30)`} stroke="#bc7311" strokeWidth="1.1">
      <path d="M19 39V9" strokeWidth="2.4" />
      <path d="M19 12Q14 9 19 1Q24 9 19 12Z" fill="#ffd447" />
      {[9, 15, 21].map((y) => (
        <g key={y} transform={`translate(19 ${y})`}>
          <path d="M0 8Q-6 8-5-1Q0 1 0 8Z" fill="#ffdc56" />
          <path d="M0 8Q6 8 5-1Q0 1 0 8Z" fill="#ffbc22" />
        </g>
      ))}
    </g>
  )
}
const art = {
  gold: (
    <g stroke="#ac670e" strokeWidth="1.6">
      <path d="M3 18a17 16 0 0 0 34 0v4a17 16 0 0 1-34 0Z" fill="#c5831b" />
      <circle cx="20" cy="18" r="16" fill="#ffce47" />
      <circle cx="20" cy="18" r="12.5" fill="#f3ac22" />
      <path
        d="m20 8 3.6 6.3 6.6 1.2-4.9 5 1 7-6.3-3-6.3 3 1-7-4.9-5 6.6-1.2Z"
        fill="#ffec90"
        stroke="#ca830b"
      />
    </g>
  ),
  wood: (
    <>
      <Log x={8} y={24} />
      <Log x={16} y={31} />
      <Log x={11} y={16} />
    </>
  ),
  brick: (
    <>
      <Brick x={2} y={17} />
      <Brick x={13} y={23} />
      <Brick x={7} y={10} />
    </>
  ),
  wool: (
    <>
      <path d="M8 24v10h4l2-10m9 0 1 10h4l1-12" stroke="#302a25" strokeWidth="1.8" fill="#534239" />
      <path
        d="M6 15C3 7 12 4 15 7 18 1 26 4 27 7 35 5 37 13 33 16 38 20 34 27 30 26 29 32 22 32 20 29 17 33 10 31 10 27 1 30-2 19 6 15Z"
        stroke="#8a806f"
        strokeWidth="1.7"
        fill="#fffdf1"
      />
      <path
        d="M4 24Q8 26 11 22 14 29 20 25 25 28 28 21L31 24Q28 26 28 25 26 32 20 28 13 32 11 26 6 28 4 24"
        fill="#e1d9c8"
      />
      <path d="M25 16C16 10 14 18 23 20 25 32 36 30 36 18 42 14 37 11 34 14Z" fill="#4a4037" />
      <circle cx="29" cy="20" r="1.2" fill="white" />
      <circle cx="34.3" cy="19" r="1.1" fill="white" />
      <path
        d="M24 14Q21 10 26 9 29 5 32 9 38 10 35 14L30 15Z"
        stroke="#988676"
        strokeWidth="1.2"
        fill="#fffef5"
      />
    </>
  ),
  grain: (
    <>
      <Ear angle={-30} />
      <Ear angle={30} />
      <Ear angle={0} />
      <path d="m13 29 12 2m-11 2 10-4" stroke="#92531c" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  ore: (
    <>
      <path
        d="M2 26 9 10 21 5 29 9l2 8 6 4 2 10-12 5-10-3-10 1Z"
        stroke="#444b57"
        strokeWidth="1.6"
        fill="#697383"
      />
      <path d="m9 10 12-5 8 4-10 7Z" fill="#c5ced5" />
      <path d="m9 10 10 6-6 12L2 26Z" fill="#929fab" />
      <path d="m19 16 10-7 2 10-10 8-8 1Z" fill="#525d70" />
      <path d="m13 30 8-10 10-3 6 4-10 5Z" fill="#b0bac4" />
      <path d="m27 26 10-5 2 10-12 5Z" fill="#455161" />
    </>
  ),
}

export function ResourceIcon({ item }: { item: Good }) {
  return (
    <svg
      className="resource"
      viewBox="0 0 40 40"
      role="img"
      aria-label={goods[item]}
      strokeLinejoin="round"
    >
      <title>{goods[item]}</title>
      {art[item]}
    </svg>
  )
}
