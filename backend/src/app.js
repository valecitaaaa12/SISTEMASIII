const express = require("express");
const cors = require("cors");
const { pool } = require("./db");
const authRouter = require("./routes/auth");
const instructoresRouter = require("./routes/instructores");
const clasesRouter = require("./routes/clases");
const pagosRouter = require("./routes/pagos");
const resumenRouter = require("./routes/resumen");
const configuracionRouter = require("./routes/configuracion");
const { HttpError } = require("./errors");

function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", async (req, res) => {
    try {
      await pool.query("SELECT 1");
      res.json({
        status: "ok",
        service: "avior-pagos-api",
        version: "1.0.0",
        database: "ok",
        timestamp: new Date().toISOString()
      });
    } catch {
      res.status(503).json({ status: "error", service: "avior-pagos-api", database: "down" });
    }
  });

  app.use("/api/auth", authRouter);
  app.use("/api/instructores", instructoresRouter);
  app.use("/api/clases", clasesRouter);
  app.use("/api/pagos", pagosRouter);
  app.use("/api/configuracion", configuracionRouter);
  app.use("/api", resumenRouter);

  app.use((req, res) => {
    res.status(404).json({ error: "Ruta no encontrada." });
  });

  app.use((error, req, res, next) => {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: error.message });
    }
    if (error?.code === "23505") {
      return res.status(409).json({ error: "Ese registro ya existe." });
    }
    if (error?.code === "23503") {
      return res.status(409).json({ error: "El registro está siendo usado por otros datos." });
    }
    if (error?.name === "SyntaxError" && "body" in error) {
      return res.status(400).json({ error: "El cuerpo de la solicitud no es un JSON válido." });
    }
    console.error("[avior] Error inesperado:", error);
    return res.status(500).json({ error: "Ocurrió un error interno. Intenta nuevamente." });
  });

  return app;
}

module.exports = { createApp };
