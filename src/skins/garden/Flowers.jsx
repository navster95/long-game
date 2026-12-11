// Hand-drawn botanical specimens. Each lives in a 120x240 box: ground at y=230, heads near y=80.
// Classes (pa/pb/lf/ln/gd) are painted in garden.css so both colour modes can differ.
export const pe = (l, w) => `M0 0C${w} ${-l * 0.3} ${w * 0.85} ${-l * 0.9} 0 ${-l}C${-w * 0.85} ${-l * 0.9} ${-w} ${-l * 0.3} 0 0Z`
export const pr = (l, w) => `M0 0C${w * 1.3} ${-l * 0.15} ${w * 1.15} ${-l * 0.98} 0 ${-l * 0.98}C${-w * 1.15} ${-l * 0.98} ${-w * 1.3} ${-l * 0.15} 0 0Z`
export function Ring({ n, l, w, off = 0, r = 0, k = 'pa', round }) {
  const d = (round ? pr : pe)(l, w)
  return Array.from({ length: n }, (_, i) => <path key={i} className={k} d={d} transform={`rotate(${off + (i * 360) / n}) translate(0 ${-r})`} />)
}
const Leaf = ({ x, y, a, l = 36, w = 11 }) => <path className="lf" d={pe(l, w)} transform={`translate(${x} ${y}) rotate(${a})`} />
const Dots = ({ n, r, size = 1.6 }) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n; return <circle key={i} className="gd" cx={Math.sin(a) * r} cy={-Math.cos(a) * r} r={size} /> })

// Head positions (stem tip) and stem shapes.
export const HEADS = [[92, 84], [60, 88], [60, 84], [60, 84], [60, 86], [60, 114], [60, 88], [60, 74]]
const stemD = (i) => {
  const [hx, hy] = HEADS[i]
  if (i === 0) return 'M60 230C60 170 58 118 66 88C74 62 92 64 92 84'
  if (i === 6) return 'M60 230C56 170 40 134 50 106C54 96 58 94 60 88'
  return `M60 230C60 190 ${hx} ${hy + 70} ${hx} ${hy}`
}

