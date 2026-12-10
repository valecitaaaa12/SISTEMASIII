const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { Pool } = require("pg");
const config = require("../config");

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

async function esperarBaseDeDatos(intentos = 30) {
  for (let i = 1; i <= intentos; i += 1) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (error) {
      if (i === intentos) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function crearAdministrador() {
  const { rows } = await pool.query("SELECT COUNT(*)::int AS total FROM usuarios");
  if (rows[0].total > 0) return;
  const hash = await bcrypt.hash(config.adminPassword, 10);
  await pool.query(
    "INSERT INTO usuarios (username, nombre, password_hash) VALUES ($1, $2, $3)",
    [config.adminUsername, config.adminNombre, hash]
  );
  console.log(`[avior] Usuario administrador creado: ${config.adminUsername}`);
}

function fechaISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function crearDatosDemo() {
  const { rows } = await pool.query("SELECT COUNT(*)::int AS total FROM instructores");
  if (rows[0].total > 0) return;

  const instructores = [
    ["Cap. Andrea Rojas", "andrea.rojas@avior.edu.bo", "+591 70011223", "ATP 4521", "7788990", 120, "Banco Unión", "0001234567"],
    ["Tte. Marco Salazar", "marco.salazar@avior.edu.bo", "+591 70044556", "CPL 1187", "6655443", 95, "BNB", "1002003004"],
    ["Lic. Valeria Méndez", "valeria.mendez@avior.edu.bo", "+591 70077889", "CFI 9082", "5544332", 110, "Banco Mercantil", "4005006007"],
    ["Ing. Diego Villarroel", "diego.villarroel@avior.edu.bo", "+591 70099001", "A&P 3345", "4433221", 100, "Banco Fassil", "7008009001"],
    ["Cap. Lucía Ferrufino", "lucia.ferrufino@avior.edu.bo", "+591 70022334", "ATP 7788", "3322110", 130, "Banco Ganadero", "2003004005"]
  ];

  const ids = [];
  for (const [nombre, correo, telefono, licencia, ci, tarifa, banco, cuenta] of instructores) {
    const { rows: creado } = await pool.query(
      `INSERT INTO instructores
        (nombre, email, telefono, licencia, ci, tarifa_hora, banco, cuenta)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [nombre, correo, telefono, licencia, ci, tarifa, banco, cuenta]
    );
    ids.push(creado[0].id);
  }

  const hoy = new Date();
  const materias = [
    "Meteorología aeronáutica",
    "Navegación aérea",
    "Regulaciones aeronáuticas",
    "Factores humanos",
    "Aerodinámica",
    "Procedimientos de emergencia",
    "Comunicaciones",
    "Performance de aeronave"
  ];

  const clases = [];
  for (let i = 0; i < 18; i += 1) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - (i % 3), 2 + ((i * 3) % 24));
    if (fecha > hoy) fecha.setDate(hoy.getDate() - 1);
    const instructor = ids[i % ids.length];
    const horas = [1.5, 2, 2.5, 3][i % 4];
    const tarifa = Number(instructores[i % instructores.length][5]);
    clases.push({
      instructor,
      fecha: fechaISO(fecha),
      materia: materias[i % materias.length],
      horas,
      tarifa,
      monto: Math.round(horas * tarifa * 100) / 100,
      estado: i % 4 === 0 ? "pagado" : "pendiente"
    });
  }

  // Dos pagos históricos que agrupan las clases marcadas como pagadas.
  let pagoActual = null;
  let idsDelPago = [];
  for (const clase of clases) {
    const { rows: insertada } = await pool.query(
      `INSERT INTO clases
        (instructor_id, fecha, materia, horas, tarifa_hora, monto, estado)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [clase.instructor, clase.fecha, clase.materia, clase.horas, clase.tarifa, clase.monto, "pendiente"]
    );
    if (clase.estado === "pagado") {
      const periodo = clase.fecha.slice(0, 7);
      if (!pagoActual || pagoActual.periodo !== periodo) {
        if (pagoActual) {
          await pool.query("UPDATE clases SET estado='pagado', pago_id=$1 WHERE id = ANY($2::int[])", [pagoActual.id, idsDelPago]);
        }
        const { rows: pago } = await pool.query(
          `INSERT INTO pagos (instructor_id, fecha_pago, periodo, metodo, referencia, notas, monto_total)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
          [clase.instructor, clase.fecha, periodo, "Transferencia", `TRF-${periodo.replace("-", "")}`, "Pago registrado en la demo", clase.monto]
        );
        pagoActual = { id: pago[0].id, periodo, total: clase.monto };
        idsDelPago = [insertada[0].id];
      } else {
        pagoActual.total += clase.monto;
        idsDelPago.push(insertada[0].id);
      }
    }
  }
  if (pagoActual) {
    await pool.query("UPDATE clases SET estado='pagado', pago_id=$1 WHERE id = ANY($2::int[])", [pagoActual.id, idsDelPago]);
    await pool.query("UPDATE pagos SET monto_total=$1 WHERE id=$2", [pagoActual.total, pagoActual.id]);
  }

  console.log("[avior] Datos de demostración creados.");
}

async function initDb() {
  await esperarBaseDeDatos();
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await pool.query(schema);
  await pool.query("INSERT INTO configuracion (id) VALUES (1) ON CONFLICT (id) DO NOTHING");
  await crearAdministrador();
  if (config.seedDemo) {
    await crearDatosDemo();
  }
}

async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { pool, initDb, withTransaction };
