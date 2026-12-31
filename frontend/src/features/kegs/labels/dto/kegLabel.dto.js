/** The label opens the keg's card, so an old label still shows what the keg holds now. */
export const kegUrl = (code) => `${window.location.origin}/barriles/${encodeURIComponent(code)}`

/** A phone that scans a QR printed from this address could not open it. */
export const isLocalAddress = () => ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

/** Lots that are in kegs now, in the order the API sends them (newest first). */
export function toLotOptions(labels) {
  const lots = new Map()
  for (const label of labels) {
    const lot = lots.get(label.lot_id) ?? { id: String(label.lot_id), code: label.lot_code, beer: label.beer_name, kegs: 0 }
    lots.set(label.lot_id, { ...lot, kegs: lot.kegs + 1 })
  }
  return [...lots.values()].map((lot) => ({
    value: lot.id,
    label: `${lot.code} · ${lot.beer} (${lot.kegs} ${lot.kegs === 1 ? 'barril' : 'barriles'})`,
  }))
}
