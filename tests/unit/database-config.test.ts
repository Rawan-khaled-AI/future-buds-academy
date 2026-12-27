import { describe, expect, it } from "vitest";
import { parseDatabaseConfiguration } from "@/server/database/config";

describe("database configuration", () => {
  it("uses the existing local URL and port", () => {
    const result = parseDatabaseConfiguration({
      DATABASE_URL: "mysql://future_buds_app:fake@127.0.0.1:3307/future_buds_dev",
    });
    expect(result).toEqual({
      host: "127.0.0.1", port: 3307, user: "future_buds_app",
      password: "fake", database: "future_buds_dev", ssl: false,
    });
    expect(Object.isFrozen(result)).toBe(true);
  });

  it("supports a Hostinger-style local URL, default port and encoded credentials", () => {
    expect(parseDatabaseConfiguration({
      DATABASE_URL: "mysql://u123_academy:p%40ss%3A%23%25@localhost/u123_academy",
    })).toMatchObject({ port: 3306, password: "p@ss:#%", database: "u123_academy" });
  });

  it("requires verified TLS for remote hosts", () => {
    const DATABASE_URL = "mysql://example:fake@db.example.com/academy";
    expect(() => parseDatabaseConfiguration({ DATABASE_URL })).toThrow("Invalid database configuration");
    expect(parseDatabaseConfiguration({ DATABASE_URL, DATABASE_TLS: "required" }).ssl).toBe(true);
  });

  it.each([
    undefined, "", "not-a-url", "postgres://user:fake@localhost/data",
    "mysql://:fake@localhost/data", "mysql://user@localhost/data",
    "mysql://user:fake@localhost", "mysql://user:fake@localhost/db%2Fother",
    "mysql://user:fake@localhost/db?connection_limit=10", "mysql://user:fake@localhost/db#secret",
    "mysql://user:%zz@localhost/db", "mysql://user:fake@localhost:0/db",
    "mysql://user:fake@localhost:65536/db", "mysql://user:%00@localhost/db",
  ])("rejects malformed connection configuration without exposing values: %s", (DATABASE_URL) => {
    expect(() => parseDatabaseConfiguration({ DATABASE_URL }))
      .toThrow(/^Invalid database configuration: DATABASE_URL or DATABASE_TLS$/);
  });

  it("rejects an unsupported TLS mode", () => {
    expect(() => parseDatabaseConfiguration({
      DATABASE_URL: "mysql://user:fake@localhost/db", DATABASE_TLS: "skip-verify",
    })).toThrow("Invalid database configuration");
  });
});
