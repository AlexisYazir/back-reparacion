# Reparacion Express API

Backend sencillo con Express y PostgreSQL para consultar los datos de la skill.

## Configuracion

1. Instala dependencias:

```bash
npm install
```

2. Crea `.env` usando `.env.example`:

```bash
PORT=3000
DATABASE_URL=postgresql://usuario:password@host/database?sslmode=require
```

3. Ejecuta:

```bash
npm start
```

## Endpoints

- `GET /health`
- `GET /negocio`
- `GET /servicios`
- `GET /servicios/:codigo`
- `GET /horarios`
- `GET /ubicacion`
- `GET /contacto`

Codigos de servicio:

- `REPARACION`
- `MANTENIMIENTO`
- `SOFTWARE`
- `DOMICILIO`
