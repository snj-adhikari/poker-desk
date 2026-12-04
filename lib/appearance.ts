export const THEMES = ["arena", "felt", "arcade", "calm"] as const
export const ACCENTS = [
  "default",
  "indigo",
  "pink",
  "teal",
  "orange",
  "green",
  "blue",
] as const

export type Theme = (typeof THEMES)[number]
export type Accent = (typeof ACCENTS)[number]

export const THEME_KEY = "pa-theme"
export const ACCENT_KEY = "pa-accent"

export const appearanceScript = `try{var d=document.documentElement,t=localStorage.getItem("${THEME_KEY}"),a=localStorage.getItem("${ACCENT_KEY}");if(t)d.dataset.theme=t;if(a)d.dataset.accent=a}catch(e){}`
