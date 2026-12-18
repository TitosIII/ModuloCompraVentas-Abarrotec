import { Router } from "express";
import { upload } from "../upload.js";
import {
  getProductsByAdmin,
  getSalesByAdmin,
  getPurchasesByAdmin,
  registerSale,
  registerSalePayment,
  registerPurchase,
  registerPurchasePayment,
  registerProduct,
  getSuppliersByAdmin,
  registerSupplier,
  getProductsBySupplier,
} from "../controllers/controller.js";
import { generateReport } from "../controllers/reportController.js";


const router = Router();

// Administrator queries
router.get("/admin/:idAdmin/productos", getProductsByAdmin);
router.get("/admin/:idAdmin/ventas", getSalesByAdmin);
router.get("/admin/:idAdmin/compras", getPurchasesByAdmin);

// Sales
router.post("/ventas", registerSale);
router.post("/ventas/:idVenta/pagos", registerSalePayment);

// Purchases
router.post("/compras", registerPurchase);
router.post("/compras/:idCompra/pagos", registerPurchasePayment);

// Products
router.post("/productos", upload.single("imagen"), registerProduct);

//Supliers
router.get("/admin/:idAdmin/proveedores", getSuppliersByAdmin);
router.post("/proveedores", registerSupplier);
router.get("/proveedores/:idProveedor/productos", getProductsBySupplier);

//Archivo PDF
router.get("/admin/:idAdmin/reporte", generateReport);

export default router;