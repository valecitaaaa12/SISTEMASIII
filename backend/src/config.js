const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5001),
  databaseUrl:
    process.env.DATABASE_URL ||
    "postgres://avior:avior@localhost:5432/avior_pagos",
  jwtSecret: process.env.JWT_SECRET || "avior-dev-secret-cambiar",
  adminUsername: process.env.ADMIN_USERNAME || "admin",
  adminPassword: process.env.ADMIN_PASSWORD || "Admin123!",
  adminNombre: process.env.ADMIN_NOMBRE || "Administración AVIOR",
  seedDemo: String(process.env.SEED_DEMO || "true").toLowerCase() === "true"
};

if (config.nodeEnv === "production" && config.jwtSecret.includes("cambiar")) {
  throw new Error(
    "JWT_SECRET no está configurado. Define un secreto seguro antes de iniciar en producción."
  );
}

module.exports = config;
