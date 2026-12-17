export const dinero = (n) =>
  Number(n).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })

// Recibe "YYYY-MM-DD" (o un ISO completo) y devuelve "DD/MM/YYYY"
export const formatearFecha = (valor) =>
  valor ? String(valor).slice(0, 10).split('-').reverse().join('/') : '—'
