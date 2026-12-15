"use client"

import { useEffect, useRef } from "react"

const COLOURS = [
  "#c0392b",
  "#2d7a2d",
  "#1a1a1a",
  "#e8e8e8",
  "#f39c12",
  "#2980b9",
]

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  colour: string
  alpha: number
}

export function Confetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const canvas = canvasRef.current
    if (!canvas) return
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")!
    const count = 80 + Math.floor(Math.random() * 40)
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.3 - h * 0.1,
      vx: (Math.random() - 0.5) * 4,
      vy: 1 + Math.random() * 3,
      w: 6 + Math.random() * 8,
      h: 4 + Math.random() * 4,
      colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
      alpha: 1,
    }))
    const start = performance.now()
    const duration = 2500
    let raf: number
    function draw(now: number) {
      const elapsed = now - start
      ctx.clearRect(0, 0, w, h)
      const fade = Math.max(0, 1 - elapsed / duration)
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.07
        p.alpha = fade
        ctx.globalAlpha = p.alpha
        ctx.fillStyle = p.colour
        ctx.fillRect(p.x, p.y, p.w, p.h)
      }
      ctx.globalAlpha = 1
      if (elapsed < duration) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 9999,
      }}
    />
  )
}
