import { createPool } from "mysql2/promise";
import { dbConfig } from "./config.js";

export const db = createPool(dbConfig);