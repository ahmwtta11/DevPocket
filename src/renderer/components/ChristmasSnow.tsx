import { useEffect, useRef } from 'react'
import { useChristmas } from '@/stores/christmas'

interface Flake {
  x: number
  y: number
  r: number
  speed: number
  drift: number
  opacity: number
}

export function ChristmasSnow() {
  const enabled = useChristmas((s) => s.enabled)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!enabled) return undefined
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let width = window.innerWidth
    let height = window.innerHeight
    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.scale(dpr, dpr)

    const flakeCount = Math.min(120, Math.floor((width * height) / 12000))
    const flakes: Flake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.5,
      speed: 0.5 + Math.random() * 1.5,
      drift: -0.5 + Math.random() * 1,
      opacity: 0.3 + Math.random() * 0.6
    }))

    let raf = 0
    const tick = () => {
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        f.y += f.speed
        f.x += f.drift
        if (f.y > height) {
          f.y = -5
          f.x = Math.random() * width
        }
        if (f.x > width) f.x = 0
        if (f.x < 0) f.x = width
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${f.opacity})`
        ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const onResize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  )
}