import { Link } from 'react-router-dom'

function RegistrarCompra() {
  return (
    <section className="card shadow-sm w-100" style={{ maxWidth: 520 }}>
      <div className="card-body p-4">
        <h2 className="card-title h4">Registrar Compra</h2>
        <p className="card-text text-secondary">
          El formulario de esta sección aún no está listo.
        </p>
        <Link to="/" className="btn btn-outline-dark">
          Volver al inicio
        </Link>
      </div>
    </section>
  )
}

export default RegistrarCompra
