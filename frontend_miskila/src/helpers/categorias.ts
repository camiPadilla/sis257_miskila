export const categoriasProducto = [
  {
    valor: 'tortas',
    etiqueta: 'Tortas',
    icono: '🎂',
    imagen: '/images/categorias/TortasCategoria.jpg',
  },
  {
    valor: 'masitas',
    etiqueta: 'Masitas',
    icono: '🧁',
    imagen: '/images/categorias/MasitasCategoria.jpg',
  },
  {
    valor: 'rollos',
    etiqueta: 'Rollos y queques',
    icono: '🥐',
    imagen: '/images/categorias/RolloQuequesCategoria.jpg',
  },
  {
    valor: 'empanadas',
    etiqueta: 'Empanadas',
    icono: '🥟',
    imagen: '/images/categorias/EmpanadasCategoria.jpg',
  },
  {
    valor: 'pays',
    etiqueta: 'Pays',
    icono: '🥧',
    imagen: '/images/categorias/PaysCategoria.jpg',
  },
  {
    valor: 'cupcakes',
    etiqueta: 'Cupcakes',
    icono: '🧁',
    imagen: '/images/categorias/CupcakesCategoria.jpg',
  },
] as const

export function etiquetaCategoria(valor: string) {
  const valorNormalizado = valor.toLocaleLowerCase()
  return categoriasProducto.find((categoria) => categoria.valor === valorNormalizado)?.etiqueta ?? valor
}
