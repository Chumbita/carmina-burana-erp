import { useState } from 'react'

export function useBrandForm({ brand, emptyBrand, open, onSubmit }) {
  const [form, setForm] = useState(() => brand || emptyBrand)
  const [error, setError] = useState('')
  // Fuente del borrador actual: se compara en el render para reiniciar el
  // formulario cuando cambia la marca o se abre/cierra el modal.
  const [source, setSource] = useState({ brand, open })

  if (source.brand !== brand || source.open !== open) {
    setSource({ brand, open })
    setForm(brand || emptyBrand)
    setError('')
  }

  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function submit(event) {
    event.preventDefault()
    event.stopPropagation()
    if (!form.name.trim()) {
      setError('El nombre es obligatorio')
      return
    }
    onSubmit(form)
  }

  return { error, form, setField, submit }
}
