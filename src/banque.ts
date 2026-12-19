// Banque de questions : chiffrée dans le dépôt public (droits de l'éditeur), déverrouillée par un mot secret.
import type { Banque, CatId, Question } from "./types";

interface Paquet { v: 1; iter: number; sel: string; iv: string; nb: number; donnees: string }

const CLE_PHRASE = "declic:phrase";
let questions: Question[] = [];
let parId = new Map<string, Question>();

const depuisB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** Même normalisation que scripts/banque-regles.mjs. */
const normaliser = (p: string) => p.normalize("NFC").trim().toLowerCase();

async function lirePaquet(): Promise<Paquet> {
  const rep = await fetch("./cartes.enc.json", { cache: "no-cache" });
  if (!rep.ok) throw new Error("paquet");
  return (await rep.json()) as Paquet;
}

async function dechiffrer(p: Paquet, phrase: string): Promise<Banque> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(normaliser(phrase)), "PBKDF2", false, ["deriveKey"]);
  const cle = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: depuisB64(p.sel), iterations: p.iter },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"],
  );
  const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: depuisB64(p.iv) }, cle, depuisB64(p.donnees));
  return JSON.parse(new TextDecoder().decode(clair)) as Banque;
}

function installer(b: Banque): void {
  questions = b.questions;
  parId = new Map(questions.map((q) => [q.id, q]));
}

/** Essaie le mot secret ; s'il est bon, le mémorise sur l'appareil. */
export async function deverrouiller(phrase: string): Promise<"ok" | "faux" | "reseau"> {
  let p: Paquet;
  try { p = await lirePaquet(); } catch { return "reseau"; }
  try {
    installer(await dechiffrer(p, phrase));
    localStorage.setItem(CLE_PHRASE, phrase);
    return "ok";
  } catch {
    return "faux";
  }
}

/** Au lancement : déverrouille avec le mot secret mémorisé, s'il y en a un. */
export async function demarrer(): Promise<boolean> {
  const phrase = localStorage.getItem(CLE_PHRASE);
  if (!phrase) return false;
  return (await deverrouiller(phrase)) === "ok";
}

export function verrouiller(): void {
  localStorage.removeItem(CLE_PHRASE);
  questions = [];
  parId = new Map();
}

export const estOuverte = () => questions.length > 0;
export const toutes = (): Question[] => questions;
export const parCategorie = (cat: CatId): Question[] => questions.filter((q) => q.cat === cat);
export const trouver = (id: string): Question | undefined => parId.get(id);
