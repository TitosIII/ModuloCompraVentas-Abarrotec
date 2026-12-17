import { Link } from 'react-router-dom'

function Inicio() {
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
    </nav>
  )
}

export default Inicio
