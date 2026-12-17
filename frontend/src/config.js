export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'

// Las imágenes de productos las sirve el backend en /uploads
export const UPLOADS_URL = API_URL.replace(/\/api$/, '') + '/uploads'

// Temporal: mientras no haya login, el administrador activo es fijo.
// Debe ser un idAdmin que exista en la tabla Administrador.
export const ID_ADMIN = 1
