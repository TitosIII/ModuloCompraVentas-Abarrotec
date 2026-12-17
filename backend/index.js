import express from "express";
import cors from "cors";
import { PORT } from "./config.js";
import router from "./routes/Router.js";
import { UPLOADS_DIR } from "./upload.js";

const app = express();

app.use(express.json());
app.use(cors());
app.use("/uploads", express.static(UPLOADS_DIR));
app.use("/api", router);

app.listen(PORT);
console.log("Server is running on port " + PORT);