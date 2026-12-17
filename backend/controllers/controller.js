import { db } from "../db.js";

const ESTADO_PENDIENTE = "Pendiente";
const ESTADO_PAGADA = "Pagada";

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

// Runs fn(connection) inside a transaction
async function withTransaction(fn) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

function validateItems(items) {
  if (!Array.isArray(items) || items.length === 0)
    throw httpError(400, "items must be a non-empty array");
  for (const it of items) {
    if (!Number.isInteger(it.idProducto) || !Number.isInteger(it.cantidad) || it.cantidad <= 0)
      throw httpError(400, "each item needs an integer idProducto and a positive integer cantidad");
  }
}

/* ------------------------------ QUERIES ------------------------------ */

// Products attached to an administrator (those bought by him)
export const getProductsByAdmin = handle(async (req, res) => {
  const [rows] = await db.query(
    `SELECT DISTINCT p.*
       FROM Producto p
       JOIN CompraProducto cp ON cp.idProducto = p.idProducto
       JOIN Compra c ON c.idCompra = cp.idCompra
      WHERE c.idAdmin = ?`,
    [req.params.idAdmin]
  );
  res.json(rows);
});

// Sales made by the administrator and by his employees
export const getSalesByAdmin = handle(async (req, res) => {
  const [sales] = await db.query(
    `SELECT v.*, u.userName AS vendedor
       FROM Venta v
       JOIN Usuario u ON u.idUsuario = v.idUsuario
      WHERE v.idUsuario = ?
         OR v.idUsuario IN (SELECT idEmpleado FROM Empleado WHERE idAdmin = ?)
      ORDER BY v.fecha DESC, v.idVenta DESC`,
    [req.params.idAdmin, req.params.idAdmin]
  );
  res.json(sales);
});

// Purchases made by the administrator
export const getPurchasesByAdmin = handle(async (req, res) => {
  const [rows] = await db.query(
    `SELECT c.*, pr.empresa
       FROM Compra c
       JOIN Proveedor pr ON pr.idProveedor = c.idProveedor
      WHERE c.idAdmin = ?
      ORDER BY c.fecha DESC, c.idCompra DESC`,
    [req.params.idAdmin]
  );
  res.json(rows);
});

/* ------------------------------ SALES ------------------------------ */

// body: { idUsuario, direccion?, fecha_entrega?, items: [{ idProducto, cantidad }] }
export const registerSale = handle(async (req, res) => {
  const { idUsuario, direccion = null, fecha_entrega = null, items } = req.body;
  if (!Number.isInteger(idUsuario)) throw httpError(400, "idUsuario is required");
  validateItems(items);

  const result = await withTransaction(async (conn) => {
    let importe = 0;
    const lines = [];

    for (const { idProducto, cantidad } of items) {
      const [[prod]] = await conn.query(
        "SELECT price_consumer, existencias FROM Producto WHERE idProducto = ? FOR UPDATE",
        [idProducto]
      );
      if (!prod) throw httpError(404, `Product ${idProducto} not found`);
      if (prod.existencias < cantidad)
        throw httpError(409, `Not enough stock for product ${idProducto}`);

      importe += prod.price_consumer * cantidad;
      lines.push([idProducto, cantidad]);
    }

    const [sale] = await conn.query(
      `INSERT INTO Venta (importe, fecha, direccion, fecha_entrega, estado, idUsuario)
       VALUES (?, CURDATE(), ?, ?, ?, ?)`,
      [importe, direccion, fecha_entrega, ESTADO_PENDIENTE, idUsuario]
    );

    for (const [idProducto, cantidad] of lines) {
      await conn.query(
        "INSERT INTO VentaProducto (idProducto, idVenta, cantidad) VALUES (?, ?, ?)",
        [idProducto, sale.insertId, cantidad]
      );
      await conn.query(
        "UPDATE Producto SET existencias = existencias - ? WHERE idProducto = ?",
        [cantidad, idProducto]
      );
    }

    return { idVenta: sale.insertId, importe, estado: ESTADO_PENDIENTE };
  });

  res.status(201).json(result);
});

