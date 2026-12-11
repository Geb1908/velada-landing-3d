import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { env } from '../lib/env'
import { labelsReady } from '../models/labels'

/** En modo keyframe marca window.__veladaReady cuando todo cargó y rindieron varios frames. */
export function KeyframeReady() {
  const frames = useRef(0)
  useFrame(() => {
    if (!env.keyframe || window.__veladaReady) return
    if (!labelsReady()) return
    if (++frames.current > 45) window.__veladaReady = true
  })
  return null
}
