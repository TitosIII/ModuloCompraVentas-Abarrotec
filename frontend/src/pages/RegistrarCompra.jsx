import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_URL, UPLOADS_URL, ID_ADMIN } from '../config.js'

const dinero = (n) =>
  Number(n).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })

function RegistrarCompra() {
  const [proveedores, setProveedores] = useState([])
  const [idProveedor, setIdProveedor] = useState('')
  const [productos, setProductos] = useState([])
  const [recarga, setRecarga] = useState(0)
  const [carrito, setCarrito] = useState([]) // [{ idProducto, cantidad }]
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

  const productosVisibles = idProveedor ? productos : []

  const porId = useMemo(
    () => new Map(productosVisibles.map((p) => [p.idProducto, p])),
    [productosVisibles]
  )

  const lineas = carrito
    .map(({ idProducto, cantidad }) => ({ producto: porId.get(idProducto), cantidad }))
    .filter((l) => l.producto)

  const total = lineas.reduce(
    (suma, l) => suma + l.producto.price_provideer * l.cantidad,
    0
  )

  function elegirProveedor(e) {
    setIdProveedor(e.target.value)
    setCarrito([]) // los productos de la compra deben ser de un solo proveedor
    setAviso(null)
  }

  function agregar(p) {
    setCarrito((actual) => {
      const linea = actual.find((l) => l.idProducto === p.idProducto)
      if (!linea) return [...actual, { idProducto: p.idProducto, cantidad: 1 }]
      return actual.map((l) =>
        l.idProducto === p.idProducto ? { ...l, cantidad: l.cantidad + 1 } : l
      )
    })
  }

  function cambiarCantidad(id, valor) {
    const n = Math.max(1, Math.min(Math.floor(Number(valor)) || 1, 100000))
    setCarrito((actual) =>
      actual.map((l) => (l.idProducto === id ? { ...l, cantidad: n } : l))
    )
  }

  const quitar = (id) =>
    setCarrito((actual) => actual.filter((l) => l.idProducto !== id))

  async function enviar(e) {
    e.preventDefault()
    if (lineas.length === 0) return
    setEnviando(true)
    setAviso(null)
    try {
      const res = await fetch(`${API_URL}/compras`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idAdmin: ID_ADMIN,
          idProveedor: Number(idProveedor),
          items: lineas.map((l) => ({
            idProducto: l.producto.idProducto,
            cantidad: l.cantidad,
          })),
        }),
      })
      const datos = await res.json()
      if (!res.ok) {
        setAviso({ tipo: 'danger', texto: datos.message ?? 'Error al registrar la compra.' })
      } else {
        setAviso({
          tipo: 'success',
          texto: `Compra #${datos.idCompra} registrada por ${dinero(datos.importe)} (${datos.estado}). Las existencias ya se actualizaron.`,
        })
        setCarrito([])
        setRecarga((n) => n + 1) // refresca existencias
      }
    } catch {
      setAviso({ tipo: 'danger', texto: 'No se pudo conectar con el servidor.' })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="w-100" style={{ maxWidth: 1100 }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h3 mb-0">Registrar compra</h2>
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
        <>
          <div className="card shadow-sm mb-4">
            <div className="card-body p-4">
              <label htmlFor="idProveedor" className="form-label">Proveedor</label>
              <select
                id="idProveedor" className="form-select"
                value={idProveedor} onChange={elegirProveedor}
              >
                <option value="">Selecciona un proveedor…</option>
                {proveedores.map((p) => (
                  <option key={p.idProveedor} value={p.idProveedor}>
                    {p.empresa} — {p.sede}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {idProveedor && (
            <div className="row g-4">
              {/* Productos del proveedor */}
              <div className="col-12 col-lg-7">
                <div className="card shadow-sm">
                  <div className="card-body p-4">
                    <h3 className="h5 mb-3">Productos del proveedor</h3>
                    {productosVisibles.length === 0 ? (
                      <p className="text-secondary mb-0">
                        Este proveedor aún no tiene productos.{' '}
                        <Link to="/productos">Registrar un producto</Link>
                      </p>
                    ) : (
                      <div className="table-responsive">
                        <table className="table align-middle mb-0">
                          <thead>
                            <tr>
                              <th></th>
                              <th>Producto</th>
                              <th>Costo</th>
                              <th>Existencias</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {productosVisibles.map((p) => {
                              const bajo = p.minimo != null && p.existencias <= p.minimo
                              return (
                                <tr key={p.idProducto}>
                                  <td style={{ width: 56 }}>
                                    {p.imagen && (
                                      <img
                                        src={`${UPLOADS_URL}/${p.imagen}`}
                                        alt=""
                                        className="img-thumbnail"
                                        style={{ width: 44, height: 44, objectFit: 'cover' }}
                                      />
                                    )}
                                  </td>
                                  <td className="fw-semibold">{p.productName}</td>
                                  <td>{dinero(p.price_provideer)}</td>
                                  <td>
                                    <span
                                      className={`badge ${
                                        bajo ? 'text-bg-warning' : 'text-bg-secondary'
                                      }`}
                                    >
                                      {p.existencias}
                                    </span>
                                    {bajo && <span className="small text-secondary ms-2">bajo</span>}
                                  </td>
                                  <td className="text-end">
                                    <button
                                      type="button"
                                      className="btn btn-warning btn-sm"
                                      onClick={() => agregar(p)}
                                    >
                                      Agregar
                                    </button>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Detalle de la compra */}
              <div className="col-12 col-lg-5">
                <form className="card shadow-sm" onSubmit={enviar}>
                  <div className="card-body p-4">
                    <h3 className="h5 mb-3">Detalle de la compra</h3>

                    {lineas.length === 0 ? (
                      <p className="text-secondary">Agrega productos para comenzar.</p>
                    ) : (
                      <div className="table-responsive mb-3">
                        <table className="table align-middle mb-0">
                          <thead>
                            <tr>
                              <th>Producto</th>
                              <th style={{ width: 90 }}>Cant.</th>
                              <th className="text-end">Subtotal</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {lineas.map(({ producto: p, cantidad }) => (
                              <tr key={p.idProducto}>
                                <td>{p.productName}</td>
                                <td>
                                  <input
                                    type="number"
                                    className="form-control form-control-sm"
                                    aria-label={`Cantidad de ${p.productName}`}
                                    min="1"
                                    value={cantidad}
                                    onChange={(e) => cambiarCantidad(p.idProducto, e.target.value)}
                                  />
                                </td>
                                <td className="text-end">
                                  {dinero(p.price_provideer * cantidad)}
                                </td>
                                <td className="text-end">
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger btn-sm"
                                    aria-label={`Quitar ${p.productName}`}
                                    onClick={() => quitar(p.idProducto)}
                                  >
                                    ✕
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr>
                              <th colSpan={2}>Total</th>
                              <th className="text-end">{dinero(total)}</th>
                              <th></th>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="btn btn-primary w-100"
                      disabled={lineas.length === 0 || enviando}
                    >
                      {enviando ? 'Registrando…' : 'Registrar compra'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default RegistrarCompra
