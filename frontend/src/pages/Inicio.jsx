import { Link } from 'react-router-dom'
import { useState } from 'react'
import { API_URL, ID_ADMIN } from '../config.js'

function Inicio() {

  const [descargando, setDescargando] = useState(false)
  const [error, setError] = useState(null)

  async function descargarReporte() {
    setDescargando(true)
    setError(null)
    try {
      const res = await fetch(`${API_URL}/admin/${ID_ADMIN}/reporte`)
      if (!res.ok) {
        const datos = await res.json().catch(() => ({}))
        throw new Error(datos.message ?? 'No se pudo generar el reporte.')
      }
      const archivo = await res.blob()
      const url = URL.createObjectURL(archivo)
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = `reporte-${new Date().toLocaleDateString('en-CA')}.pdf`
      enlace.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(
        err instanceof TypeError ? 'No se pudo conectar con el servidor.' : err.message
      )
    } finally {
      setDescargando(false)
    }
  }

  return (
    <nav
      className="row g-3 w-100 justify-content-center"
      style={{ maxWidth: 760 }}
      aria-label="Acciones principales"
    >
      <div className="col-12 col-md-6">
        <Link
          to="/venta"
          className="btn btn-warning btn-lg w-100 h-100 text-start p-4 shadow-sm"
        >
          <span className="d-block fs-3 fw-bold">Registrar Venta</span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/compra"
          className="btn btn-warning btn-lg w-100 h-100 text-start p-4 shadow-sm"
        >
          <span className="d-block fs-3 fw-bold">Registrar Compra</span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/Proveedores"
          className="btn btn-warning btn-lg w-100 h-100 text-start p-4 shadow-sm"
        >
          <span className="d-block fs-3 fw-bold">Registrar proveedor.</span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/productos"
          className="btn btn-warning btn-lg w-100 h-100 text-start p-4 shadow-sm"
        >
          <span className="d-block fs-3 fw-bold">Registrar Producto.</span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/ventas"
          className="btn btn-warning btn-lg w-100 h-100 text-start p-4 shadow-sm"
        >
          <span className="d-block fs-3 fw-bold">Registrar Pago de Venta.</span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/compras"
          className="btn btn-warning btn-lg w-100 h-100 text-start p-4 shadow-sm"
        >
          <span className="d-block fs-3 fw-bold">Registrar Pago de Compra.</span>
        </Link>
      </div>
      <div className="col-12">
        <button
          type="button"
          className="btn btn-dark btn-lg w-100 text-start p-4"
          onClick={descargarReporte}
          disabled={descargando}
        >
          <span className="d-block fs-3 fw-bold">
            {descargando ? 'Generando reporte…' : 'Descargar reporte'}
          </span>
          <span className="d-block fs-6 fw-normal mt-2">
            PDF con productos más vendidos, ganancias, ventas y gastos totales.
          </span>
        </button>
        {error && (
          <div className="alert alert-danger mt-3 mb-0" role="alert">
            {error}
          </div>
        )}
      </div>
    </nav>
  )
}

export default Inicio
