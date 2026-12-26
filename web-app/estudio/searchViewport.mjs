// Only the top-level visual viewport shrinks when an overlay keyboard opens.
// The mobile preview fills that viewport on phones, but is scaled on desktops.
export function viewportSource(host) {
  return host.frameElement?.hasAttribute('data-phone-preview') &&
    host.parent.matchMedia('(pointer:coarse), (max-width:600px)').matches ? host.parent : host
}

export function searchViewport(width, layoutHeight, visual) {
  const top = Math.max(0, visual?.offsetTop || 0)
  const height = Math.min(visual?.height || layoutHeight, layoutHeight - top)
  const gap = Math.max(0, layoutHeight - top - height)
  // Some browsers resize the layout viewport too. In that case the gap is zero.
  const compact = layoutHeight - height > 80 || (width <= 1024 && height <= 600)
  return {height, gap, compact}
}

export function watchViewport(host, update) {
  const source = viewportSource(host)
  const visual = source.visualViewport
  const measure = () => update(searchViewport(host.innerWidth, host.innerHeight, visual))
  source.addEventListener('resize', measure)
  visual?.addEventListener('resize', measure)
  visual?.addEventListener('scroll', measure)
  measure()
  return () => {
    source.removeEventListener('resize', measure)
    visual?.removeEventListener('resize', measure)
    visual?.removeEventListener('scroll', measure)
  }
}
