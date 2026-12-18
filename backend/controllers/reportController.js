import puppeteer from "puppeteer";
import { db } from "../db.js"; // ajusta la ruta si tu db.js está en otro lugar

const ESTADO_PAGADA = "Pagada";
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

// Wraps async handlers so errors return a 500 instead of crashing
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
};

const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

const redondear = (n) => Math.round(n * 100) / 100;

const dinero = (n) =>
  Number(n).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );

/* ------------------------------ FILTROS ------------------------------ */

// query: ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD&soloPagadas=true
function leerFiltros(query) {
  const { desde, hasta } = query;
  for (const [nombre, valor] of [["desde", desde], ["hasta", hasta]]) {
    if (valor !== undefined && !FECHA_ISO.test(valor))
      throw httpError(400, `${nombre} must have the format YYYY-MM-DD`);
  }
  if (desde && hasta && desde > hasta)
    throw httpError(400, "desde must not be after hasta");
  return { desde, hasta, soloPagadas: query.soloPagadas === "true" };
}

// Builds the extra WHERE conditions for a table alias (v = Venta, c = Compra)
function condiciones(alias, { desde, hasta, soloPagadas }) {
  let sql = "";
  const params = [];
  if (desde) { sql += ` AND ${alias}.fecha >= ?`; params.push(desde); }
  if (hasta) { sql += ` AND ${alias}.fecha <= ?`; params.push(hasta); }
  if (soloPagadas) { sql += ` AND ${alias}.estado = ?`; params.push(ESTADO_PAGADA); }
  return { sql, params };
}

// Sales made by the administrator and by his employees
const VENTAS_DEL_ADMIN =
  "(v.idUsuario = ? OR v.idUsuario IN (SELECT idEmpleado FROM Empleado WHERE idAdmin = ?))";

/* ------------------------------- DATOS ------------------------------- */

export async function obtenerDatosReporte(idAdmin, filtros) {
  const [[admin]] = await db.query(
    `SELECT u.userName
       FROM Administrador a JOIN Usuario u ON u.idUsuario = a.idAdmin
      WHERE a.idAdmin = ?`,
    [idAdmin]
  );
  if (!admin) throw httpError(404, "Administrator not found");

  const fv = condiciones("v", filtros);
  const fc = condiciones("c", filtros);

  // Units sold and margin per product. The margin uses the current prices of
  // Producto, because VentaProducto does not store the price at the time of sale.
  const [productos] = await db.query(
    `SELECT p.idProducto, p.productName,
            SUM(vp.cantidad) AS unidades,
            SUM(vp.cantidad * (p.price_consumer - p.price_provideer)) AS ganancia
       FROM VentaProducto vp
       JOIN Venta v ON v.idVenta = vp.idVenta
       JOIN Producto p ON p.idProducto = vp.idProducto
      WHERE ${VENTAS_DEL_ADMIN}${fv.sql}
      GROUP BY p.idProducto, p.productName`,
    [idAdmin, idAdmin, ...fv.params]
  );

  const [[ventas]] = await db.query(
    `SELECT COALESCE(SUM(v.importe), 0) AS total, COUNT(*) AS cantidad
       FROM Venta v
      WHERE ${VENTAS_DEL_ADMIN}${fv.sql}`,
    [idAdmin, idAdmin, ...fv.params]
  );

  // NOTE: the column is spelled "exporte" in bd.sql
  const [[gastos]] = await db.query(
    `SELECT COALESCE(SUM(c.exporte), 0) AS total, COUNT(*) AS cantidad
       FROM Compra c
      WHERE c.idAdmin = ?${fc.sql}`,
    [idAdmin, ...fc.params]
  );

  const lista = productos.map((p) => ({
    productName: p.productName,
    unidades: Number(p.unidades),
    ganancia: redondear(Number(p.ganancia)),
  }));

  const ventasTotales = redondear(Number(ventas.total));
  const gastosTotales = redondear(Number(gastos.total));

  return {
    administrador: admin.userName,
    masVendidos: [...lista]
      .sort((a, b) => b.unidades - a.unidades || b.ganancia - a.ganancia)
      .slice(0, 5),
    masRentables: [...lista]
      .sort((a, b) => b.ganancia - a.ganancia || b.unidades - a.unidades)
      .slice(0, 5),
    ventasTotales,
    cantidadVentas: Number(ventas.cantidad),
    gastosTotales,
    cantidadCompras: Number(gastos.cantidad),
    gananciaTotal: redondear(ventasTotales - gastosTotales),
  };
}

/* -------------------------------- HTML -------------------------------- */

function tabla(filas, columnas) {
  if (filas.length === 0)
    return '<p class="vacio">No hay ventas en este periodo.</p>';
  const encabezado = columnas.map((c) => `<th class="${c.clase ?? ""}">${c.titulo}</th>`).join("");
  const cuerpo = filas
    .map(
      (f, i) =>
        `<tr><td>${i + 1}</td>${columnas
          .map((c) => `<td class="${c.clase ?? ""}">${c.valor(f)}</td>`)
          .join("")}</tr>`
    )
    .join("");
  return `<table><thead><tr><th>#</th>${encabezado}</tr></thead><tbody>${cuerpo}</tbody></table>`;
}

