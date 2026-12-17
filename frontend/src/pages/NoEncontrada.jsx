import { Link } from 'react-router-dom'

function NoEncontrada() {
  return (
    <section className="card shadow-sm w-100" style={{ maxWidth: 520 }}>
      <div className="card-body p-4">
        <h2 className="card-title h4">Página no encontrada</h2>
        <p className="card-text text-secondary">
          La dirección que abriste no existe en este módulo.
        </p>
        <Link to="/" className="btn btn-outline-dark">
          Volver al inicio
        </Link>
      </div>
    </section>
  )
}

export default NoEncontrada
