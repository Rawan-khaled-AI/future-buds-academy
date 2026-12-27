import "server-only";

export type DatabaseConfiguration = Readonly<{
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl: boolean;
}>;

const invalidConfiguration = () => new Error("Invalid database configuration: DATABASE_URL or DATABASE_TLS");

/** Parse only when a server-side database operation actually needs it. */
export function parseDatabaseConfiguration(
  values: { DATABASE_URL?: string; DATABASE_TLS?: string },
): DatabaseConfiguration {
  try {
    const raw = values.DATABASE_URL;
    if (!raw || raw !== raw.trim() || /[?#\s]/.test(raw)) throw invalidConfiguration();

    const url = new URL(raw);
    if (url.protocol !== "mysql:" || !url.hostname || url.search || url.hash) {
      throw invalidConfiguration();
    }

    const host = url.hostname.toLowerCase();
    const port = url.port ? Number(url.port) : 3306;
    const user = decodeURIComponent(url.username);
    const password = decodeURIComponent(url.password);
    const database = decodeURIComponent(url.pathname.slice(1));


    const hasControlCharacter = Array.from(user + password).some((character) => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127;
    });

    if (!Number.isInteger(port) || port < 1 || port > 65535 ||
      !user || !password || hasControlCharacter ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(database) ||
      !/^[a-z0-9][a-z0-9.-]*$/.test(host)) {
      throw invalidConfiguration();
    }

    const tls = values.DATABASE_TLS ?? "disabled";
    if (tls !== "required" && tls !== "disabled") throw invalidConfiguration();

    // Shared hosting normally connects to a local MariaDB. Remote TCP requires
    // verified TLS; never silently accept an insecure external connection.
    if (host !== "localhost" && host !== "127.0.0.1" && tls !== "required") {
      throw invalidConfiguration();
    }

    return Object.freeze({ host, port, user, password, database, ssl: tls === "required" });
  } catch {
    // Never expose URL, password, decoding errors or rejected configuration.
    throw invalidConfiguration();
  }
}

export function getDatabaseConfiguration(): DatabaseConfiguration {
  return parseDatabaseConfiguration({
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_TLS: process.env.DATABASE_TLS,
  });
}
