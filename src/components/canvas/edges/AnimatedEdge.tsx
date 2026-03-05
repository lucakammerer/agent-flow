import { memo } from 'react'
import { BaseEdge, getSmoothStepPath } from '@xyflow/react'
import type { EdgeProps } from '@xyflow/react'
import { useAgentStore } from '@/lib/store/agent-store'
import { status, brand, border } from '@/lib/theme'

function AnimatedEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  target,
}: EdgeProps) {
  const [edgePath] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 16,
  })

  const targetNode = useAgentStore((s) => s.nodes.find((n) => n.id === target))
  const nodeStatus = targetNode?.data?.status || 'idle'

  const isActive = nodeStatus === 'planning' || nodeStatus === 'executing' || nodeStatus === 'reviewing'
  const isError = nodeStatus === 'error'
  const isComplete = nodeStatus === 'complete'

  const strokeColor = isError
    ? status.error.dot
    : isComplete
    ? status.complete.dot
    : isActive
    ? brand.primary
    : border.secondary

  return (
    <>
      {isActive && (
        <BaseEdge
          id={`${id}-glow`}
          path={edgePath}
          style={{
            stroke: strokeColor,
            strokeWidth: 6,
            strokeOpacity: 0.15,
            fill: 'none',
          }}
        />
      )}
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth: isActive ? 2 : 1.5,
          strokeDasharray: isActive ? '6 4' : undefined,
          strokeLinecap: 'round',
          fill: 'none',
        }}
        className={isActive ? 'animated-edge' : ''}
      />
    </>
  )
}

export const AnimatedEdge = memo(AnimatedEdgeComponent)
