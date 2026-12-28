import { useEffect, useRef } from 'react'
import {
  PORTRAIT_EYE_MASK_URL,
  PORTRAIT_EYE_PLATE_URL,
  PORTRAIT_FALLBACK_URL,
  PORTRAIT_IMAGES,
} from '../data/portrait'

type ActCall = (now: number) => void
type ActExtra = {
  jolt?: [number, number, number, number, number]
  lean?: [number, number]
  wake?: number
  call?: ActCall
}
type ActStep = [string, number, number, ActExtra?]

const GAZE_RING = [
  'e', 'ene', 'ne', 'nne', 'n', 'nnw', 'nw', 'wnw',
  'w', 'wsw', 'sw', 'ssw', 's', 'sse', 'se', 'ese',
] as const

const GAZE_INDEX: Record<string, number> = Object.fromEntries(
  GAZE_RING.map((direction, index) => [direction, index]),
)

// Maximum iris travel inside the 1024px texture (in UV units).
const GAZE_X = 13 / 1024
const GAZE_Y = 6 / 1024

const HAIRS = ['pink', 'blue', 'blonde'] as const
const SPOT = {
  nose: [0.5, 0.54] as const,
  brow: [0.5, 0.34] as const,
  cheekR: [0.66, 0.57] as const,
  cheekL: [0.34, 0.57] as const,
  mouth: [0.505, 0.645] as const,
}

const STATIC_ACTS: Record<string, ActStep[]> = {
  yawn: [
    ['yawn1', 140, 240], ['yawn2', 140, 200], ['yawn', 170, 900],
    ['yawn2', 150, 130], ['yawn4', 180, 700],
  ],
  whistle: [
    ['whistle1', 150, 700], ['whistle2', 100, 700],
    ['whistle1', 100, 620], ['whistle2', 100, 620],
  ],
  shifty: [
    ['eye:w', 60, 520], ['eye:e', 60, 600],
    ['eye:w', 60, 400], ['eye:rest', 60, 260],
  ],
  roll: [
    ['eye:w', 70, 200], ['eye:wnw', 50, 55], ['eye:nw', 50, 55], ['eye:nnw', 50, 60],
    ['eye:n', 50, 140], ['eye:nne', 50, 60], ['eye:ne', 50, 55], ['eye:ene', 50, 55],
    ['eye:e', 50, 240], ['eye:rest', 90, 200], ['deadpan', 120, 700],
  ],
  sneeze: [
    ['sneeze1', 130, 380], ['half', 90, 120], ['sneeze1', 90, 560],
    ['sneeze2', 50, 300, { jolt: [0.5, 0.6, 0, 1.5, 0.34], lean: [0, 0.03] }],
    ['dizzy', 110, 620], ['shy', 140, 650],
  ],
  gum: [
    ['gum1', 130, 800], ['gum2', 180, 460], ['gum3', 200, 760],
    ['gumpop', 40, 1300, { jolt: [0.5, 0.63, 0, -1.1, 0.3] }],
    ['deadpan', 200, 700], ['laugh', 130, 700],
  ],
  doze: [
    ['half', 450, 700, { lean: [0.006, 0.006] }],
    ['closed', 320, 500, { lean: [0.012, 0.012] }],
    ['half', 200, 340],
    ['closed', 400, 1100, { lean: [0.02, 0.02] }],
    ['snore', 260, 3400, { lean: [0.03, 0.03], wake: 1 }],
    ['shock', 50, 650, { jolt: [0.5, 0.5, 0, -0.9, 0.3] }],
  ],
  flirt: [
    ['smug', 130, 520], ['winkr', 80, 420], ['kiss', 120, 560],
    ['hearts', 120, 900], ['shy', 160, 620],
  ],
  cheeky: [['winkl', 90, 340], ['tongue', 110, 900], ['grin', 120, 620]],
  cross: [
    ['cross', 140, 800], ['fish', 130, 800],
    ['puff', 120, 700, { jolt: [0.5, 0.6, 0, -0.25, 0.3] }], ['laugh', 90, 800],
  ],
  sad: [['raised', 140, 500], ['cry', 240, 1500], ['shy', 200, 520]],
  wow: [['stars', 130, 1000], ['grin', 140, 640]],
}

const ROTATION = [
  'yawn', 'shifty', 'gum', 'fly', 'flirt', 'roll', 'sneeze', 'hair',
  'tug', 'cross', 'whistle', 'doze', 'cheeky', 'wow', 'sad',
]

const ZONES: { hover: Record<string, string>; tap: Record<string, string> } = {
  hover: { eyeL: 'winkl', eyeR: 'winkr', nose: 'cross', mouth: 'kiss' },
  tap: {
    brow: 'angry', eyeL: 'ouch', eyeR: 'ouch', nose: 'act:sneeze',
    mouth: 'tongue', cheek: 'puff', chin: 'laugh',
  },
}

