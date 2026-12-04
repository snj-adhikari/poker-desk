const BASE = "http://callback.invalid"

export function safeCallbackURL(value: string | null | undefined): string {
  if (!value?.startsWith("/")) return "/"
  try {
    const url = new URL(value, BASE)
    if (url.origin !== BASE) return "/"
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return "/"
  }
}
