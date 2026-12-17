import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_URL, ID_ADMIN } from '../config.js'
import { dinero, formatearFecha } from '../utils.js'

const FILTROS = [
  ['todas', 'Todas'],
  ['Pendiente', 'Pendientes'],
  ['Pagada', 'Pagadas'],
]

function Ventas() {
  const [ventas, setVentas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [recarga, setRecarga] = useState(0)
  const [filtro, setFiltro] = useState('todas')
  const [confirmando, setConfirmando] = useState(null) // idVenta esperando confirmación
  const [pagando, setPagando] = useState(null) // idVenta en proceso
  const [aviso, setAviso] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/admin/${ID_ADMIN}/ventas`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setVentas)
      .catch(() => setAviso({ tipo: 'danger', texto: 'No se pudo cargar las ventas.' }))
      .finally(() => setCargando(false))
  }, [recarga])

  const pendientes = ventas.filter((v) => v.estado === 'Pendiente')
  const porCobrar = pendientes.reduce((suma, v) => suma + Number(v.importe), 0)
  const visibles = filtro === 'todas' ? ventas : ventas.filter((v) => v.estado === filtro)

  async function pagar(venta) {
    setPagando(venta.idVenta)
    setAviso(null)
    try {
      const res = await fetch(`${API_URL}/ventas/${venta.idVenta}/pagos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idUsuario: ID_ADMIN }),
      })
      const datos = await res.json()
      if (res.ok) {
        setAviso({ tipo: 'success', texto: `Pago de la venta #${venta.idVenta} registrado.` })
      } else {
        setAviso({ tipo: 'danger', texto: datos.message ?? 'Error al registrar el pago.' })
      }
      setRecarga((n) => n + 1)
    } catch {
      setAviso({ tipo: 'danger', texto: 'No se pudo conectar con el servidor.' })
    } finally {
      setPagando(null)
      setConfirmando(null)
    }
  }

  return (
    <section className="w-100" style={{ maxWidth: 1100 }}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 className="h3 mb-0">Ventas</h2>
        <div className="d-flex gap-2">
          <Link to="/venta" className="btn btn-success btn-sm">Registrar venta</Link>
          <Link to="/" className="btn btn-outline-dark btn-sm">Volver al inicio</Link>
        </div>
      </div>

      {aviso && (
        <div className={`alert alert-${aviso.tipo}`} role="alert">
          {aviso.texto}
        </div>
      )}

      <div className="alert alert-secondary d-flex flex-wrap justify-content-between mb-3">
        <span>
          {pendientes.length} {pendientes.length === 1 ? 'venta pendiente' : 'ventas pendientes'}
        </span>
        <strong>Por cobrar: {dinero(porCobrar)}</strong>
      </div>

      <div className="btn-group mb-3" role="group" aria-label="Filtrar ventas">
        {FILTROS.map(([valor, etiqueta]) => (
          <button
            key={valor}
            type="button"
            className={`btn btn-sm ${filtro === valor ? 'btn-dark' : 'btn-outline-dark'}`}
            onClick={() => setFiltro(valor)}
          >
            {etiqueta}
          </button>
        ))}
      </div>

      <div className="card shadow-sm">
        <div className="card-body p-4">
          {cargando ? (
            <p className="text-secondary mb-0">Cargando…</p>
          ) : visibles.length === 0 ? (
            <p className="text-secondary mb-0">No hay ventas para mostrar.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped align-middle mb-0">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Fecha</th>
                    <th>Vendedor</th>
                    <th className="text-end">Importe</th>
                    <th>Entrega</th>
                    <th>Estado</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((v) => (
                    <tr key={v.idVenta}>
                      <td>{v.idVenta}</td>
                      <td>{formatearFecha(v.fecha)}</td>
                      <td>{v.vendedor}</td>
                      <td className="text-end">{dinero(v.importe)}</td>
                      <td>
                        {v.fecha_entrega || v.direccion ? (
                          <>
                            <div>{formatearFecha(v.fecha_entrega)}</div>
                            <div className="small text-secondary">{v.direccion}</div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            v.estado === 'Pagada' ? 'text-bg-success' : 'text-bg-warning'
                          }`}
                        >
                          {v.estado}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        {v.estado !== 'Pendiente' ? null : confirmando === v.idVenta ? (
                          <>
                            <span className="me-2 small">¿Confirmar pago?</span>
                            <button
                              type="button"
                              className="btn btn-success btn-sm me-1"
                              disabled={pagando === v.idVenta}
                              onClick={() => pagar(v)}
                            >
                              {pagando === v.idVenta ? 'Guardando…' : 'Sí'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              disabled={pagando === v.idVenta}
                              onClick={() => setConfirmando(null)}
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline-success btn-sm"
                            onClick={() => setConfirmando(v.idVenta)}
                          >
                            Registrar pago
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default Ventas
