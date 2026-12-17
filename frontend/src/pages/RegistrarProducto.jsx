import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_URL, UPLOADS_URL, ID_ADMIN } from '../config.js'

const FORM_VACIO = {
  productName: '',
  price_provideer: '',
  price_consumer: '',
  existencias: '',
  minimo: '',
}

function RegistrarProducto() {
  const [proveedores, setProveedores] = useState([])
  const [idProveedor, setIdProveedor] = useState('')
  const [form, setForm] = useState(FORM_VACIO)
  const [archivo, setArchivo] = useState(null)
  const [claveArchivo, setClaveArchivo] = useState(0) // reinicia el input de archivo
  const [productos, setProductos] = useState([])
  const [recarga, setRecarga] = useState(0)
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    fetch(`${API_URL}/admin/${ID_ADMIN}/proveedores`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setProveedores)
      .catch(() =>
        setAviso({ tipo: 'danger', texto: 'No se pudo cargar la lista de proveedores.' })
      )
  }, [])

  useEffect(() => {
    if (!idProveedor) return
    fetch(`${API_URL}/proveedores/${idProveedor}/productos`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setProductos)
      .catch(() =>
        setAviso({ tipo: 'danger', texto: 'No se pudo cargar los productos del proveedor.' })
      )
  }, [idProveedor, recarga])

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    setAviso(null)

    const datos = new FormData()
    datos.append('idAdmin', ID_ADMIN)
    datos.append('idProveedor', idProveedor)
    for (const [campo, valor] of Object.entries(form)) datos.append(campo, valor)
    if (archivo) datos.append('imagen', archivo)

    try {
      // Sin cabecera Content-Type: el navegador agrega el boundary del multipart
      const res = await fetch(`${API_URL}/productos`, { method: 'POST', body: datos })
      const respuesta = await res.json()
      if (!res.ok) {
        setAviso({ tipo: 'danger', texto: respuesta.message ?? 'Error al registrar.' })
      } else {
        setAviso({ tipo: 'success', texto: `Producto "${respuesta.productName}" registrado.` })
        setForm(FORM_VACIO)
        setArchivo(null)
        setClaveArchivo((n) => n + 1)
        setRecarga((n) => n + 1)
      }
    } catch {
      setAviso({ tipo: 'danger', texto: 'No se pudo conectar con el servidor.' })
    } finally {
      setEnviando(false)
    }
  }

  const productosVisibles = idProveedor ? productos : []

  return (
    <section className="w-100" style={{ maxWidth: 900 }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h3 mb-0">Registrar producto</h2>
        <Link to="/" className="btn btn-outline-dark btn-sm">
          Volver al inicio
        </Link>
      </div>

      {aviso && (
        <div className={`alert alert-${aviso.tipo}`} role="alert">
          {aviso.texto}
        </div>
      )}

      {proveedores.length === 0 ? (
        <div className="alert alert-warning">
          Primero necesitas registrar un proveedor.{' '}
          <Link to="/proveedores">Ir a Proveedores</Link>
        </div>
      ) : (
        <form className="card shadow-sm mb-4" onSubmit={enviar}>
          <div className="card-body p-4">
            <div className="row g-3">
              <div className="col-12">
                <label htmlFor="idProveedor" className="form-label">Proveedor</label>
                <select
                  id="idProveedor" className="form-select" required
                  value={idProveedor}
                  onChange={(e) => setIdProveedor(e.target.value)}
                >
                  <option value="">Selecciona un proveedor…</option>
                  {proveedores.map((p) => (
                    <option key={p.idProveedor} value={p.idProveedor}>
                      {p.empresa} — {p.sede}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-6">
                <label htmlFor="productName" className="form-label">Nombre del producto</label>
                <input
                  id="productName" name="productName" className="form-control"
                  value={form.productName} onChange={cambiar}
                  maxLength={15} required
                />
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="imagen" className="form-label">Imagen (opcional)</label>
                <input
                  key={claveArchivo}
                  id="imagen" type="file" className="form-control"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setArchivo(e.target.files[0] ?? null)}
                />
                <div className="form-text">JPG, PNG o WebP, máximo 2 MB.</div>
              </div>

              <div className="col-6 col-md-3">
                <label htmlFor="price_provideer" className="form-label">Precio proveedor</label>
                <input
                  id="price_provideer" name="price_provideer" type="number"
                  min="0" step="0.01" className="form-control"
                  value={form.price_provideer} onChange={cambiar} required
                />
              </div>
              <div className="col-6 col-md-3">
                <label htmlFor="price_consumer" className="form-label">Precio público</label>
                <input
                  id="price_consumer" name="price_consumer" type="number"
                  min="0" step="0.01" className="form-control"
                  value={form.price_consumer} onChange={cambiar} required
                />
              </div>
              <div className="col-6 col-md-3">
                <label htmlFor="existencias" className="form-label">Existencias</label>
                <input
                  id="existencias" name="existencias" type="number"
                  min="0" step="1" className="form-control"
                  value={form.existencias} onChange={cambiar} required
                />
              </div>
              <div className="col-6 col-md-3">
                <label htmlFor="minimo" className="form-label">Mínimo (opcional)</label>
                <input
                  id="minimo" name="minimo" type="number"
                  min="0" step="1" className="form-control"
                  value={form.minimo} onChange={cambiar}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary mt-4" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Registrar producto'}
            </button>
          </div>
        </form>
      )}

      {idProveedor && (
        <div className="card shadow-sm">
          <div className="card-body p-4">
            <h3 className="h5 mb-3">Productos de este proveedor</h3>
            {productosVisibles.length === 0 ? (
              <p className="text-secondary mb-0">Este proveedor aún no tiene productos.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Imagen</th>
                      <th>Producto</th>
                      <th>P. proveedor</th>
                      <th>P. público</th>
                      <th>Existencias</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productosVisibles.map((p) => (
                      <tr key={p.idProducto}>
                        <td style={{ width: 72 }}>
                          {p.imagen ? (
                            <img
                              src={`${UPLOADS_URL}/${p.imagen}`}
                              alt={p.productName}
                              className="img-thumbnail"
                              style={{ width: 56, height: 56, objectFit: 'cover' }}
                            />
                          ) : (
                            <span className="text-secondary small">Sin imagen</span>
                          )}
                        </td>
                        <td>{p.productName}</td>
                        <td>${Number(p.price_provideer).toFixed(2)}</td>
                        <td>${Number(p.price_consumer).toFixed(2)}</td>
                        <td>{p.existencias}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default RegistrarProducto
