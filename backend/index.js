import express from "express";
import cors from "cors";
import { PORT } from "./config.js";
import router from "./router.js";

const app = express();

app.use(express.json());
app.use(cors());
app.use("/api", router);

app.listen(PORT);
console.log("Server is running on port " + PORT);