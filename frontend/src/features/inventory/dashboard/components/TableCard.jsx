import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"

/**
 * Tarjeta contenedora de una tabla de datos.
 */
export function TableCard({ title, children }) {
  return (
    <Card className="overflow-hidden rounded-lg">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto px-0">{children}</CardContent>
    </Card>
  )
}
