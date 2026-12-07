import 'dotenv/config';
import { PrismaClient } from "./generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool, PoolConfig } from "pg";
import { parse } from "pg-connection-string";
import {
  normalizeSqlKey,
  recordMetric,
  getBackendMetrics,
  resetBackendMetrics,
  type MetricAggregate,
  type MetricKind,
  type MetricSample,
} from "./metrics.js";

export * from "./generated/prisma/client.js";
export {
  recordMetric,
  getBackendMetrics,
  resetBackendMetrics,
  type MetricAggregate,
  type MetricKind,
  type MetricSample,
};

const dbUrl = process.env.DATABASE_URL;

// Nettoyage radical de l'environnement pour éviter que le driver pg ne récupère des objets invalides
for (const key in process.env) {
  if (key.startsWith('PG')) {
    delete process.env[key];
  }
}

if (!dbUrl || dbUrl === "undefined") {
  throw new Error("[Prisma] DATABASE_URL is not defined in .env or environment.");
}

const config = parse(dbUrl) as Record<string, unknown>;

// Sanitisation : supprimer tout ce qui n'est pas une chaîne/nombre simple 
// qui pourrait être interprété comme un objet par le driver pg
for (const key in config) {
  const val = config[key];
  if (val !== null && typeof val === 'object') {
    config[key] = undefined;
  }
}

// Fix pour TypeScript et pg : ne passer que les champs nécessaires et s'assurer qu'ils sont des primitives
const poolConfig = {
  user: typeof config.user === 'string' ? config.user : undefined,
  password: typeof config.password === 'string' ? config.password : undefined,
  host: typeof config.host === 'string' ? config.host : undefined,
  port: typeof config.port === 'string' ? parseInt(config.port, 10) : undefined,
  database: typeof config.database === 'string' ? config.database : undefined,
  ssl: config.ssl ? config.ssl as boolean | { rejectUnauthorized?: boolean } : undefined,
} satisfies PoolConfig;

// Create a Pool instance and pass it to PrismaPg. With the workspace override
// for `@types/pg` this should avoid cross-version type identity issues.
const pool = new Pool(poolConfig);

const rawQuery = pool.query.bind(pool) as (...args: unknown[]) => unknown;
(pool as unknown as { query: (...args: unknown[]) => unknown }).query = function (
  ...args: unknown[]
) {
  const first = args[0];
  const sql =
    typeof first === "string"
      ? first
      : first && typeof first === "object" && "text" in first
        ? (first as { text?: unknown }).text
        : "";
  const key = normalizeSqlKey(sql);
  const start = performance.now();

  const last = args[args.length - 1];
  if (typeof last === "function") {
    const cb = last as (err: unknown, res: unknown) => void;
    args[args.length - 1] = (err: unknown, res: unknown) => {
      recordMetric(
        "db",
        key,
        performance.now() - start,
        err instanceof Error ? err.message : err ? String(err) : null,
      );
      cb(err, res);
    };
    return rawQuery(...args);
  }

  const result = rawQuery(...args);
  if (result && typeof (result as Promise<unknown>).then === "function") {
    return (result as Promise<unknown>).then(
      (res) => {
        recordMetric("db", key, performance.now() - start);
        return res;
      },
      (err) => {
        recordMetric(
          "db",
          key,
          performance.now() - start,
          err instanceof Error ? err.message : String(err),
        );
        throw err;
      },
    );
  }
  return result;
};

const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });