import { Routes, Route } from 'react-router-dom'
import Inicio from './pages/Inicio.jsx'
import RegistrarVenta from './pages/RegistrarVenta.jsx'
import RegistrarCompra from './pages/RegistrarCompra.jsx'
import Proveedores from './pages/Proveedores.jsx'
import Ventas from './pages/Ventas.jsx'
import Compras from './pages/Compras.jsx'
import RegistrarProducto from './pages/RegistrarProducto.jsx'
import NoEncontrada from './pages/NoEncontrada.jsx'

function App() {
  return (
    <main className="container min-vh-100 d-flex flex-column justify-content-center align-items-center py-5">
      <header className="text-center mb-5">
        <h1 className="display-3 fw-bold mb-1">Abarrotec</h1>
        <p className="lead text-secondary mb-0">Módulo de compras y ventas</p>
      </header>

      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/venta" element={<RegistrarVenta />} />
        <Route path="/compra" element={<RegistrarCompra />} />
        <Route path="/ventas" element={<Ventas />} />
        <Route path="/compras" element={<Compras />} />
        <Route path="/proveedores" element={<Proveedores />} />
        <Route path="/productos" element={<RegistrarProducto />} />
        <Route path="*" element={<NoEncontrada />} />
      </Routes>
    </main>
  )
}

export default App
