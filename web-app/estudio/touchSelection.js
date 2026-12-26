// Selection and long-press menus are handled separately by each frame.
// Keep native editing, link actions, scrolling and pinch gestures available.
export function guardControls(doc) {
  const root = doc.documentElement
  if (root.hasAttribute('data-jukebox-ui')) return
  root.setAttribute('data-jukebox-ui', '')
  function guard(event) {
    const target = event.target
    const el = target.nodeType === 3 ? target.parentElement : target
    if (el?.isContentEditable || el?.closest?.('input, textarea, select, [data-copyable]')) return
    if (event.type === 'contextmenu') {
      if (el?.closest?.('a[href]')) return
      if (event.pointerType === 'mouse' && !event.sourceCapabilities?.firesTouchEvents) return
    }
    event.preventDefault()
  }
  doc.addEventListener('selectstart', guard, true)
  doc.addEventListener('contextmenu', guard, true)
}
