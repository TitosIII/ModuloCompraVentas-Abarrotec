import { useState } from 'react'
import { Link } from 'react-router-dom'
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
          className="btn btn-success btn-lg w-100 h-100 text-start p-4 shadow-sm"
        >
          <span className="d-block fs-3 fw-bold">Registrar Venta</span>
          <span className="d-block fs-6 fw-normal mt-2">
            Vende productos del inventario y descuenta las existencias.
          </span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/compra"
          className="btn btn-warning btn-lg w-100 h-100 text-start p-4 shadow-sm"
        >
          <span className="d-block fs-3 fw-bold">Registrar Compra</span>
          <span className="d-block fs-6 fw-normal mt-2">
            Repón inventario con un proveedor y suma las existencias.
          </span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/productos"
          className="btn btn-outline-dark btn-lg w-100 h-100 text-start p-4"
        >
          <span className="d-block fs-3 fw-bold">Registrar Producto</span>
          <span className="d-block fs-6 fw-normal mt-2">
            Da de alta un producto de alguno de tus proveedores.
          </span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/proveedores"
          className="btn btn-outline-dark btn-lg w-100 h-100 text-start p-4"
        >
          <span className="d-block fs-3 fw-bold">Proveedores</span>
          <span className="d-block fs-6 fw-normal mt-2">
            Registra y consulta los proveedores de tu negocio.
          </span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/ventas"
          className="btn btn-outline-success btn-lg w-100 h-100 text-start p-4"
        >
          <span className="d-block fs-3 fw-bold">Ventas</span>
          <span className="d-block fs-6 fw-normal mt-2">
            Consulta tus ventas y registra su pago.
          </span>
        </Link>
      </div>

      <div className="col-12 col-md-6">
        <Link
          to="/compras"
          className="btn btn-outline-warning btn-lg w-100 h-100 text-start p-4"
        >
          <span className="d-block fs-3 fw-bold">Compras</span>
          <span className="d-block fs-6 fw-normal mt-2">
            Consulta tus compras y registra su pago.
          </span>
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
