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
  rot: number
  rotSpeed: number
  sparkle: number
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

    const count = Math.min(320, Math.floor((width * height) / 4500))
    const flakes: Flake[] = Array.from({ length: count }, () => {
      const layer = Math.random() < 0.4 ? 0 : Math.random() < 0.75 ? 1 : 2
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: layer === 0 ? 0.6 + Math.random() * 1.1 : layer === 1 ? 1.4 + Math.random() * 1.6 : 2.4 + Math.random() * 2.2,
        speed: layer === 0 ? 0.25 + Math.random() * 0.5 : layer === 1 ? 0.6 + Math.random() * 0.9 : 1.0 + Math.random() * 1.4,
        drift: -0.3 + Math.random() * 0.6,
        sway: 0.3 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        opacity: layer === 0 ? 0.2 + Math.random() * 0.3 : layer === 1 ? 0.4 + Math.random() * 0.35 : 0.55 + Math.random() * 0.4,
        layer,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.02,
        sparkle: Math.random()
      }
    })

    let raf = 0
    let last = performance.now()
    let wind = 0.12
    let windTarget = 0.12
    let windTimer = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      windTimer -= dt
      if (windTimer <= 0) {
        windTarget = -0.3 + Math.random() * 0.6
        windTimer = 2 + Math.random() * 4
      }
      wind += (windTarget - wind) * dt * 0.6

      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        f.phase += dt * (0.6 + f.layer * 0.2)
        f.rot += f.rotSpeed
        f.y += f.speed * (0.9 + 0.2 * Math.sin(f.phase * 0.5))
        f.x += (f.drift + Math.sin(f.phase) * f.sway * 0.12 + wind) * (1 - f.layer * 0.15)
        f.sparkle = (f.sparkle + dt * 0.4) % 1

        if (f.y > height + 12) {
          f.y = -12
          f.x = Math.random() * width
        }
        if (f.x > width + 12) f.x = -12
        if (f.x < -12) f.x = width + 12

        const sparkleBoost = f.sparkle > 0.92 ? 1.6 : 1
        const alpha = Math.min(1, f.opacity * sparkleBoost)

        if (f.layer === 2) {
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 4)
          g.addColorStop(0, `rgba(255,255,255,${alpha})`)
          g.addColorStop(0.4, `rgba(255,255,255,${alpha * 0.35})`)
          g.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r * 4, 0, Math.PI * 2)
          ctx.fill()
        }

        // crystalline flake
        ctx.save()
        ctx.translate(f.x, f.y)
        ctx.rotate(f.rot)
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`
        ctx.lineWidth = f.layer === 0 ? 0.6 : 1
        ctx.beginPath()
        const arms = 6
        for (let i = 0; i < arms; i++) {
          const a = (i / arms) * Math.PI * 2
          ctx.moveTo(0, 0)
          ctx.lineTo(Math.cos(a) * f.r * 2, Math.sin(a) * f.r * 2)
          // small branches
          const bx = Math.cos(a) * f.r * 1.2
          const by = Math.sin(a) * f.r * 1.2
          const pa = a + Math.PI / 6
          const ma = a - Math.PI / 6
          ctx.moveTo(bx, by)
          ctx.lineTo(bx + Math.cos(pa) * f.r * 0.6, by + Math.sin(pa) * f.r * 0.6)
          ctx.moveTo(bx, by)
          ctx.lineTo(bx + Math.cos(ma) * f.r * 0.6, by + Math.sin(ma) * f.r * 0.6)
        }
        ctx.stroke()
        ctx.restore()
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