const HEAD = [
  // 0 Snowdrop: three drooping petals
  () => (<><path className="pa" d={pe(38, 10)} transform="rotate(156)" /><path className="pa" d={pe(38, 10)} transform="rotate(204)" /><path className="pb" d={pe(26, 9)} transform="rotate(180)" /><ellipse className="lf" cx="0" cy="-3" rx="5" ry="4" /><path className="ln" d="M-3 22q3 5 6 0" /></>),
  // 1 Sweet pea: ruffled standard over two wings
  () => (<><path className="pa" d={pr(36, 17)} transform="rotate(-50)" /><path className="pa" d={pr(36, 17)} transform="rotate(50)" /><path className="pb" d="M0 0C-32 -2 -44 -36 -22 -54C-12 -62 -5 -52 0 -56C5 -52 12 -62 22 -54C44 -36 32 -2 0 0Z" /><path className="ln" d="M0 -4C-6 -20 -10 -34 -14 -48M0 -4V-50M0 -4C6 -20 10 -34 14 -48" /><path className="pa" d="M0 8C-9 2 -10 -9 0 -15C10 -9 9 2 0 8Z" /></>),
  // 2 Ranunculus: tight layered rosette
  () => (<><Ring n={9} l={36} w={17} round /><Ring n={8} l={29} w={15} off={20} k="pb" round /><Ring n={7} l={22} w={12} off={8} round /><Ring n={6} l={14} w={9} off={30} k="pb" round /><circle className="lf" r="4" /><Dots n={6} r={7} size={1.2} /></>),
  // 3 Peony: ruffled, generous
  () => (<><Ring n={7} l={48} w={25} round /><Ring n={7} l={40} w={23} off={26} k="pb" round /><Ring n={6} l={31} w={19} off={12} round /><Ring n={6} l={22} w={15} off={40} k="pb" round /><circle className="gd" r="4" /><Dots n={14} r={10} size={1.3} /></>),
  // 4 Garden rose: spiral heart inside outer petals
  () => (<><Ring n={5} l={40} w={24} round /><Ring n={5} l={31} w={20} off={36} k="pb" round /><Ring n={4} l={22} w={15} off={10} round /><path className="ln" d="M0 -2C7 -2 9 5 3 9C-5 13 -15 6 -12 -5C-10 -17 6 -21 16 -12C26 -1 20 19 0 23" /><path className="ln" d="M-4 -6C-1 -9 4 -8 5 -4" /></>),
  // 5 Magnolia: upright cup of tepals
  () => (<><path className="pb" d={pe(60, 17)} transform="rotate(-36)" /><path className="pb" d={pe(60, 17)} transform="rotate(36)" /><path className="pa" d={pe(64, 19)} transform="rotate(-15)" /><path className="pa" d={pe(64, 19)} transform="rotate(15)" /><path className="pa" d={pe(56, 20)} /><path className="ln" d="M0 -6V-44" /><Dots n={5} r={5} size={1.4} /></>),
  // 6 Orchid: moth orchid with lip and two buds on the spray
  () => (<><path className="pa" d={pe(36, 14)} /><path className="pb" d={pr(42, 25)} transform="rotate(-74)" /><path className="pb" d={pr(42, 25)} transform="rotate(74)" /><path className="pa" d={pe(32, 11)} transform="rotate(-148)" /><path className="pa" d={pe(32, 11)} transform="rotate(148)" /><path className="pa" d="M0 4C-9 -2 -7 -14 0 -16C7 -14 9 -2 0 4Z" /><circle className="gd" cy="-6" r="2.2" /><path className="pa" d={pr(14, 6)} transform="translate(-16 40) rotate(-40)" /><path className="pa" d={pr(10, 5)} transform="translate(-26 66) rotate(-34)" /></>),
  // 7 Heirloom: a small bouquet of three blooms with ferns and sparkle
  () => (
    <>
      <path className="lf" d={pe(52, 8)} transform="translate(60 100) rotate(-70)" /><path className="lf" d={pe(52, 8)} transform="translate(60 100) rotate(70)" />
      <g transform="translate(-34 24)"><Ring n={7} l={26} w={14} round /><Ring n={6} l={17} w={11} off={20} k="pb" round /><circle className="gd" r="3" /></g>
      <g transform="translate(34 18)"><Ring n={12} l={24} w={6} /><Ring n={8} l={14} w={5} off={15} k="pb" /><circle className="gd" r="4" /></g>
      <g><Ring n={7} l={38} w={20} round /><Ring n={6} l={29} w={18} off={20} k="pb" round /><Ring n={5} l={19} w={13} off={8} round /><circle className="gd" r="3.500" /></g>
      <path className="gd" d="M-50 -20l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM50 -34l1.500 4.500 4.500 1.500-4.500 1.500-1.500 4.500-1.500-4.500-4.500-1.500 4.500-1.500z" />
    </>
  ),
]
const LEAVES = [
  () => (<><Leaf x={60} y={230} a={-16} l={70} w={7} /><Leaf x={60} y={230} a={14} l={60} w={7} /></>),
  () => (<><Leaf x={60} y={196} a={-52} l={34} w={10} /><Leaf x={60} y={170} a={54} l={30} w={9} /><path className="ln" d="M60 150C80 142 90 122 80 112C74 108 68 116 75 119" /></>),
  () => (<><Leaf x={60} y={206} a={-58} l={34} w={12} /><Leaf x={60} y={182} a={56} l={30} w={11} /></>),
  () => (<><Leaf x={60} y={210} a={-60} l={40} w={13} /><Leaf x={60} y={178} a={58} l={36} w={12} /></>),
  () => (<><Leaf x={60} y={206} a={-56} l={34} w={11} /><Leaf x={60} y={176} a={54} l={32} w={10} /></>),
  () => (<><Leaf x={60} y={214} a={-64} l={50} w={18} /><Leaf x={60} y={186} a={62} l={46} w={16} /></>),
  () => (<><Leaf x={60} y={230} a={-72} l={52} w={17} /><Leaf x={60} y={230} a={48} l={46} w={16} /></>),
  () => (<><Leaf x={60} y={214} a={-62} l={42} w={9} /><Leaf x={60} y={190} a={60} l={40} w={9} /></>),
]

export function Specimen({ i, stage }) {
  const [hx, hy] = HEADS[i]
  const Head = HEAD[i], Leaves = LEAVES[i]
  if (stage === 'seed') return (<g><path className="soil" d="M30 232C44 220 76 220 90 232Z" /><ellipse className="gd" cx="52" cy="226" rx="2.600" ry="1.800" /><ellipse className="gd" cx="63" cy="223.500" rx="2.600" ry="1.800" /><ellipse className="gd" cx="73" cy="227" rx="2.600" ry="1.800" /></g>)
  if (stage === 'sprout') return (<g><path className="soil" d="M34 232C46 222 74 222 86 232Z" /><path className="ln stem" d="M60 228C60 214 60 202 60 192" /><Leaf x={60} y={194} a={-44} l={20} w={7} /><Leaf x={60} y={194} a={44} l={20} w={7} /></g>)
  const up = <><path className="soil" d="M30 232C44 222 76 222 90 232Z" /><path className="ln stem" d={stemD(i)} /><Leaves /></>
  if (stage === 'bud') {
    const flip = i === 0
    return (<g>{up}<g transform={`translate(${hx} ${hy}) ${flip ? 'rotate(180)' : ''}`}><path className="pa" d={pr(i === 5 ? 44 : 30, i === 5 ? 15 : 12)} /><path className="lf" d={pe(i === 5 ? 24 : 16, 6)} transform="rotate(-22)" /><path className="lf" d={pe(i === 5 ? 24 : 16, 6)} transform="rotate(22)" /><path className="ln" d={`M0 -4V${i === 5 ? -34 : -22}`} /></g></g>)
  }
  return (<g>{up}<g transform={`translate(${hx} ${hy})`}><Head /></g></g>)
}
