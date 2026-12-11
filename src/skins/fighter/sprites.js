// Pixel art as ASCII. One letter = one pixel, "." = empty. Colors come from CSS classes (.s-k, .s-h, ...).
const mirror = (rows) => rows.map((r) => r + [...r].reverse().join(''))

// "YOU": a suited money brawler, loosened tie, briefcase gauntlet, mid-punch, facing right (18 wide).
export const HERO = [
  '....kkkkkkkk......',
  '...khhhhhhhhk.....',
  '..khhhhhhhhhhk....',
  '..khhhhhhhhhhhk...',
  '..ksssssssssk.....',
  '..kskkkkkkksk.....',
  '...ssssssssk......',
  '....kssssssk......',
  '..kkwwwcrcwwkk....',
  '.kwwwwwwcrwwkkkkkk',
  '.kwwwwwwwrwwkooook',
  '.kwwwwwwwrwwkoyyok',
  '.kwwwwwwwwwwkooook',
  '.ksswwwwwwwwkkkkkk',
  '..kkwwwwwwwwk.....',
  '...kppppppppk.....',
  '...kpppk.kpppk....',
  '..kpppk...kpppk...',
  '..kppk.....kppk...',
  '..kbbbk....kbbbbk.',
  '.kbbbbk....kbbbbbk',
  '.kkkkkk....kkkkkkk',
]

// "2041": a clock-titan with a gold-brick body (24 wide, built from mirrored halves).
export const BOSS = mirror([
  '.k..........',
  '.ky.........',
  '.kyk........',
  '.kyyk.....kk',
  '........kkkk',
  '......kkyyyy',
  '....kkyyyyyy',
  '..kkyyyyyyyy',
  '.kyyyccccccc',
  '.kyccccccccc',
  '.kyckkkkkccc',
  '.kycceeeekcc',
  '.kycceeeeccc',
  '.kycccceeccc',
  '.kyccccccckk',
  '.kyckkkkkkkk',
  '.kycckckckck',
  '.kyccckkkkkk',
  '..kyyyyyyyyy',
  '.kkkkkkkkkkk',
  'kkyyyk.kyyyy',
  'kyyyykkkyoyy',
  'kyoyykyyyyyo',
  'kyyyyyoyyyyy',
  'kkyyykyyyoyy',
  '.kkkkkyyyyyo',
  '....kkkkkkkk',
])

// 10x10 stage icons, one per milestone.
export const STAGE_ICONS = [
  // 10K lamp post
  ['....kkkk..', '...kyyyyk.', '...kyyyyk.', '....kyyk..', '.....kk...', '.....gk...', '.....gk...', '.....gk...', '....kggk..', '...kkkkkk.'],
  // 100K rooftops
  ['..........', '......kk..', '.kkkk.kuk.', '.kuuk.kuk.', '.kyuk.kuk.', '.kuuk.kyk.', '.kuyk.kuk.', '.kuuk.kuk.', '.kuuk.kuk.', 'kkkkkkkkkk'],
  // 250K harbor crane
  ['.kkkkkkkk.', '.krrrrrrk.', '.kk.kk..k.', '.k..kk..k.', '.k..kk..k.', '.k..kk.kyk', '.kkkkkk.kk', '.kuuuuuuuk', 'kuuuuuuuuk', 'kkkkkkkkkk'],
  // 500K volcano
  ['...r..r...', '..rorr.r..', '...kkkk...', '..koooogk.', '..kooook..', '.kkrokkk..', '.kgkrkgk..', '.kgggrggk.', 'kgggggggk.', 'kkkkkkkkkk'],
  // 1M dice
  ['..........', '.kkkkkkkk.', '.kcccccck.', '.kckcckck.', '.kcccccck.', '.kcckkcck.', '.kcccccck.', '.kckcckck.', '.kcccccck.', '.kkkkkkkk.'],
  // 2.5M satellite
  ['.......k..', '.kk...kuk.', '.kuk.kuk..', '.kuukuk...', '..kuukkkk.', '..kkuyyyk.', '...kyyyyk.', '..kuukkk..', '.kuuk.....', '.kkk......'],
  // 5M crystal
  ['....kk....', '...kcck...', '..kcuuck..', '.kcuuuuck.', 'kcuuuuuuck', 'kcuuuuuuck', '.kcuuuuck.', '..kcuuck..', '...kcck...', '....kk....'],
  // 10M clock
  ['..kkkkkk..', '.kyyyyyyk.', 'kycccckccyk', 'kyccccckcyk', 'kycckkkkcyk', 'kyccccccyk.', '.kyyyyyyk.', '..kkkkkk..', '..kk..kk..', '.kkk..kkk.'].map((r) => r.slice(0, 10).padEnd(10, '.')),
]
