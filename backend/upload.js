import multer from "multer";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.join(__dirname, "uploads");

const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

export const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    // Random name: avoids collisions and ignores the client's file name
    filename: (req, file, cb) =>
      cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) =>
    cb(null, TIPOS_PERMITIDOS.includes(file.mimetype)),
});