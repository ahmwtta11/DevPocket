import { useEffect, useRef } from 'react'
import { useChristmas } from '@/stores/christmas'

interface Flake {
  x: number
  y: number
  r: number
  speed: number
  drift: number
  sway: number
  phase: number
  opacity: number
  layer: number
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
    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const count = Math.min(220, Math.floor((width * height) / 6000))
    const flakes: Flake[] = Array.from({ length: count }, () => {
      const layer = Math.random() < 0.33 ? 0 : Math.random() < 0.66 ? 1 : 2
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: layer === 0 ? 0.8 + Math.random() * 1.2 : layer === 1 ? 1.6 + Math.random() * 1.8 : 2.6 + Math.random() * 2.4,
        speed: layer === 0 ? 0.3 + Math.random() * 0.6 : layer === 1 ? 0.7 + Math.random() * 1.0 : 1.1 + Math.random() * 1.6,
        drift: -0.4 + Math.random() * 0.8,
        sway: 0.4 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        opacity: layer === 0 ? 0.25 + Math.random() * 0.35 : layer === 1 ? 0.45 + Math.random() * 0.35 : 0.6 + Math.random() * 0.35,
        layer
      }
    })

    const wind = 0.15
    let raf = 0
    let t = 0
    const tick = () => {
      t += 0.016
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        f.phase += 0.01
        f.y += f.speed
        f.x += f.drift + Math.sin(f.phase) * f.sway * 0.15 + wind
        if (f.y > height + 10) {
          f.y = -10
          f.x = Math.random() * width
        }
        if (f.x > width + 10) f.x = -10
        if (f.x < -10) f.x = width + 10

        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        // soft glow for foreground flakes
        if (f.layer === 2) {
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 3)
          g.addColorStop(0, `rgba(255,255,255,${f.opacity})`)
          g.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.fillStyle = g
          ctx.arc(f.x, f.y, f.r * 3, 0, Math.PI * 2)
          ctx.fill()
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        }
        ctx.fillStyle = `rgba(255,255,255,${f.opacity})`
        ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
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