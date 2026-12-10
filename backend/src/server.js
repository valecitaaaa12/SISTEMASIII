const config = require("./config");
const { createApp } = require("./app");
const { initDb, pool } = require("./db");

async function main() {
  await initDb();
  const app = createApp();
  const server = app.listen(config.port, "0.0.0.0", () => {
    console.log(`[avior] API escuchando en http://0.0.0.0:${config.port}`);
    console.log(`[avior] Entorno: ${config.nodeEnv}`);
  });

  const apagar = async (senal) => {
    console.log(`[avior] Cerrando por ${senal}...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => apagar("SIGTERM"));
  process.on("SIGINT", () => apagar("SIGINT"));
}

main().catch((error) => {
  console.error("[avior] No se pudo iniciar la API:", error);
  process.exit(1);
});
