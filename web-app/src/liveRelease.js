// Compare the loaded Vite entry with the public HTML, including in the mobile
// preview's /3d frame. A deployment URL or timestamp can change without a new app.
export function entryPath(html) {
  return html.match(/<script\b[^>]*\bsrc=["'](\/assets\/index-[\w-]+\.js)["']/i)?.[1]
}

export function watchRelease() {
  const current = entryPath(document.head.innerHTML)
  if (!current) return
  let busy = false
  let lastInput = Date.now()
  let lastCheck = 0
  let reloading = false
  const touch = () => { lastInput = Date.now() }
  const listen = target => {
    for (const type of ['pointerdown', 'keydown', 'input', 'scroll']) {
      target.addEventListener(type, touch, {capture:true, passive:true})
    }
  }
  listen(document)
  document.addEventListener('load', event => {
    if (event.target.matches?.('iframe[srcdoc]') && event.target.contentDocument) {
      listen(event.target.contentDocument)
    }
  }, true)

  async function check() {
    if (busy || reloading || document.hidden || Date.now() - lastCheck < 5000) return
    lastCheck = Date.now()
    busy = true
    try {
      const response = await fetch('/index.html', {cache:'no-store', signal:AbortSignal.timeout(10000)})
      if (!response.ok) return
      const next = entryPath(await response.text())
      if (!next || next === current || document.hidden) return
      const viewer = document.querySelector('iframe[srcdoc]')?.contentDocument
      const editing = 'dialog[open], [role="dialog"], input:focus, textarea:focus, [contenteditable="true"]:focus'
      if (Date.now() - lastInput < 30000 || document.querySelector(editing) ||
          viewer?.querySelector(editing) || viewer?.getElementById('query')?.value) return
      // Avoid repeated reloads if an intermediate cache serves inconsistent HTML.
      const key = 'catrina-reloaded-from'
      if (sessionStorage.getItem(key) === current) return
      sessionStorage.setItem(key, current)
      reloading = true
      window.location.reload()
    } catch {
      // Leave the loaded player usable while the connection recovers.
    } finally {
      busy = false
    }
  }
  document.addEventListener('visibilitychange', check)
  window.addEventListener('pageshow', event => { if (event.persisted) check() })
  window.addEventListener('online', check)
  window.setInterval(check, 90000)
}
