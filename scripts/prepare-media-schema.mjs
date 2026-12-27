import { readFileSync, writeFileSync } from "node:fs";

const path = new URL("../prisma/schema.prisma", import.meta.url);
const original = readFileSync(path, "utf8");
const normalized = original.replace(/\r\n/g, "\n");
const relations = "  payload         MediaPayload?\n  logoReferences  MediaStorageState[]\n";
const models = `
model MediaPayload {
  mediaId String @id @db.VarChar(30)
  data    Bytes  @db.MediumBlob
  sha256  String @db.Char(64)

  media Media @relation(fields: [mediaId], references: [id], onDelete: Cascade)
}

// Singleton row serializes quota-changing writes and owns the approved logo.
model MediaStorageState {
  id     Int     @id
  logoId String? @db.VarChar(30)

  logo Media? @relation(fields: [logoId], references: [id], onDelete: Restrict)

  @@index([logoId])
}
`;
const found = normalized.match(/^model Media \{\n[\s\S]*?^\}/m);
if (!found) throw new Error("Media model missing; stop and review schema.");
if (normalized.includes("model MediaPayload") || normalized.includes("model MediaStorageState")) {
  if (normalized.includes(models.trim()) && found[0].includes(relations.trim())) {
    console.log("Media schema already prepared.");
  } else throw new Error("Partial or different media schema detected; stop and review.");
} else {
  if (!found[0].includes("storageKey") || !/blockReferences\s+MediaReference\[\]/.test(found[0]))
    throw new Error("Unexpected Media model; stop and review.");
  const replacement = found[0].replace(/\n\}$/, "\n" + relations + "}");
  const result = normalized.replace(found[0], replacement) + models;
  writeFileSync(path, result, "utf8");
  console.log("Added durable-media relations and models. Review git diff before migration.");
}
