import { QRCodeSVG } from 'qrcode.react'

import { formatDate } from '@/lib/utils/formatters'
import { kegUrl } from '../dto/kegLabel.dto'

function LabelDate({ label, value }) {
  return (
    <div className="flex justify-between gap-2">
      <dt>{label}</dt>
      <dd className="font-semibold tabular-nums">{formatDate(value)}</dd>
    </div>
  )
}

// Black on white in both themes: it is paper.
function KegLabel({ label }) {
  return (
    <li className="flex h-[52mm] break-inside-avoid gap-[4mm] overflow-hidden rounded-[2mm] border border-black bg-white p-[4mm] text-black">
      <div className="flex w-[32mm] shrink-0 flex-col items-center justify-between">
        <QRCodeSVG value={kegUrl(label.code)} level="M" marginSize={1} className="size-[32mm]" />
        <p className="text-[18pt] leading-none font-bold tabular-nums">{label.code}</p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between text-[8.5pt] leading-tight">
        <div className="space-y-[1mm]">
          <p className="line-clamp-2 text-[12pt] leading-tight font-bold wrap-anywhere">{label.beer_name}</p>
          <p className="line-clamp-1 wrap-anywhere">
            {[label.style, label.capacity_name].filter(Boolean).join(' · ')}
          </p>
          <p className="line-clamp-2 font-semibold wrap-anywhere">Lote {label.lot_code}</p>
        </div>
        <dl className="space-y-[0.5mm]">
          <LabelDate label="Elaboración" value={label.production_date} />
          <LabelDate label="Trasvase" value={label.transfer_date} />
          <LabelDate label="Vencimiento" value={label.expiration_date} />
        </dl>
      </div>
    </li>
  )
}

/** A4 sheet, two labels per row. The same markup is shown on screen and printed. */
export function KegLabelSheet({ labels }) {
  return (
    <ul className="grid w-[190mm] grid-cols-2 gap-[3mm]">
      {labels.map((label) => (
        <KegLabel key={label.code} label={label} />
      ))}
    </ul>
  )
}
