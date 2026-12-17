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
} from "../controllers/controller.js";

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
router.post("/productos", registerProduct);
router.post("/productos", upload.single("imagen"), registerProduct);

export default router;