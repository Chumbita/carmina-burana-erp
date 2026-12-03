import { useState } from 'react'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\d+$/

export function useSupplierForm({ supplier, emptySupplier, open, onSubmit }) {
  const [form, setForm] = useState(() => supplier || emptySupplier)
  const [error, setError] = useState('')
  // Fuente del borrador actual: se compara en el render para reiniciar el
  // formulario cuando cambia el proveedor o se abre/cierra el modal.
  const [source, setSource] = useState({ supplier, open })

  if (source.supplier !== supplier || source.open !== open) {
    setSource({ supplier, open })
    setForm(supplier || emptySupplier)
    setError('')
  }

  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function validate() {
    if (!form.name.trim()) return 'El nombre es obligatorio'
    if (form.email.trim() && !EMAIL_PATTERN.test(form.email.trim())) return 'El email no es válido'
    if (form.phone.trim() && !PHONE_PATTERN.test(form.phone.trim())) {
      return 'El teléfono solo puede contener números'
    }
    return ''
  }

  function submit(event) {
    event.preventDefault()
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }
    onSubmit(form)
  }

  return { error, form, setField, submit }
}
