const TAMANO_PEQUENO = 'Pequeño'

export function normalizarNombreTamano(nombre: string) {
  const normalizado = nombre.normalize('NFC').trim()
  const clave = normalizado.toLocaleLowerCase()
  if (['pequeño', 'pequeña', 'peque\uFFFDo', 'peque\uFFFDa'].includes(clave)) {
    return TAMANO_PEQUENO
  }
  return normalizado
}

export function normalizarDescripcionPresentacion(descripcion: string | null) {
  return descripcion?.normalize('NFC').replace(
    /peque\uFFFD([oa])/gi,
    (_coincidencia, terminacion: string) => `pequeñ${terminacion}`,
  ) ?? null
}
