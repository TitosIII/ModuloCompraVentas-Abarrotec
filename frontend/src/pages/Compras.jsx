import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_URL, ID_ADMIN } from '../config.js'
import { dinero, formatearFecha } from '../utils.js'

const FILTROS = [
  ['todas', 'Todas'],
  ['Pendiente', 'Pendientes'],
  ['Pagada', 'Pagadas'],
]

// La columna se llama "exporte" en bd.sql (typo de "importe")
const importeDe = (c) => c.exporte ?? c.importe

function Compras() {
  const [compras, setCompras] = useState([])
  const [cargando, setCargando] = useState(true)
  const [recarga, setRecarga] = useState(0)
  const [filtro, setFiltro] = useState('todas')
  const [confirmando, setConfirmando] = useState(null) // idCompra esperando confirmación
  const [pagando, setPagando] = useState(null) // idCompra en proceso
  const [aviso, setAviso] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/admin/${ID_ADMIN}/compras`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setCompras)
      .catch(() => setAviso({ tipo: 'danger', texto: 'No se pudo cargar las compras.' }))
      .finally(() => setCargando(false))
  }, [recarga])

  const pendientes = compras.filter((c) => c.estado === 'Pendiente')
  const porPagar = pendientes.reduce((suma, c) => suma + Number(importeDe(c)), 0)
  const visibles = filtro === 'todas' ? compras : compras.filter((c) => c.estado === filtro)

  async function pagar(compra) {
    setPagando(compra.idCompra)
    setAviso(null)
    try {
      const res = await fetch(`${API_URL}/compras/${compra.idCompra}/pagos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idUsuario: ID_ADMIN }),
      })
      const datos = await res.json()
      if (res.ok) {
        setAviso({ tipo: 'success', texto: `Pago de la compra #${compra.idCompra} registrado.` })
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
        <h2 className="h3 mb-0">Compras</h2>
        <div className="d-flex gap-2">
          <Link to="/compra" className="btn btn-warning btn-sm">Registrar compra</Link>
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
          {pendientes.length} {pendientes.length === 1 ? 'compra pendiente' : 'compras pendientes'}
        </span>
        <strong>Por pagar: {dinero(porPagar)}</strong>
      </div>

      <div className="btn-group mb-3" role="group" aria-label="Filtrar compras">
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
            <p className="text-secondary mb-0">No hay compras para mostrar.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped align-middle mb-0">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Fecha</th>
                    <th>Proveedor</th>
                    <th className="text-end">Importe</th>
                    <th>Estado</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((c) => (
                    <tr key={c.idCompra}>
                      <td>{c.idCompra}</td>
                      <td>{formatearFecha(c.fecha)}</td>
                      <td>{c.empresa}</td>
                      <td className="text-end">{dinero(importeDe(c))}</td>
                      <td>
                        <span
                          className={`badge ${
                            c.estado === 'Pagada' ? 'text-bg-success' : 'text-bg-warning'
                          }`}
                        >
                          {c.estado}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        {c.estado !== 'Pendiente' ? null : confirmando === c.idCompra ? (
                          <>
                            <span className="me-2 small">¿Confirmar pago?</span>
                            <button
                              type="button"
                              className="btn btn-success btn-sm me-1"
                              disabled={pagando === c.idCompra}
                              onClick={() => pagar(c)}
                            >
                              {pagando === c.idCompra ? 'Guardando…' : 'Sí'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              disabled={pagando === c.idCompra}
                              onClick={() => setConfirmando(null)}
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline-warning btn-sm"
                            onClick={() => setConfirmando(c.idCompra)}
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

export default Compras
