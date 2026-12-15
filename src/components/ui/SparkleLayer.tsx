import { motion } from 'framer-motion'
import { useSparkles } from '../../lib/sparkles'

/** Renders the golden star bursts triggered by important interactions. */
export function SparkleLayer() {
  const sparkles = useSparkles()
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {sparkles.map((sparkle) => (
        <motion.svg
          key={sparkle.id}
          viewBox="-10 -10 20 20"
          width={sparkle.size}
          height={sparkle.size}
          className="absolute drop-shadow-[0_0_6px_rgba(240,217,168,0.9)]"
          style={{ left: sparkle.x - sparkle.size / 2, top: sparkle.y - sparkle.size / 2 }}
          initial={{ x: 0, y: 0, scale: 0.2, opacity: 0, rotate: 0 }}
          animate={{
            x: Math.cos(sparkle.angle) * sparkle.distance,
            y: Math.sin(sparkle.angle) * sparkle.distance + 18,
            scale: [0.2, 1, 0.6],
            opacity: [0, 1, 0],
            rotate: sparkle.spin,
          }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: sparkle.delay }}
        >
          <path d="M0 -10 Q1.2 -1.2 10 0 Q1.2 1.2 0 10 Q-1.2 1.2 -10 0 Q-1.2 -1.2 0 -10Z" fill="#F3DDAA" />
        </motion.svg>
      ))}
    </div>
  )
}
