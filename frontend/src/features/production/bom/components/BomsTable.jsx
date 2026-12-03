import { useNavigate } from "react-router-dom"

import { DataTable } from "@/components/shared/DataTable"

import { formatBomDateTime } from "../dto/bom.dto"

export function BomsTable({ boms, page = 1, pageSize = 20 }) {
  const navigate = useNavigate()

  const handleRowClick = (row) => {
    navigate(`/produccion/bom/${row.id}`)
  }

  const tableHeaders = [
    {
      header: "Nro",
      accessor: "id",
      render: (_value, _row, index) => (page - 1) * pageSize + index + 1,
    },
    {
      header: "Producto",
      accessor: "parent_item_name",
      render: (value) => <span className="font-medium text-primary">{value}</span>,
    },
    { header: "Version", accessor: "version" },
    { header: "Componentes", accessor: "components_count" },
    {
      header: "Vigente desde",
      accessor: "valid_from",
      render: (value) => formatBomDateTime(value),
    },
  ]

  return <DataTable columns={tableHeaders} data={boms} onRowClick={handleRowClick} />
}
