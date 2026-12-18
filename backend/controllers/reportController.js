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

function tabla(titulo, encabezados, filas) {
  const cabecera = `<tr>${encabezados.map((h) => `<th>${h}</th>`).join("")}</tr>`;
  const cuerpo = filas.length
    ? filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${encabezados.length}">Sin datos</td></tr>`;
  return `<table><caption>${titulo}</caption>${cabecera}${cuerpo}</table>`;
}

export function construirHtml(datos, { desde, hasta, soloPagadas }) {
  const periodo =
    desde || hasta ? `${desde ?? "inicio"} a ${hasta ?? "hoy"}` : "Todo el historial";

  const resumen = tabla(
    `Resumen (${escapar(periodo)}${soloPagadas ? ", solo pagadas" : ""})`,
    ["Concepto", "Monto"],
    [
      ["Ventas totales", dinero(datos.ventasTotales)],
      ["Gastos totales", dinero(datos.gastosTotales)],
      ["Ganancia total", dinero(datos.gananciaTotal)],
    ]
  );

  const vendidos = tabla(
    "5 productos más vendidos",
    ["#", "Producto", "Unidades", "Ganancia"],
    datos.masVendidos.map((p, i) => [i + 1, escapar(p.productName), p.unidades, dinero(p.ganancia)])
  );

  const rentables = tabla(
    "5 productos con más ganancia",
    ["#", "Producto", "Ganancia", "Unidades"],
    datos.masRentables.map((p, i) => [i + 1, escapar(p.productName), dinero(p.ganancia), p.unidades])
  );

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  th, td { border: 1px solid #000; padding: 4px 8px; text-align: left; }
  caption { text-align: left; font-weight: bold; padding-bottom: 4px; }
</style>
</head>
<body>
${resumen}
${vendidos}
${rentables}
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
