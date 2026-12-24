// Saves listings in files for now. For free hosting we swap only this file for a database.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../data/", import.meta.url));
await mkdir(dir, { recursive: true });

export async function getSecret() {
  try {
    return await readFile(dir + "secret", "utf8");
  } catch {
    const secret = randomBytes(32).toString("hex");
    await writeFile(dir + "secret", secret);
    return secret;
  }
}

export async function getListings() {
  try {
    return JSON.parse(await readFile(dir + "listings.json", "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

export async function saveListing(entry) {
  const others = (await getListings()).filter((item) => item.page !== entry.page);
  await writeFile(dir + "listings.json", JSON.stringify([...others, entry], null, 2));
}