function zoneAt(u: number, v: number): string {
  const a = (u - 0.505) / 0.225
  const b = (v - 0.485) / 0.33
  if (a * a + b * b > 1 || v < 0.23) return 'hair'
  if (v < 0.385) return 'brow'
  if (Math.abs(v - 0.48) < 0.065 && u > 0.32 && u < 0.46) return 'eyeL'
  if (Math.abs(v - 0.48) < 0.065 && u > 0.54 && u < 0.68) return 'eyeR'
  if (Math.abs(u - 0.5) < 0.055 && v < 0.6) return 'nose'
  if (v > 0.6 && v < 0.71 && Math.abs(u - 0.5) < 0.1) return 'mouth'
  return v > 0.71 ? 'chin' : 'cheek'
}

export default function LivingPortrait() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const fallbackRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const flyRef = useRef<SVGSVGElement>(null)
  const handRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const fallback = fallbackRef.current
    const canvas = canvasRef.current
    const fly = flyRef.current
    const hand = handRef.current
    if (!wrap || !fallback || !canvas || !fly || !hand) return

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
    })
    if (!gl) return

    let disposed = false
    let rafId = 0
    const timers: number[] = []

    const hasExpressions = Object.keys(PORTRAIT_IMAGES).length > 1
    const hasFullAtlas = Object.keys(PORTRAIT_IMAGES).length > 20
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const OVER = 1.7
    const N = 72
    const M = N + 1
    const SPAN = OVER / N
    const ORIGIN = 0.5 - OVER / 2
    const WOBBLE = 2.3 * 2 * Math.PI
    const REACH = 0.085 / SPAN
    const C = REACH * WOBBLE
    const GAMMA = 2 * 0.14 * WOBBLE
    const NU = 0.2 * C

    const VS = `attribute vec2 a, d; attribute float s; varying vec2 vUv; varying float vS;
      uniform vec2 lean; uniform float overS;
      void main(){ vUv = a; vS = s; vec2 p = a + d + lean; gl_Position = vec4(vec2(p.x-.5, .5-p.y)*2./overS, 0., 1.); }`
    const FS = `precision highp float; varying vec2 vUv; varying float vS;
      uniform sampler2D faceA, faceB, irisSrc, eyePlate, eyeMask;
      uniform float fade, dynA, dynB;
      uniform vec2 gaze;
      const vec2 IRIS_L = vec2(0.39375, 0.48848);
      const vec2 IRIS_R = vec2(0.60762, 0.47441);
      const float IRIS_RADIUS = 0.031738;
      vec4 dynamicFace(vec2 uv){
        vec4 c = texture2D(eyePlate, uv);
        float openDst = texture2D(eyeMask, uv).r;
        float openSrc = texture2D(eyeMask, uv - gaze).r;
        vec4 iris = texture2D(irisSrc, uv - gaze);
        float aL = 1. - smoothstep(IRIS_RADIUS - 0.0012, IRIS_RADIUS, distance(uv, IRIS_L + gaze));
        float aR = 1. - smoothstep(IRIS_RADIUS - 0.0012, IRIS_RADIUS, distance(uv, IRIS_R + gaze));
        float m = max(aL, aR) * openDst * openSrc;
        c.rgb = mix(c.rgb, iris.rgb, m);
        return c;
      }
      void main(){
        if(vUv.x<0.||vUv.y<0.||vUv.x>1.||vUv.y>1.){ gl_FragColor = vec4(0.); return; }
        vec4 dyn = dynamicFace(vUv);
        vec4 a = mix(texture2D(faceA,vUv), dyn, dynA);
        vec4 b = mix(texture2D(faceB,vUv), dyn, dynB);
        vec4 c = mix(a, b, fade);
        if(c.a<.004){ gl_FragColor = vec4(0.); return; }
        gl_FragColor = vec4(c.rgb*vS, c.a);
      }`

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader))
      }
      return shader
    }

    const pr = gl.createProgram()
    const vs = compileShader(gl.VERTEX_SHADER, VS)
    const fs = compileShader(gl.FRAGMENT_SHADER, FS)
    if (!pr || !vs || !fs) return
    gl.attachShader(pr, vs)
    gl.attachShader(pr, fs)
    gl.linkProgram(pr)
    gl.useProgram(pr)

    const U = {
      overS: gl.getUniformLocation(pr, 'overS'),
      lean: gl.getUniformLocation(pr, 'lean'),
      faceA: gl.getUniformLocation(pr, 'faceA'),
      faceB: gl.getUniformLocation(pr, 'faceB'),
      fade: gl.getUniformLocation(pr, 'fade'),
      irisSrc: gl.getUniformLocation(pr, 'irisSrc'),
      eyePlate: gl.getUniformLocation(pr, 'eyePlate'),
      eyeMask: gl.getUniformLocation(pr, 'eyeMask'),
      gaze: gl.getUniformLocation(pr, 'gaze'),
      dynA: gl.getUniformLocation(pr, 'dynA'),
      dynB: gl.getUniformLocation(pr, 'dynB'),
    }
    gl.uniform1f(U.overS, OVER)
    gl.uniform1i(U.faceA, 0)
    gl.uniform1i(U.faceB, 1)
    gl.uniform1i(U.irisSrc, 2)
    gl.uniform1i(U.eyePlate, 3)
    gl.uniform1i(U.eyeMask, 4)
    gl.uniform1f(U.dynA, 1)
    gl.uniform1f(U.dynB, 1)
    gl.uniform2f(U.gaze, 0, 0)

    // Damped wave sheet physics
    const count = M * M
    const ux = new Float32Array(count)
    const uy = new Float32Array(count)
    const vx = new Float32Array(count)
    const vy = new Float32Array(count)
    const rest = new Float32Array(count * 2)
    const dyn = new Float32Array(count * 3)
    const sx = new Float32Array(count)
    const sy = new Float32Array(count)

    for (let j = 0, k = 0; j < M; j++) {
      for (let i = 0; i < M; i++) {
        rest[k++] = ORIGIN + i * SPAN
        rest[k++] = ORIGIN + j * SPAN
      }
    }

    const idx = new Uint16Array(N * N * 6)
    for (let j = 0, k = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = j * M + i
        const b = a + 1
        const c = a + M
        const d = c + 1
        idx[k++] = a
        idx[k++] = c
        idx[k++] = b
        idx[k++] = b
        idx[k++] = c
        idx[k++] = d
      }
    }

    const restBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, restBuf)
    gl.bufferData(gl.ARRAY_BUFFER, rest, gl.STATIC_DRAW)
    const aa = gl.getAttribLocation(pr, 'a')
    gl.enableVertexAttribArray(aa)
    gl.vertexAttribPointer(aa, 2, gl.FLOAT, false, 0, 0)

    const dynBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf)
    gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW)
    const ad = gl.getAttribLocation(pr, 'd')
    const as = gl.getAttribLocation(pr, 's')
    gl.enableVertexAttribArray(ad)
    gl.vertexAttribPointer(ad, 2, gl.FLOAT, false, 12, 0)
    gl.enableVertexAttribArray(as)
    gl.vertexAttribPointer(as, 1, gl.FLOAT, false, 12, 8)

    const idxBuf = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW)

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0, 0, 0, 0)

    type Brush = { u: number; v: number; list: [number, number, number, number][]; px: number; py: number }
    let brush: Brush | null = null

    const takeHold = (u: number, v: number, radius = 0.22) => {
      const list: [number, number, number, number][] = []
      for (let k = 0; k < count; k++) {
        const dx = rest[k * 2] + ux[k] - u
        const dy = rest[k * 2 + 1] + uy[k] - v
        const w = Math.exp(-(dx * dx + dy * dy) / (radius * radius))
        if (w > 0.02) list.push([k, w, ux[k], uy[k]])
      }
      brush = { u, v, list, px: 0, py: 0 }
    }

    const GAP = SPAN * 0.34
    const lineA = new Float32Array(M)
    const lineB = new Float32Array(M)
    const lineP = new Float32Array(M)
    const restX = new Float32Array(count)
    const restY = new Float32Array(count)
    for (let k = 0; k < count; k++) {
      restX[k] = rest[k * 2]
      restY[k] = rest[k * 2 + 1]
    }

    const order = (start: number, stride: number, field: Float32Array, base: Float32Array) => {
      for (let i = 0; i < M; i++) {
        const k = start + i * stride
        lineP[i] = base[k] + field[k]
      }
      lineA[0] = lineP[0]
      for (let i = 1; i < M; i++) lineA[i] = Math.max(lineP[i], lineA[i - 1] + GAP)
      lineB[N] = lineP[N]
      for (let i = N - 1; i >= 0; i--) lineB[i] = Math.min(lineP[i], lineB[i + 1] - GAP)
      for (let i = 0; i < M; i++) {
        const k = start + i * stride
        field[k] = (lineA[i] + lineB[i]) / 2 - base[k]
      }
    }

    const untangle = () => {
      for (let pass = 0; pass < 2; pass++) {
        for (let j = 0; j < M; j++) order(j * M, 1, sx, restX)
        for (let i = 0; i < M; i++) order(i, M, sy, restY)
      }
    }

    const H = 1 / 240
    let simLeft = 0
    const step = (dt: number) => {
      const c2 = C * C
      const wo2 = WOBBLE * WOBBLE
      for (let j = 1; j < N; j++) {
        for (let i = 1; i < N; i++) {
          const k = j * M + i
          const l = k - 1
          const r = k + 1
          const t = k - M
          const b = k + M
          const lx = ux[l] + ux[r] + ux[t] + ux[b] - 4 * ux[k]
          const ly = uy[l] + uy[r] + uy[t] + uy[b] - 4 * uy[k]
          const lvx = vx[l] + vx[r] + vx[t] + vx[b] - 4 * vx[k]
          const lvy = vy[l] + vy[r] + vy[t] + vy[b] - 4 * vy[k]
          vx[k] += (c2 * lx - wo2 * ux[k] - GAMMA * vx[k] + NU * lvx) * dt
          vy[k] += (c2 * ly - wo2 * uy[k] - GAMMA * vy[k] + NU * lvy) * dt
        }
      }
      if (brush) {
        for (const [k, w, u0, v0] of brush.list) {
          const K = 3000 * w
          const D = 90 * w
          vx[k] += ((u0 + brush.px * w - ux[k]) * K - vx[k] * D) * dt
          vy[k] += ((v0 + brush.py * w - uy[k]) * K - vy[k] * D) * dt
        }
      }
      for (let k = 0; k < count; k++) {
        ux[k] += vx[k] * dt
        uy[k] += vy[k] * dt
      }
    }

    const poke = (u: number, v: number, dx: number, dy: number, radius = 0.09) => {
      for (let k = 0; k < count; k++) {
        const ax = rest[k * 2] - u
        const ay = rest[k * 2 + 1] - v
        const w = Math.exp(-(ax * ax + ay * ay) / (radius * radius))
        vx[k] += dx * w
        vy[k] += dy * w
      }
    }

    // Textures
    const tex: Record<string, WebGLTexture> = {}
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)

    const loadSource = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image()
        if (/^https?:\/\//.test(src)) img.crossOrigin = 'anonymous'
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = src
      })

    const loadImg = (name: string) => {
      const src = PORTRAIT_IMAGES[name]
      return src ? loadSource(src) : Promise.resolve(null)
    }

    const uploadImage = (img: HTMLImageElement) => {
      if (disposed) return null
      const t = gl.createTexture()
      if (!t) return null
      gl.activeTexture(gl.TEXTURE5)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      return t
    }

    const upload = (name: string, img: HTMLImageElement) => {
      const t = uploadImage(img)
      if (!t) return
      tex[name] = t
    }

    let plateTex: WebGLTexture | null = null
    let maskTex: WebGLTexture | null = null

    let alphaMap: Uint8ClampedArray | null = null
    const buildHitMap = (img: HTMLImageElement) => {
      const a = document.createElement('canvas')
      a.width = a.height = 128
      const ac = a.getContext('2d', { willReadFrequently: true })
      if (!ac) return
      ac.drawImage(img, 0, 0, 128, 128)
      alphaMap = ac.getImageData(0, 0, 128, 128).data
    }

    // State
    let ready = false
    let tStart = 0
    let last = performance.now()
    let pu = 0.5
    let pv = 0.5
    let onHead = false
    let zone: string | null = null
    let zoneSince = 0
    let lastInput = -1e9
    let awake = false
    let pressed = false
    let downAt = 0
    let downU = 0
    let downV = 0
    let lastX = 0
    let lastY = 0
    let speed = 0
    let shake = 0
    let moodFace: string | null = null
    let moodUntil = 0
    let pulls: number[] = []
    let lookAt: (() => [number, number]) | null = null
    let act: ActStep[] | null = null
    let actI = 0
    let actT = 0
    let rotation: string[] = []
    let nextIdle = 30000
    let faceA = 'rest'
    let faceB = 'rest'
    let fadeT = 0
    let fadeMs = 1
    let logical = 'rest'
    let logicalMs = 70
    let eyeNow = 'rest'
    let eyeNowMs = 40
    let nextBlink = 0
    let blinkStep = -1
    let blinkT = 0
    let gazeX = 0
    let gazeY = 0
    let gazeVX = 0
    let gazeVY = 0
    let leanX = 0
    let leanY = 0
    let lvX = 0
    let lvY = 0
    let wantLean: [number, number] = [0, 0]
    let hairI = -1
    let wantEyes: string | null = null
    let handHeld = false
    let handGrip: boolean | 'on' | 'pull' | 'off' = false
    let handFrom: [number, number] = [1.4, 0.9]
    let handTo: [number, number] = [1.4, 0.9]
    let flyFrom: [number, number] = [1.4, 0]
    let flyTo: [number, number] = [1.4, 0]
    let flyPos: [number, number] = [1.4, 0]
    let moveT = 0
    let moveMs = 1
    let visible = true

    const resolveTex = (name: string) => (tex[name] ? name : undefined)
    const setFace = (n: string, ms: number) => {
      logical = tex[n] ? n : 'rest'
      logicalMs = ms
    }
    const setEye = (cell: string, ms: number) => {
      if (cell === 'rest' || GAZE_INDEX[cell] !== undefined) {
        eyeNow = 'rest'
        eyeNowMs = ms
        return
      }
      if (tex[cell]) {
        eyeNow = cell
        eyeNowMs = ms
      }
    }

    const show = (n: string, ms: number, now: number) => {
      if (!tex[n] || n === faceB) return
      faceA = (now - fadeT) / fadeMs > 0.5 ? faceB : faceA
      faceB = n
      fadeT = now
      fadeMs = Math.min(70, Math.max(1, ms))
    }

    const compose = (now: number) => {
      if (logical !== 'rest') show(logical, logicalMs, now)
      else if (hairI >= 0) show(HAIRS[hairI], 70, now)
      else show(eyeNow, eyeNowMs, now)
    }

    const place = (el: SVGSVGElement, u: number, v: number) => {
      el.style.left = `${(u - 0.5) * 100 + 50}%`
      el.style.top = `${(v - 0.5) * 100 + 50}%`
    }

    const moveHand = (u: number, v: number, ms: number): ActCall => (now) => {
      handFrom = handTo
      handTo = [u, v]
      moveT = now
      moveMs = ms
    }
    const moveFly = (u: number, v: number, ms: number): ActCall => (now) => {
      flyFrom = flyTo
      flyTo = [u, v]
      moveT = now
      moveMs = ms
    }

    const flyAct = (): ActStep[] => {
      flyTo = [1.35, 0.02]
      fly.style.opacity = '1'
      lookAt = () => flyPos
      const hop = (u: number, v: number, ms: number): ActStep => [
        'rest', 40, ms, { call: moveFly(u, v, ms * 0.9) },
      ]
      return [
        hop(0.92, 0.2, 620),
        hop(0.1, 0.32, 680),
        hop(0.9, 0.66, 640),
        hop(0.16, 0.62, 600),
        hop(SPOT.nose[0], SPOT.nose[1], 520),
        ['cross', 110, 950, { jolt: [0.5, 0.54, 0, 0.28, 0.05] }],
        ['whistle1', 90, 340, { call: moveFly(0.5, 0.3, 280) }],
        ['deadpan', 110, 480, { call: moveFly(SPOT.nose[0], SPOT.nose[1], 320) }],
        ['cross', 90, 560, { jolt: [0.5, 0.54, 0, 0.28, 0.05] }],
        ['whistle2', 90, 620, { call: moveFly(1.5, -0.35, 600) }],
        ['smug', 120, 600],
      ]
    }

    const tugAct = (): ActStep[] => {
      handTo = [1.3, 0.86]
      hand.style.opacity = '1'
      hand.classList.remove('shut')
      const g = (u: number, v: number, ms: number, face: string, grip: boolean | 'on' | 'pull' | 'off'): ActStep => [
        face, 90, ms, {
          call: (now) => {
            moveHand(u, v, ms * 0.8)(now)
            handGrip = grip
          },
        },
      ]
      return [
        g(SPOT.cheekR[0], SPOT.cheekR[1], 760, 'eye:se', false),
        g(SPOT.cheekR[0], SPOT.cheekR[1], 240, 'shock', 'on'),
        g(0.95, 0.5, 620, 'ouch', 'pull'),
        g(0.86, 0.56, 240, 'ouch', 'pull'),
        g(0.98, 0.48, 240, 'ouch', 'pull'),
        g(0.9, 0.52, 260, 'ouch', 'pull'),
        g(1.4, 0.22, 1000, 'dizzy', 'off'),
        ['angry', 120, 620],
      ]
    }

    const hairAct = (): ActStep[] => [
      ['pink', 70, 950],
      ['blue', 70, 850],
      ['blonde', 70, 950],
      ['rest', 70, 200],
    ]

    const endAct = () => {
      act = null
      fly.style.opacity = '0'
      hand.style.opacity = '0'
      lookAt = null
      wantEyes = null
      if (handHeld) {
        handHeld = false
        brush = null
      }
    }

    const advance = (now: number) => {
      actI++
      if (!act || actI >= act.length) {
        endAct()
        return
      }
      const [shown, fade, , x] = act[actI]
      actT = now
      if (shown.startsWith('eye:')) {
        setFace('rest', fade)
        setEye(shown.slice(4), fade)
        wantEyes = shown.slice(4)
      } else if (shown === 'half' || shown === 'closed') {
        setFace('rest', fade)
        setEye(shown, fade)
        wantEyes = shown
      } else {
        wantEyes = null
        setFace(shown, fade)
      }
      if (x) {
        if (x.jolt) poke(...x.jolt)
        wantLean = x.lean || [0, 0]
        if (x.call) x.call(now)
      } else {
        wantLean = [0, 0]
      }
    }

    const startAct = (name: string, now: number) => {
      endAct()
      if (name === 'fly') act = flyAct()
      else if (name === 'tug') act = tugAct()
      else if (name === 'hair') act = hairAct()
      else act = STATIC_ACTS[name] ?? null
      actI = -1
      actT = now
      advance(now)
    }

    const toUv = (x: number, y: number): [number, number] => {
      const r = canvas.getBoundingClientRect()
      return [
        ((x - r.left) / r.width - 0.5) * OVER + 0.5,
        ((y - r.top) / r.height - 0.5) * OVER + 0.5,
      ]
    }

    const solid = (u: number, v: number) =>
      Boolean(
        alphaMap &&
          u >= 0 &&
          v >= 0 &&
          u < 1 &&
          v < 1 &&
          alphaMap[(((v * 128) | 0) * 128 + ((u * 128) | 0)) * 4 + 3] > 40,
      )

    const wake = (now: number) => {
      lastInput = now
      if (!awake) {
        awake = true
        nextBlink = now + 1600
        setEye('half', 90)
        timers.push(
          window.setTimeout(() => {
            if (awake && !disposed) setEye('rest', 100)
          }, 110),
        )
      }
      nextIdle = 30000 + Math.random() * 15000
    }

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now()
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      ;[pu, pv] = toUv(e.clientX, e.clientY)
      speed += Math.hypot(dx, dy) * 0.004
      wake(now)
      if (act && !pressed && act !== STATIC_ACTS.doze) endAct()
      else if (act === STATIC_ACTS.doze) {
        actI = act.length - 2
        advance(now)
      }
      onHead = solid(pu, pv)
      const z = onHead ? zoneAt(pu, pv) : null
      if (z !== zone) {
        zone = z
        zoneSince = now
      }
      wrap.style.cursor = pressed ? 'grabbing' : onHead ? 'grab' : ''
      if (onHead && !pressed) poke(pu, pv, dx * 0.00035, dy * 0.00035, 0.07)
      if (pressed && brush) {
        let px = pu - brush.u
        let py = pv - brush.v
        const L = Math.hypot(px, py)
        const lim = 0.24
        if (L > 0) {
          const k = (lim * (1 - Math.exp(-L / lim))) / L
          px *= k
          py *= k
        }
        brush.px = px
        brush.py = py
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      const now = performance.now()
      const [u, v] = toUv(e.clientX, e.clientY)
      if (!solid(u, v)) return
      wake(now)
      endAct()
      pressed = true
      downAt = now
      downU = u
      downV = v
      takeHold(u, v)
      moodFace = null
      wrap.setPointerCapture(e.pointerId)
      e.preventDefault()
    }

    const onRelease = () => {
      if (!pressed || !brush) return
      const now = performance.now()
      const L = Math.hypot(brush.px, brush.py)
      const z = zoneAt(downU, downV)
      const held = now - downAt
      pressed = false
      brush = null
      wrap.style.cursor = onHead ? 'grab' : ''
      pulls = pulls.filter((t) => now - t < 14000)
      if (L < 0.03 && held < 380) {
        if (z === 'hair') {
          hairI = hairI + 1 >= HAIRS.length ? -1 : hairI + 1
        } else {
          const r = ZONES.tap[z]
          if (r?.startsWith('act:')) {
            const actName = r.slice(4)
            if (hasFullAtlas) startAct(actName, now)
            else {
              moodFace = resolveTex('closed') ?? 'rest'
              moodUntil = now + 450
            }
          } else if (r) {
            moodFace =
              resolveTex(r) ??
              (z === 'eyeL' ? resolveTex('winkl') : z === 'eyeR' ? resolveTex('winkr') : resolveTex('closed')) ??
              'rest'
            moodUntil = now + 750
          }
          poke(downU, downV, 0, 0.5, 0.06)
        }
        return
      }
      pulls.push(now)
      const n = pulls.length
      moodFace = n >= 8 ? 'cry' : n >= 5 ? 'angry' : L > 0.22 ? 'dizzy' : L > 0.1 ? 'scrunch' : 'deadpan'
      moodUntil = now + (n >= 5 ? 2600 : 700 + L * 2800)
    }

    const onPointerLeave = () => {
      zone = null
    }

    let lastScroll = window.scrollY
    let scrollUntil = 0
    const onScroll = () => {
      const n = performance.now()
      if (Math.abs(window.scrollY - lastScroll) > 2) {
        scrollUntil = n + 500
        lastScroll = window.scrollY
      }
      wake(n)
    }

    const onBtnEnter = () => {
      moodFace = resolveTex('hearts') ?? resolveTex('winkl') ?? 'rest'
      moodUntil = performance.now() + 1e7
    }
    const onBtnLeave = () => {
      moodFace = resolveTex('grin') ?? resolveTex('winkr') ?? 'rest'
      moodUntil = performance.now() + 700
    }

    const contactButtons = Array.from(document.querySelectorAll<HTMLElement>('.contact-btn'))
    contactButtons.forEach((b) => {
      b.addEventListener('pointerenter', onBtnEnter)
      b.addEventListener('pointerleave', onBtnLeave)
    })

    window.addEventListener('pointermove', onPointerMove)
    wrap.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onRelease)
    window.addEventListener('pointercancel', onRelease)
    window.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('scroll', onScroll, { passive: true })

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0 },
    )
    io.observe(canvas)

    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const b = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.round(b.width * dpr))
      canvas.height = Math.max(1, Math.round(b.height * dpr))
      gl.viewport(0, 0, canvas.width, canvas.height)
    })
    ro.observe(canvas)

    const frame = (now: number) => {
      if (disposed) return
      rafId = requestAnimationFrame(frame)
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      if (!ready || !visible) return
      const f = (r: number) => 1 - Math.exp(-dt * r)

      speed *= Math.exp(-dt * 6)
      shake += ((speed > 1.5 ? 1 : 0) - shake) * f(speed > 1.5 ? 1.2 : 0.9)

      if (act) {
        if (now - actT > act[actI][2]) advance(now)
      } else if (hasExpressions && !reduced && !pressed && tStart && now - Math.max(lastInput, tStart) > nextIdle) {
        if (!rotation.length) rotation = hasFullAtlas ? [...ROTATION] : ['shifty', 'fly', 'doze']
        const nextAct = rotation.shift()
        if (nextAct) startAct(nextAct, now)
        lastInput = now
        nextIdle = 20000 + Math.random() * 12000
        if (!awake) wake(now)
      }

      // Moving props
      const mk = Math.min(1, (now - moveT) / moveMs)
      const me = mk * mk * (3 - 2 * mk)
      flyPos = [
        flyFrom[0] + (flyTo[0] - flyFrom[0]) * me + Math.sin(now * 0.02) * 0.012 * (1 - (mk >= 1 ? 0.85 : 0)),
        flyFrom[1] + (flyTo[1] - flyFrom[1]) * me + Math.cos(now * 0.027) * 0.012 * (1 - (mk >= 1 ? 0.85 : 0)),
      ]
      place(fly, flyPos[0], flyPos[1])
      const hp: [number, number] = [
        handFrom[0] + (handTo[0] - handFrom[0]) * me,
        handFrom[1] + (handTo[1] - handFrom[1]) * me,
      ]
      place(hand, hp[0], hp[1])
      if (handGrip === 'on' && !handHeld) {
        takeHold(hp[0], hp[1], 0.22)
        handHeld = true
        hand.classList.add('shut')
        handGrip = 'pull'
      }
      if (handHeld && brush) {
        brush.px = hp[0] - brush.u
        brush.py = hp[1] - brush.v
      }
      if (handGrip === 'off' && handHeld) {
        handHeld = false
        brush = null
        hand.classList.remove('shut')
        handGrip = false
      }

      // Choose expression
      let want: string | null = 'rest'
      const pull = brush ? Math.hypot(brush.px, brush.py) : 0
      if (act) want = null
      else if (pressed) {
        want =
          pull > 0.24
            ? 'scared'
            : pull > 0.1
              ? 'ouch'
              : pull > 0.02 || zoneAt(downU, downV) !== 'hair'
                ? 'shock'
                : 'rest'
      } else if (moodFace && now < moodUntil) want = moodFace
      else if (shake > 0.55) want = shake > 0.92 ? 'sick' : 'wind'
      else if (zone && now - zoneSince > 80 && ZONES.hover[zone]) want = ZONES.hover[zone]
      if (want) setFace(want, want === 'rest' ? 110 : 90)

      // Gaze: continuous iris tracking, eased by a soft spring
      let gtx = 0
      let gty = 0
      const gazeAim = (dx: number, dy: number): [number, number] => {
        const len = Math.hypot(dx, dy)
        if (len < 1e-5) return [0, 0]
        const reach = Math.tanh(len * 2.7)
        return [(dx / len) * reach * GAZE_X, (dy / len) * reach * GAZE_Y]
      }
      if (!awake || wantEyes === 'rest') {
        gtx = 0
        gty = 0
      } else if (wantEyes && GAZE_INDEX[wantEyes] !== undefined) {
        const angle = (GAZE_INDEX[wantEyes] * Math.PI) / 8
        gtx = Math.cos(angle) * GAZE_X
        gty = -Math.sin(angle) * GAZE_Y
      } else if (lookAt) {
        const p = lookAt()
        const aim = gazeAim(p[0] - 0.5, p[1] - 0.46)
        gtx = aim[0]
        gty = aim[1]
      } else if (now < scrollUntil) {
        gtx = 0
        gty = GAZE_Y * 0.85
      } else {
        const aim = gazeAim(pu - 0.5, pv - 0.46)
        gtx = aim[0]
        gty = aim[1]
      }
      gazeVX += ((gtx - gazeX) * 196 - gazeVX * 25.8) * dt
      gazeVY += ((gty - gazeY) * 196 - gazeVY * 25.8) * dt
      gazeX += gazeVX * dt
      gazeY += gazeVY * dt

      // Eyes & blinking
      if (logical === 'rest') {
        if (wantEyes) setEye(wantEyes, 60)
        else if (!awake) setEye('closed', 200)
        else if (blinkStep >= 0) {
          const s = ((now - blinkT) / 62) | 0
          if (s !== blinkStep) {
            blinkStep = s
            if (s === 0) setEye('half', 20)
            else if (s === 1) setEye('closed', 20)
            else if (s === 2) setEye('half', 20)
            else blinkStep = -1
          }
        } else {
          setEye('rest', 50)
          if (now > nextBlink) {
            blinkStep = 0
            blinkT = now
            setEye('half', 20)
            nextBlink = now + 2200 + Math.random() * 3400
          }
        }
      }

      compose(now)

      // Head lean
      const tx =
        (pressed || handHeld ? (brush ? brush.px * 0.16 : 0) : awake ? (pu - 0.5) * 0.012 : 0) +
        wantLean[0] +
        Math.sin(now * 0.0009) * 0.0015
      const ty =
        (pressed || handHeld ? (brush ? brush.py * 0.16 : 0) : awake ? (pv - 0.46) * 0.008 : 0) +
        wantLean[1] +
        Math.sin(now * 0.0013) * 0.0022
      lvX += ((tx - leanX) * 70 - lvX * 8) * dt
      lvY += ((ty - leanY) * 70 - lvY * 8) * dt
      leanX += lvX * dt
      leanY += lvY * dt

      // Skin mesh simulation
      simLeft += dt
      let steps = 0
      while (simLeft >= H && steps < 9) {
        step(H)
        simLeft -= H
        steps++
      }
      if (steps === 9) simLeft = 0
      for (let j = 0; j < M; j++) {
        for (let i = 0; i < M; i++) {
          const k = j * M + i
          const edge = i === 0 || j === 0 || i === N || j === N
          sx[k] = edge ? ux[k] : (ux[k] * 4 + ux[k - 1] + ux[k + 1] + ux[k - M] + ux[k + M]) / 8
          sy[k] = edge ? uy[k] : (uy[k] * 4 + uy[k - 1] + uy[k + 1] + uy[k - M] + uy[k + M]) / 8
        }
      }
      untangle()
      for (let k = 0, o = 0; k < count; k++) {
        dyn[o++] = sx[k]
        dyn[o++] = sy[k]
        const r = k % M
        const c = (k / M) | 0
        let shade = 1
        if (r > 0 && r < N && c > 0 && c < N) {
          shade = Math.max(
            0.86,
            Math.min(1.16, 1 - (sx[k + 1] - sx[k - 1] + (sy[k + M] - sy[k - M])) * 1.8),
          )
        }
        dyn[o++] = shade
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn)

      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex[faceA] || tex.rest || null)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, tex[faceB] || tex.rest || null)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, tex.rest || null)
      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D, plateTex)
      gl.activeTexture(gl.TEXTURE4)
      gl.bindTexture(gl.TEXTURE_2D, maskTex)
      gl.uniform2f(U.gaze, gazeX, gazeY)
      gl.uniform1f(U.dynA, faceA === 'rest' ? 1 : 0)
      gl.uniform1f(U.dynB, faceB === 'rest' ? 1 : 0)
      gl.uniform1f(U.fade, Math.min(1, (now - fadeT) / fadeMs))
      gl.uniform2f(U.lean, leanX, leanY)
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0)
    }

    ;(async () => {
      const [base, plateImg, maskImg] = await Promise.all([
        loadImg('rest'),
        loadSource(PORTRAIT_EYE_PLATE_URL),
        loadSource(PORTRAIT_EYE_MASK_URL),
      ])
      if (!base || !plateImg || !maskImg || disposed) return
      upload('rest', base)
      plateTex = uploadImage(plateImg)
      maskTex = uploadImage(maskImg)
      if (!plateTex || !maskTex) return
      buildHitMap(base)
      fallback.style.visibility = 'hidden'
      ready = true
      tStart = performance.now()
      rafId = requestAnimationFrame(frame)
      const take = async (n: string) => {
        const img = await loadImg(n)
        if (img && !disposed) upload(n, img)
      }
      await take('closed')
      await take('half')
      const names = Object.keys(PORTRAIT_IMAGES).filter((n) => !['rest', 'closed', 'half'].includes(n))
      let i = 0
      await Promise.all(
        Array.from({ length: 6 }, async () => {
          while (i < names.length && !disposed) {
            await take(names[i++])
          }
        }),
      )
    })()

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      timers.forEach((t) => window.clearTimeout(t))
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      wrap.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('pointercancel', onRelease)
      window.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('scroll', onScroll)
      contactButtons.forEach((b) => {
        b.removeEventListener('pointerenter', onBtnEnter)
        b.removeEventListener('pointerleave', onBtnLeave)
      })
      Object.values(tex).forEach((t) => gl.deleteTexture(t))
      if (plateTex) gl.deleteTexture(plateTex)
      if (maskTex) gl.deleteTexture(maskTex)
      gl.deleteBuffer(restBuf)
      gl.deleteBuffer(dynBuf)
      gl.deleteBuffer(idxBuf)
      gl.deleteProgram(pr)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      id="magnetWrap"
      className="pointer-events-auto absolute left-1/2 top-[56%] z-10 w-[400px] -translate-x-1/2 -translate-y-1/2 touch-pan-y sm:w-[500px] md:w-[600px] lg:w-[clamp(620px,74vh,44vw)]"
    >
      <div className="relative will-change-transform">
        <img
          ref={fallbackRef}
          src={PORTRAIT_FALLBACK_URL}
          alt="Interactive portrait"
          draggable={false}
          className="block h-auto w-full select-none object-contain"
        />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute -left-[35%] -top-[35%] h-[170%] w-[170%]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg ref={flyRef} className="face-fly" viewBox="0 0 32 32">
            <path
              className="wing"
              d="M15 15C12 9.5 4.5 8.5 2 13c2.5 4.5 10 4.5 13 2z"
            />
            <path
              className="wing r"
              d="M17 15c3-5.5 10.5-6.5 13-2-2.5 4.5-10 4.5-13 2z"
            />
            <ellipse cx="16" cy="19.5" rx="4" ry="6.5" />
            <circle cx="16" cy="11.5" r="3.3" />
          </svg>
          <svg ref={handRef} className="face-hand" viewBox="0 0 32 32">
            <path
              className="open"
              d="M10.5 16.5V8.2a1.8 1.8 0 0 1 3.6 0V14v-8a1.8 1.8 0 0 1 3.6 0V14 7a1.8 1.8 0 0 1 3.6 0v8-5a1.8 1.8 0 0 1 3.6 0v10.5c0 5-3.4 8.5-8.4 8.5-3.6 0-5.7-1.6-7.6-4.6l-3.5-5.6c-.6-1 .1-2.2 1.2-2.4 1-.2 1.9.2 2.6 1z"
            />
            <path
              className="grab"
              d="M10.5 17v-3.3a1.8 1.8 0 0 1 3.6 0V14v-1.8a1.8 1.8 0 0 1 3.6 0V14v-1.3a1.8 1.8 0 0 1 3.6 0V14v-.3a1.8 1.8 0 0 1 3.6 0v6.8c0 5-3.4 8.5-8.4 8.5-3.6 0-5.7-1.6-7.6-4.6l-2.3-3.7c-.6-1 .1-2.2 1.2-2.4 1-.2 1.9.2 2.7 1z"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}
