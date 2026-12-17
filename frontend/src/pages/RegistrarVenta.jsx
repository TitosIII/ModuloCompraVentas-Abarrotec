import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_URL, UPLOADS_URL, ID_ADMIN } from '../config.js'

const dinero = (n) =>
  Number(n).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })

function RegistrarVenta() {
  const [productos, setProductos] = useState([])
  const [recarga, setRecarga] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [carrito, setCarrito] = useState([]) // [{ idProducto, cantidad }]
  const [direccion, setDireccion] = useState('')
  const [fechaEntrega, setFechaEntrega] = useState('')
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    fetch(`${API_URL}/admin/${ID_ADMIN}/productos`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setProductos)
      .catch(() =>
        setAviso({ tipo: 'danger', texto: 'No se pudo cargar el inventario.' })
      )
  }, [recarga])

  const porId = useMemo(
    () => new Map(productos.map((p) => [p.idProducto, p])),
    [productos]
  )

  const lineas = carrito
    .map(({ idProducto, cantidad }) => ({ producto: porId.get(idProducto), cantidad }))
    .filter((l) => l.producto)

  const total = lineas.reduce(
    (suma, l) => suma + l.producto.price_consumer * l.cantidad,
    0
  )

  const texto = busqueda.trim().toLowerCase()
  const visibles = productos.filter(
    (p) =>
      p.productName.toLowerCase().includes(texto) ||
      (p.empresa ?? '').toLowerCase().includes(texto)
  )

  const cantidadEnCarrito = (id) =>
    carrito.find((l) => l.idProducto === id)?.cantidad ?? 0

  function agregar(p) {
    setCarrito((actual) => {
      const linea = actual.find((l) => l.idProducto === p.idProducto)
      if (!linea) return [...actual, { idProducto: p.idProducto, cantidad: 1 }]
      return actual.map((l) =>
        l.idProducto === p.idProducto
          ? { ...l, cantidad: Math.min(l.cantidad + 1, p.existencias) }
          : l
      )
    })
  }

  function cambiarCantidad(p, valor) {
    const n = Math.max(1, Math.min(Math.floor(Number(valor)) || 1, p.existencias))
    setCarrito((actual) =>
      actual.map((l) => (l.idProducto === p.idProducto ? { ...l, cantidad: n } : l))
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
      const res = await fetch(`${API_URL}/ventas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idUsuario: ID_ADMIN, // el usuario que registra la venta
          direccion: direccion.trim() || null,
          fecha_entrega: fechaEntrega || null,
          items: lineas.map((l) => ({
            idProducto: l.producto.idProducto,
            cantidad: l.cantidad,
          })),
        }),
      })
      const datos = await res.json()
      if (!res.ok) {
        setAviso({ tipo: 'danger', texto: datos.message ?? 'Error al registrar la venta.' })
      } else {
        setAviso({
          tipo: 'success',
          texto: `Venta #${datos.idVenta} registrada por ${dinero(datos.importe)} (${datos.estado}).`,
        })
        setCarrito([])
        setDireccion('')
        setFechaEntrega('')
        setRecarga((n) => n + 1) // refresca existencias
      }
    } catch {
      setAviso({ tipo: 'danger', texto: 'No se pudo conectar con el servidor.' })
    } finally {
      setEnviando(false)
    }
  }

  const hoy = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD en hora local

  return (
    <section className="w-100" style={{ maxWidth: 1100 }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h3 mb-0">Registrar venta</h2>
        <Link to="/" className="btn btn-outline-dark btn-sm">
          Volver al inicio
        </Link>
      </div>

      {aviso && (
        <div className={`alert alert-${aviso.tipo}`} role="alert">
          {aviso.texto}
        </div>
      )}

      <div className="row g-4">
        {/* Inventario */}
        <div className="col-12 col-lg-7">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Productos</h3>
              <input
                type="search"
                className="form-control mb-3"
                placeholder="Buscar por producto o proveedor…"
                aria-label="Buscar producto"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />

              {visibles.length === 0 ? (
                <p className="text-secondary mb-0">
                  {productos.length === 0
                    ? 'No hay productos registrados.'
                    : 'Ningún producto coincide con la búsqueda.'}
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr>
                        <th></th>
                        <th>Producto</th>
                        <th>Precio</th>
                        <th>Existencias</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibles.map((p) => {
                        const agotado = p.existencias === 0
                        const enMaximo = cantidadEnCarrito(p.idProducto) >= p.existencias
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
                            <td>
                              <div className="fw-semibold">{p.productName}</div>
                              <div className="small text-secondary">{p.empresa}</div>
                            </td>
                            <td>{dinero(p.price_consumer)}</td>
                            <td>
                              <span
                                className={`badge ${
                                  agotado ? 'text-bg-danger' : bajo ? 'text-bg-warning' : 'text-bg-secondary'
                                }`}
                              >
                                {agotado ? 'Agotado' : p.existencias}
                              </span>
                            </td>
                            <td className="text-end">
                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                disabled={agotado || enMaximo}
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

        {/* Carrito */}
        <div className="col-12 col-lg-5">
          <form className="card shadow-sm" onSubmit={enviar}>
            <div className="card-body p-4">
              <h3 className="h5 mb-3">Detalle de la venta</h3>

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
                              max={p.existencias}
                              value={cantidad}
                              onChange={(e) => cambiarCantidad(p, e.target.value)}
                            />
                          </td>
                          <td className="text-end">{dinero(p.price_consumer * cantidad)}</td>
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

              <div className="mb-3">
                <label htmlFor="direccion" className="form-label">Dirección de entrega (opcional)</label>
                <input
                  id="direccion" className="form-control"
                  value={direccion} onChange={(e) => setDireccion(e.target.value)}
                  maxLength={15}
                />
              </div>
              <div className="mb-4">
                <label htmlFor="fechaEntrega" className="form-label">Fecha de entrega (opcional)</label>
                <input
                  id="fechaEntrega" type="date" className="form-control"
                  min={hoy}
                  value={fechaEntrega} onChange={(e) => setFechaEntrega(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100"
                disabled={lineas.length === 0 || enviando}
              >
                {enviando ? 'Registrando…' : 'Registrar venta'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}

export default RegistrarVenta