// body: { idUsuario }  (user registering the payment)
export const registerSalePayment = handle(async (req, res) => {
  const { idVenta } = req.params;
  const { idUsuario } = req.body;
  if (!Number.isInteger(idUsuario)) throw httpError(400, "idUsuario is required");

  const result = await withTransaction(async (conn) => {
    const [[sale]] = await conn.query(
      "SELECT estado FROM Venta WHERE idVenta = ? FOR UPDATE",
      [idVenta]
    );
    if (!sale) throw httpError(404, "Sale not found");
    if (sale.estado === ESTADO_PAGADA) throw httpError(409, "Sale already paid");

    const [pay] = await conn.query(
      "INSERT INTO PagoVenta (fecha, idUsuario, idVenta) VALUES (CURDATE(), ?, ?)",
      [idUsuario, idVenta]
    );
    await conn.query("UPDATE Venta SET estado = ? WHERE idVenta = ?", [ESTADO_PAGADA, idVenta]);

    return { idPagoVenta: pay.insertId, idVenta: Number(idVenta), estado: ESTADO_PAGADA };
  });

  res.status(201).json(result);
});

/* ---------------------------- PURCHASES ---------------------------- */

// body: { idAdmin, idProveedor, items: [{ idProducto, cantidad }] }
// Stock is increased when the purchase is registered.
export const registerPurchase = handle(async (req, res) => {
  const { idAdmin, idProveedor, items } = req.body;
  if (!Number.isInteger(idAdmin) || !Number.isInteger(idProveedor))
    throw httpError(400, "idAdmin and idProveedor are required");
  validateItems(items);

  const result = await withTransaction(async (conn) => {
    let importe = 0;
    const lines = [];

    for (const { idProducto, cantidad } of items) {
      const [[prod]] = await conn.query(
        "SELECT price_provideer, idProveedor FROM Producto WHERE idProducto = ? FOR UPDATE",
        [idProducto]
      );
      if (!prod) throw httpError(404, `Product ${idProducto} not found`);
      if (prod.idProveedor !== idProveedor)
        throw httpError(400, `Product ${idProducto} does not belong to supplier ${idProveedor}`);

      importe += prod.price_provideer * cantidad;
      lines.push([idProducto, cantidad]);
    }

    // NOTE: the column is spelled "exporte" in bd.sql
    const [purchase] = await conn.query(
      `INSERT INTO Compra (exporte, fecha, estado, idAdmin, idProveedor)
       VALUES (?, CURDATE(), ?, ?, ?)`,
      [importe, ESTADO_PENDIENTE, idAdmin, idProveedor]
    );

    for (const [idProducto, cantidad] of lines) {
      await conn.query(
        "INSERT INTO CompraProducto (idCompra, idProducto, cantidad) VALUES (?, ?, ?)",
        [purchase.insertId, idProducto, cantidad]
      );
      await conn.query(
        "UPDATE Producto SET existencias = existencias + ? WHERE idProducto = ?",
        [cantidad, idProducto]
      );
    }

    return { idCompra: purchase.insertId, importe, estado: ESTADO_PENDIENTE };
  });

  res.status(201).json(result);
});

// body: { idUsuario }
export const registerPurchasePayment = handle(async (req, res) => {
  const { idCompra } = req.params;
  const { idUsuario } = req.body;
  if (!Number.isInteger(idUsuario)) throw httpError(400, "idUsuario is required");

  const result = await withTransaction(async (conn) => {
    const [[purchase]] = await conn.query(
      "SELECT estado FROM Compra WHERE idCompra = ? FOR UPDATE",
      [idCompra]
    );
    if (!purchase) throw httpError(404, "Purchase not found");
    if (purchase.estado === ESTADO_PAGADA) throw httpError(409, "Purchase already paid");

    const [pay] = await conn.query(
      "INSERT INTO PagoCompra (fecha, idUsuario, idCompra) VALUES (CURDATE(), ?, ?)",
      [idUsuario, idCompra]
    );
    await conn.query("UPDATE Compra SET estado = ? WHERE idCompra = ?", [ESTADO_PAGADA, idCompra]);

    return { idPagoCompra: pay.insertId, idCompra: Number(idCompra), estado: ESTADO_PAGADA };
  });

  res.status(201).json(result);
});

/* ----------------------------- PRODUCTS ----------------------------- */

