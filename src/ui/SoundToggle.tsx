import { useEffect, useState } from 'react'
import { audio } from '../lib/audio'

/** Activa el sonido ambiente procedural (apagado por defecto). */
export function SoundToggle() {
  const [on, setOn] = useState(audio.enabled)
  useEffect(() => audio.onChange(setOn), [])
  return (
    <button
      type="button"
      onClick={() => audio.toggle()}
      aria-pressed={on}
      className="sound-toggle chapter flex items-center gap-3 text-xs uppercase tracking-[0.18em]"
    >
      <span className={`sound-bars ${on ? 'is-on' : ''}`} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      Sonido
    </button>
  )
}
