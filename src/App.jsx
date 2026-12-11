import { useState } from 'react'
import { useMission } from './data.js'
import Voyage from './skins/voyage/Voyage.jsx'
import Quest from './skins/quest/Quest.jsx'
import Heist from './skins/heist/Heist.jsx'
import Shonen from './skins/shonen/Shonen.jsx'
import Mecha from './skins/mecha/Mecha.jsx'
import Fighter from './skins/fighter/Fighter.jsx'
import Norse from './skins/norse/Norse.jsx'
import Olympus from './skins/olympus/Olympus.jsx'
import Seafarer from './skins/seafarer/Seafarer.jsx'
import Blade from './skins/blade/Blade.jsx'
import Shinobi from './skins/shinobi/Shinobi.jsx'
import Storm from './skins/storm/Storm.jsx'
import Garden from './skins/garden/Garden.jsx'

// A skin is a component that takes the whole useMission() result as `m` and renders a complete app.
// SKINS and GROUPS are the only registration: skin builders must not edit this file.
const SKINS = {
  voyage: { label: 'Voyage', Skin: Voyage },
  quest: { label: 'Quests', Skin: Quest },
  heist: { label: 'Heist', Skin: Heist },
  shonen: { label: 'Training Arc', Skin: Shonen },
  mecha: { label: 'Mecha Launch', Skin: Mecha },
  fighter: { label: 'Arcade Fighter', Skin: Fighter },
  norse: { label: 'Yggdrasil', Skin: Norse },
  olympus: { label: 'Olympus', Skin: Olympus },
  seafarer: { label: 'Grand Voyage', Skin: Seafarer },
  blade: { label: 'Way of the Blade', Skin: Blade },
  shinobi: { label: 'Hidden Village', Skin: Shinobi },
  storm: { label: 'Storm Avenger', Skin: Storm },
  garden: { label: 'Botanical Garden', Skin: Garden },
}
const GROUPS = [['Originals', ['voyage', 'quest', 'heist']], ['Anime', ['shonen', 'mecha', 'seafarer', 'blade', 'shinobi', 'storm']], ['Games', ['fighter']], ['Mythology', ['norse', 'olympus']], ['Lifestyle', ['garden']]]
const KEY = 'mission-skin'

export default function App() {
  const m = useMission()
  const [skin, setSkin] = useState(() => {
    try { const v = localStorage.getItem(KEY); return v in SKINS ? v : 'voyage' } catch { return 'voyage' }
  })
  const choose = (k) => { setSkin(k); try { localStorage.setItem(KEY, k) } catch { /* private mode: just don't persist */ } }
  const { Skin } = SKINS[skin]
  return (
    <>
      <Skin m={m} />
      <div className="skin-switch">
        <select aria-label="Theme" value={skin} onChange={(e) => choose(e.target.value)}>
          {GROUPS.map(([g, keys]) => (
            <optgroup key={g} label={g}>{keys.map((k) => <option key={k} value={k}>{SKINS[k].label}</option>)}</optgroup>
          ))}
        </select>
      </div>
    </>
  )
}