// body: { productName, price_provideer, price_consumer, existencias, minimo?, idProveedor }
// Productos de un proveedor
export const getProductsBySupplier = handle(async (req, res) => {
  const [rows] = await db.query(
    "SELECT * FROM Producto WHERE idProveedor = ? ORDER BY productName",
    [req.params.idProveedor]
  );
  res.json(rows);
});

// multipart/form-data: todos los campos llegan como texto
// fields: idAdmin, idProveedor, productName, price_provideer, price_consumer,
//         existencias, minimo?, imagen? (archivo)
export const registerProduct = handle(async (req, res) => {
  const productName = (req.body.productName ?? "").trim();
  const idAdmin = Number(req.body.idAdmin);
  const idProveedor = Number(req.body.idProveedor);
  const price_provideer = Number(req.body.price_provideer);
  const price_consumer = Number(req.body.price_consumer);
  const existencias = Number(req.body.existencias);
  const minimo = req.body.minimo ? Number(req.body.minimo) : null;
  const imagen = req.file ? req.file.filename : null;

  if (!productName || productName.length > 15)
    throw httpError(400, "productName is required (max 15 characters)");
  if (![price_provideer, price_consumer].every((n) => Number.isFinite(n) && n >= 0))
    throw httpError(400, "price_provideer and price_consumer must be non-negative numbers");
  if (!Number.isInteger(existencias) || existencias < 0)
    throw httpError(400, "existencias must be a non-negative integer");
  if (minimo !== null && (!Number.isInteger(minimo) || minimo < 0))
    throw httpError(400, "minimo must be a non-negative integer");
  if (!Number.isInteger(idAdmin) || !Number.isInteger(idProveedor))
    throw httpError(400, "idAdmin and idProveedor are required");

  const [[supplier]] = await db.query(
    "SELECT idProveedor FROM Proveedor WHERE idProveedor = ? AND idAdmin = ?",
    [idProveedor, idAdmin]
  );
  if (!supplier) throw httpError(404, "Supplier not found for this administrator");

  const [result] = await db.query(
    `INSERT INTO Producto
       (productName, price_provideer, price_consumer, existencias, minimo, idProveedor, imagen)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [productName, price_provideer, price_consumer, existencias, minimo, idProveedor, imagen]
  );

  res.status(201).json({ idProducto: result.insertId, productName, imagen });
});

/* ---------------------------- SUPPLIERS ---------------------------- */

// Suppliers attached to an administrator
export const getSuppliersByAdmin = handle(async (req, res) => {
  const [rows] = await db.query(
    "SELECT * FROM Proveedor WHERE idAdmin = ? ORDER BY empresa",
    [req.params.idAdmin]
  );
  res.json(rows);
});

// body: { idAdmin, empresa, telefono, sede, email }
export const registerSupplier = handle(async (req, res) => {
  const { idAdmin } = req.body;
  const clean = (v) => (typeof v === "string" ? v.trim() : "");
  const empresa = clean(req.body.empresa);
  const sede = clean(req.body.sede);
  const telefono = clean(req.body.telefono);
  const email = clean(req.body.email);

  if (!Number.isInteger(idAdmin)) throw httpError(400, "idAdmin is required");
  if (!empresa || empresa.length > 30)
    throw httpError(400, "empresa is required (max 30 characters)");
  if (!sede || sede.length > 20)
    throw httpError(400, "sede is required (max 20 characters)");
  if (!/^\d{10}$/.test(telefono))
    throw httpError(400, "telefono must have exactly 10 digits");
  if (email.length > 30 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw httpError(400, "email is invalid (max 30 characters)");

  const [[admin]] = await db.query(
    "SELECT idAdmin FROM Administrador WHERE idAdmin = ?",
    [idAdmin]
  );
  if (!admin) throw httpError(404, "Administrator not found");

  const [[repetido]] = await db.query(
    "SELECT idProveedor FROM Proveedor WHERE idAdmin = ? AND empresa = ?",
    [idAdmin, empresa]
  );
  if (repetido) throw httpError(409, "This supplier is already registered");

  const [result] = await db.query(
    "INSERT INTO Proveedor (empresa, telefono, sede, email, idAdmin) VALUES (?, ?, ?, ?, ?)",
    [empresa, telefono, sede, email, idAdmin]
  );

  res.status(201).json({ idProveedor: result.insertId, empresa });
});