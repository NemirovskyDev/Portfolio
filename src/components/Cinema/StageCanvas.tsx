import { lazy, Suspense, useMemo, type ReactNode } from 'react'
import type { Progress } from '../../lib/progress'
import { hasWebGL } from '../../lib/hasWebGL'
import { useDecorReady } from '../../lib/useIdle'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { CanvasBoundary } from '../CanvasBoundary'
import './StageCanvas.css'

// three.js lives in its own chunk, fetched only when the stage actually renders the scene
const ShelfScene = lazy(() => import('../../scenes/ShelfScene'))

type Props = { covers: string[]; backdrops: string[]; progress: Progress; fallback: ReactNode; paused?: boolean }

/** Decorative 3D shelf. Any reason it cannot run (no WebGL, reduced motion, no covers, scene error) shows `fallback`. */
export function StageCanvas({ covers, backdrops, progress, fallback, paused = false }: Props) {
  const reduce = useReducedMotion()
  const supported = useMemo(() => !reduce && covers.length > 0 && hasWebGL(), [reduce, covers.length])
  // the scene waits for the first screen to finish loading, and on a phone for the first touch or scroll (see
  // useDecorReady); the flat covers stand in until then
  const idle = useDecorReady()

  if (!supported) return <>{fallback}</>
  return (
    <div className="stage-canvas" aria-hidden="true">
      <CanvasBoundary fallback={fallback}>
        {idle ? (
          <Suspense fallback={fallback}>
            <ShelfScene covers={covers} backdrops={backdrops} progress={progress} paused={paused} />
          </Suspense>
        ) : (
          fallback
        )}
      </CanvasBoundary>
    </div>
  )
}
