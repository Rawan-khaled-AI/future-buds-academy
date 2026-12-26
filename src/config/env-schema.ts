import { z } from "zod";

const httpOrigin = z.string().trim().min(1).refine((value) => {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !url.username &&
      !url.password &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}, "Expected an HTTP(S) origin without credentials, path, query, or fragment.")
  .transform((value) => new URL(value).origin);

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_BASE_URL: httpOrigin.optional(),
});

export type ServerEnvironment = Readonly<z.infer<typeof environmentSchema>>;

/** Validate explicitly selected configuration. Never include rejected values in diagnostics. */
export function parseServerEnvironment(
  values: Record<string, string | undefined>,
): ServerEnvironment {
  const parsed = environmentSchema.safeParse(values);

  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))];
    throw new Error(`Invalid server configuration: ${fields.join(", ")}`);
  }

  return Object.freeze(parsed.data);
}