export function construirHtml(datos, { desde, hasta, soloPagadas }) {
  const periodo =
    desde || hasta
      ? `${desde ?? "inicio"} a ${hasta ?? "hoy"}`
      : "Todo el historial";
  const base = soloPagadas ? "Solo ventas y compras pagadas" : "Ventas y compras pendientes y pagadas";
  const generado = new Date().toLocaleString("es-MX");
  const claseGanancia = datos.gananciaTotal >= 0 ? "positivo" : "negativo";

  const colUnidades = { titulo: "Unidades", clase: "num", valor: (p) => p.unidades };
  const colGanancia = { titulo: "Ganancia", clase: "num", valor: (p) => dinero(p.ganancia) };
  const colNombre = { titulo: "Producto", valor: (p) => escapar(p.productName) };

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #14302b; font-size: 12px; margin: 0; }
  h1 { font-size: 26px; margin: 0; }
  h2 { font-size: 15px; margin: 28px 0 8px; }
  .sub { color: #4a625d; margin: 4px 0 0; }
  .resumen { display: flex; gap: 12px; margin-top: 22px; }
  .caja { flex: 1; border: 1px solid #cfd9d5; border-radius: 8px; padding: 14px; background: #f4f8f6; }
  .caja .etiqueta { font-size: 11px; color: #4a625d; text-transform: uppercase; letter-spacing: .04em; }
  .caja .valor { font-size: 20px; font-weight: bold; margin-top: 6px; }
  .caja .detalle { font-size: 11px; color: #4a625d; margin-top: 2px; }
  .positivo { color: #0e6b5b; }
  .negativo { color: #b3261e; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 7px 8px; border-bottom: 1px solid #dfe7e3; text-align: left; }
  th { background: #14302b; color: #fff; font-size: 11px; }
  .num { text-align: right; }
  .vacio { color: #4a625d; font-style: italic; }
  .pie { margin-top: 30px; font-size: 10px; color: #4a625d; border-top: 1px solid #dfe7e3; padding-top: 8px; }
  table, .caja { page-break-inside: avoid; }
</style>
</head>
<body>
  <h1>Abarrotec — Reporte de ventas</h1>
  <p class="sub">Administrador: ${escapar(datos.administrador)} · Periodo: ${escapar(periodo)}</p>
  <p class="sub">${escapar(base)}</p>

  <div class="resumen">
    <div class="caja">
      <div class="etiqueta">Ventas totales</div>
      <div class="valor">${dinero(datos.ventasTotales)}</div>
      <div class="detalle">${datos.cantidadVentas} ventas</div>
    </div>
    <div class="caja">
      <div class="etiqueta">Gastos totales</div>
      <div class="valor">${dinero(datos.gastosTotales)}</div>
      <div class="detalle">${datos.cantidadCompras} compras</div>
    </div>
    <div class="caja">
      <div class="etiqueta">Ganancia total</div>
      <div class="valor ${claseGanancia}">${dinero(datos.gananciaTotal)}</div>
      <div class="detalle">Ventas − gastos</div>
    </div>
  </div>

  <h2>Los 5 productos más vendidos</h2>
  ${tabla(datos.masVendidos, [colNombre, colUnidades, colGanancia])}

  <h2>Los 5 productos que generan más ganancias</h2>
  ${tabla(datos.masRentables, [colNombre, colGanancia, colUnidades])}

  <p class="pie">
    La ganancia por producto es unidades vendidas × (precio al público − precio del proveedor),
    con los precios actuales. La ganancia total es ventas totales menos gastos totales (compras).
    Generado el ${escapar(generado)}.
  </p>
</body>
</html>`;
}

/* -------------------------------- PDF -------------------------------- */

async function crearPdf(html) {
  const browser = await puppeteer.launch({
    headless: true,
    // Necesario solo en Docker o como root en Linux
    args: process.env.PUPPETEER_NO_SANDBOX ? ["--no-sandbox", "--disable-setuid-sandbox"] : [],
  });
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false); // el HTML incluye datos de la base
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "18mm", bottom: "18mm", left: "14mm", right: "14mm" },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

/* ----------------------------- CONTROLLER ----------------------------- */

// GET /admin/:idAdmin/reporte?desde=YYYY-MM-DD&hasta=YYYY-MM-DD&soloPagadas=true
export const generateReport = handle(async (req, res) => {
  const idAdmin = Number(req.params.idAdmin);
  if (!Number.isInteger(idAdmin)) throw httpError(400, "idAdmin must be an integer");

  const filtros = leerFiltros(req.query);
  const datos = await obtenerDatosReporte(idAdmin, filtros);
  const pdf = await crearPdf(construirHtml(datos, filtros));

  const nombre = `reporte-${new Date().toISOString().slice(0, 10)}.pdf`;
  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${nombre}"`,
    "Content-Length": pdf.length,
  });
  res.send(pdf);
});