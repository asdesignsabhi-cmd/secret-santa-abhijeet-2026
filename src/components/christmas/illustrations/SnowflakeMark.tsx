import { SNOWFLAKE_PATH } from './snowflakeGeometry'
import { svgA11yProps, useSvgIds } from './svgHelpers'

export interface SnowflakeMarkProps {
  /** Rendered width and height in CSS pixels. */
  size?: number
  /** Stroke width in viewBox units (the viewBox is 100 units wide). */
  strokeWidth?: number
  className?: string
  title?: string
}

export function SnowflakeMark({ size = 24, strokeWidth = 3, className, title }: SnowflakeMarkProps) {
  const ids = useSvgIds('sfm')
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-50 -50 100 100"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...svgA11yProps(title, ids.id('title'))}
    >
      {title ? <title id={ids.id('title')}>{title}</title> : null}
      <path d={SNOWFLAKE_PATH} />
    </svg>
  )
}

export default SnowflakeMark
