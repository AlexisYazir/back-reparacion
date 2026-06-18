require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 3000;
const databaseUrl = process.env.DATABASE_URL;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: {
    rejectUnauthorized: false
  },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 8000
});

function requireDatabaseUrl() {
  if (!databaseUrl) {
    const error = new Error('DATABASE_URL no esta configurada');
    error.statusCode = 500;
    throw error;
  }
}

function cleanError(error) {
  return (error && error.message ? error.message : 'Error desconocido')
    .replace(/\s+/g, ' ')
    .slice(0, 240);
}

async function query(sql, params = []) {
  requireDatabaseUrl();
  return pool.query(sql, params);
}

app.get('/', (req, res) => {
  res.json({
    ok: true,
    name: 'Reparacion Express Yazir API',
    endpoints: [
      '/health',
      '/negocio',
      '/servicios',
      '/servicios/:codigo',
      '/horarios',
      '/ubicacion',
      '/contacto'
    ]
  });
});

app.get('/health', async (req, res, next) => {
  try {
    const result = await query('SELECT NOW() AS now');
    res.json({
      ok: true,
      database: 'connected',
      now: result.rows[0].now
    });
  } catch (error) {
    next(error);
  }
});

app.get('/negocio', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        id,
        nombre,
        descripcion,
        mensaje_bienvenida,
        imagen_url
      FROM negocios
      WHERE activo = true
      ORDER BY id
      LIMIT 1;
    `);

    res.json({
      ok: true,
      data: result.rows[0] || null
    });
  } catch (error) {
    next(error);
  }
});

app.get('/servicios', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        id,
        codigo,
        nombre,
        descripcion_corta,
        descripcion_detallada,
        precio_texto,
        precio_minimo,
        precio_maximo,
        moneda
      FROM servicios
      WHERE activo = true
      ORDER BY orden;
    `);

    res.json({
      ok: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

app.get('/servicios/:codigo', async (req, res, next) => {
  try {
    const codigo = String(req.params.codigo || '').toUpperCase();

    const result = await query(`
      SELECT
        s.id,
        s.codigo,
        s.nombre,
        s.descripcion_corta,
        s.descripcion_detallada,
        s.precio_texto,
        s.precio_minimo,
        s.precio_maximo,
        s.moneda,
        COALESCE(
          ARRAY_AGG(si.descripcion ORDER BY si.orden) FILTER (WHERE si.id IS NOT NULL),
          ARRAY[]::TEXT[]
        ) AS incluye
      FROM servicios s
      LEFT JOIN servicio_incluye si ON si.servicio_id = s.id
      WHERE s.codigo = $1
        AND s.activo = true
      GROUP BY s.id
      LIMIT 1;
    `, [codigo]);

    res.json({
      ok: true,
      data: result.rows[0] || null
    });
  } catch (error) {
    next(error);
  }
});

app.get('/horarios', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        dia,
        texto_horario
      FROM horarios
      ORDER BY orden;
    `);

    res.json({
      ok: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

app.get('/ubicacion', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        nombre,
        direccion,
        ciudad,
        estado,
        pais,
        referencia,
        principal
      FROM ubicaciones
      WHERE principal = true
      LIMIT 1;
    `);

    res.json({
      ok: true,
      data: result.rows[0] || null
    });
  } catch (error) {
    next(error);
  }
});

app.get('/contacto', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        tipo,
        etiqueta,
        valor,
        principal
      FROM contactos
      WHERE principal = true
      ORDER BY orden
      LIMIT 1;
    `);

    res.json({
      ok: true,
      data: result.rows[0] || null
    });
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    error: 'Ruta no encontrada'
  });
});

app.use((error, req, res, next) => {
  const statusCode = error.statusCode || 500;

  res.status(statusCode).json({
    ok: false,
    error: cleanError(error)
  });
});

app.listen(port, () => {
  console.log(`Reparacion Express API escuchando en puerto ${port}`);
});
