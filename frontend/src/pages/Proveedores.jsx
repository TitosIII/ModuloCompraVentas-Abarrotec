import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_URL, ID_ADMIN } from '../config.js'

const FORM_VACIO = { empresa: '', telefono: '', sede: '', email: '' }

function Proveedores() {
  const [form, setForm] = useState(FORM_VACIO)
  const [proveedores, setProveedores] = useState([])
  const [recarga, setRecarga] = useState(0)
  const [aviso, setAviso] = useState(null) // { tipo: 'success' | 'danger', texto }
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    fetch(`${API_URL}/admin/${ID_ADMIN}/proveedores`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setProveedores)
      .catch(() =>
        setAviso({ tipo: 'danger', texto: 'No se pudo cargar la lista de proveedores.' })
      )
  }, [recarga])

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    setAviso(null)
    try {
      const res = await fetch(`${API_URL}/proveedores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idAdmin: ID_ADMIN, ...form }),
      })
      const datos = await res.json()
      if (!res.ok) {
        setAviso({ tipo: 'danger', texto: datos.message ?? 'Error al registrar.' })
      } else {
        setAviso({ tipo: 'success', texto: `Proveedor "${datos.empresa}" registrado.` })
        setForm(FORM_VACIO)
        setRecarga((n) => n + 1)
      }
    } catch {
      setAviso({ tipo: 'danger', texto: 'No se pudo conectar con el servidor.' })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="w-100" style={{ maxWidth: 900 }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h3 mb-0">Proveedores</h2>
        <Link to="/" className="btn btn-outline-dark btn-sm">
          Volver al inicio
        </Link>
      </div>

      {aviso && (
        <div className={`alert alert-${aviso.tipo}`} role="alert">
          {aviso.texto}
        </div>
      )}

      <form className="card shadow-sm mb-4" onSubmit={enviar}>
        <div className="card-body p-4">
          <h3 className="h5 mb-3">Registrar proveedor</h3>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label htmlFor="empresa" className="form-label">Empresa</label>
              <input
                id="empresa" name="empresa" className="form-control"
                value={form.empresa} onChange={cambiar}
                maxLength={30} required
              />
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="sede" className="form-label">Sede</label>
              <input
                id="sede" name="sede" className="form-control"
                value={form.sede} onChange={cambiar}
                maxLength={20} required
              />
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="telefono" className="form-label">Teléfono (10 dígitos)</label>
              <input
                id="telefono" name="telefono" className="form-control"
                value={form.telefono} onChange={cambiar}
                inputMode="numeric" pattern="\d{10}" maxLength={10} required
              />
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="email" className="form-label">Correo electrónico</label>
              <input
                id="email" name="email" type="email" className="form-control"
                value={form.email} onChange={cambiar}
                maxLength={30} required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary mt-4" disabled={enviando}>
            {enviando ? 'Guardando…' : 'Registrar proveedor'}
          </button>
        </div>
      </form>

      <div className="card shadow-sm">
        <div className="card-body p-4">
          <h3 className="h5 mb-3">Mis proveedores</h3>
          {proveedores.length === 0 ? (
            <p className="text-secondary mb-0">Aún no hay proveedores registrados.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped align-middle mb-0">
                <thead>
                  <tr>
                    <th>Empresa</th>
                    <th>Sede</th>
                    <th>Teléfono</th>
                    <th>Correo</th>
                  </tr>
                </thead>
                <tbody>
                  {proveedores.map((p) => (
                    <tr key={p.idProveedor}>
                      <td>{p.empresa}</td>
                      <td>{p.sede}</td>
                      <td>{p.telefono}</td>
                      <td>{p.email}</td>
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

export default Proveedores
