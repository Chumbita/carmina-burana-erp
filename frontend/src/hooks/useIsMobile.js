import * as React from "react"

const MOBILE_BREAKPOINT = 768
const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

function matchesMobile() {
  return window.matchMedia(MOBILE_QUERY).matches
}

export function useIsMobile() {
  // El valor inicial se calcula una sola vez, sin necesidad de sincronizar
  // estado dentro de un efecto.
  const [isMobile, setIsMobile] = React.useState(matchesMobile)

  React.useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY)
    const onChange = () => setIsMobile(mql.matches)

    mql.addEventListener("change", onChange)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return isMobile
}
