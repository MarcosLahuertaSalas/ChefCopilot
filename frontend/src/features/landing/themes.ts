/** Direcciones de color para la portada. Se elige con ?tema=brasa|acero|madera|verde */

export interface SceneTheme {
  body: string
  bodyRough: number
  lid: string
  trim: string // aro y asas
  knob: string
  inner: string
  envBg: string
  lights: { top: [string, number]; warm: [string, number]; cool: [string, number]; fill: [string, number] }
  halo: [string, number] // brillo sobre la superficie [color, opacidad]
  backGlow: [string, number]
  shadow: number
  steam: string
  brushed?: boolean
}

export interface UiTheme {
  bg: string
  fg: string
  wm: string
  wm2: string
  nav: string
  navBd: string
  btn: string
  btnFg: string
  accent: string
  accentFg: string
  accentSoft: string
  stageBg: string
}

export interface Theme {
  name: string
  ui: UiTheme
  scene: SceneTheme
}

const copperLights: SceneTheme['lights'] = {
  top: ['#fff1de', 3.2],
  warm: ['#ff9a52', 4.5],
  cool: ['#7fd1a8', 2.2],
  fill: ['#ffffff', 1.2],
}

export const THEMES: Record<string, Theme> = {
  brasa: {
    name: 'Brasa (actual)',
    ui: {
      bg: '#0d0b09', fg: '#f2eadb', wm: '#e9c9a4', wm2: '#e9c9a4', nav: 'rgba(20,17,14,0.7)', navBd: 'rgba(255,255,255,0.1)',
      btn: '#f2eadb', btnFg: '#14110e', accent: '#c9733f', accentFg: '#140d08', accentSoft: '#e0a374',
      stageBg:
        'radial-gradient(60% 55% at 50% 55%, rgba(201,115,63,0.16) 0%, rgba(13,11,9,0) 70%), radial-gradient(120% 90% at 50% 120%, rgba(31,107,73,0.16) 0%, rgba(13,11,9,0) 60%), #0d0b09',
    },
    scene: {
      body: '#d98550', bodyRough: 0.22, lid: '#d98550', trim: '#b98d4f', knob: '#b98d4f', inner: '#d8d2c6',
      envBg: '#0b0a09', lights: copperLights, halo: ['#ff8a3d', 0.28], backGlow: ['#ff7a2a', 1], shadow: 0.6, steam: '#ffe9d2',
    },
  },

  // A · Mesa de partida: acero cepillado claro, tapa y asas de cobre, verde espárrago y cobre en la tipografía
  acero: {
    name: 'Mesa de partida',
    ui: {
      bg: '#d6d2c8', fg: '#18251e', wm: '#1b3a2a', wm2: '#9a5a30', nav: 'rgba(244,239,230,0.74)', navBd: 'rgba(24,37,30,0.12)',
      btn: '#18251e', btnFg: '#f2eadb', accent: '#1f4d34', accentFg: '#f2eadb', accentSoft: '#8c4b26',
      stageBg:
        'radial-gradient(70% 60% at 50% 45%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 70%), radial-gradient(90% 50% at 50% 105%, rgba(92,138,74,0.22) 0%, rgba(92,138,74,0) 70%), linear-gradient(180deg, #e6e2d9 0%, #d3cfc4 62%, #c4bfb2 100%)',
    },
    scene: {
      body: '#dde1e6', bodyRough: 0.5, brushed: true, lid: '#d98550', trim: '#c9733f', knob: '#b98d4f', inner: '#e8e5de',
      envBg: '#74736f',
      lights: { top: ['#ffffff', 6], warm: ['#ffcf9f', 3.2], cool: ['#e3f1ea', 4], fill: ['#ffffff', 0.9] },
      halo: ['#ffffff', 0.12], backGlow: ['#ffffff', 0.35], shadow: 0.55, steam: '#ffffff',
    },
  },

  // B · Obrador de madera: nogal oscuro, cobre, verde oliva
  madera: {
    name: 'Obrador de madera',
    ui: {
      bg: '#21160f', fg: '#f3e6d3', wm: '#ecd2ab', wm2: '#ecd2ab', nav: 'rgba(33,22,15,0.72)', navBd: 'rgba(255,235,205,0.12)',
      btn: '#f3e6d3', btnFg: '#21160f', accent: '#9aa14a', accentFg: '#1a1d0a', accentSoft: '#c3c76b',
      stageBg:
        'radial-gradient(60% 55% at 50% 52%, rgba(214,140,80,0.22) 0%, rgba(33,22,15,0) 70%), repeating-linear-gradient(92deg, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0) 3px, rgba(255,210,160,0.035) 7px, rgba(0,0,0,0) 14px), linear-gradient(180deg, #2c1d13 0%, #1e140d 100%)',
    },
    scene: {
      body: '#d98550', bodyRough: 0.26, lid: '#d98550', trim: '#a48a4b', knob: '#a48a4b', inner: '#d6cfc0',
      envBg: '#120c08',
      lights: { top: ['#ffe9c9', 3], warm: ['#ffa75e', 4.2], cool: ['#b6c26a', 1.8], fill: ['#fff1de', 1.2] },
      halo: ['#ff9a4d', 0.3], backGlow: ['#ff8a3d', 0.9], shadow: 0.7, steam: '#fff0dc',
    },
  },

  // C · Huerto y brasa: verde bosque profundo, cobre, crema
  verde: {
    name: 'Huerto y brasa',
    ui: {
      bg: '#0f1f19', fg: '#efe9da', wm: '#d9dcc0', wm2: '#d9dcc0', nav: 'rgba(15,31,25,0.72)', navBd: 'rgba(239,233,218,0.12)',
      btn: '#efe9da', btnFg: '#0f1f19', accent: '#c9733f', accentFg: '#140d08', accentSoft: '#d9a36f',
      stageBg:
        'radial-gradient(60% 55% at 50% 55%, rgba(201,115,63,0.18) 0%, rgba(15,31,25,0) 70%), radial-gradient(110% 80% at 50% 110%, rgba(70,150,105,0.28) 0%, rgba(15,31,25,0) 60%), #0f1f19',
    },
    scene: {
      body: '#d98550', bodyRough: 0.22, lid: '#d98550', trim: '#b98d4f', knob: '#b98d4f', inner: '#d8d2c6',
      envBg: '#0a1612',
      lights: { top: ['#f3f1dc', 3], warm: ['#ff9a52', 3.8], cool: ['#8fe0b0', 3.4], fill: ['#ffffff', 1.1] },
      halo: ['#ff8a3d', 0.22], backGlow: ['#58c48a', 0.5], shadow: 0.65, steam: '#eaf3e0',
    },
  },
}

export function pickTheme(): string {
  if (typeof window === 'undefined') return 'acero'
  const t = new URLSearchParams(window.location.search).get('tema') ?? 'acero'
  return t in THEMES ? t : 'acero'
}
