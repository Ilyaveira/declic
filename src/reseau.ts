// Liaison entre téléphones, sans compte : PeerJS (WebRTC), comme le mode en ligne de Listo.
// Le service de mise en relation est le nuage gratuit de PeerJS (sans garantie de disponibilité) ;
// ?peer=hote:port dans l'adresse permet d'utiliser un serveur local (tests).
import Peer, { type DataConnection, type PeerOptions } from "peerjs";

const PREFIXE = "declic-";
const LETTRES = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DELAI_MS = 15_000;
/** Battement de cœur : PeerJS ne signale pas toujours une coupure brutale (téléphone éteint, réseau perdu). */
const BATTEMENT_MS = 3_000;
const SILENCE_MAX_MS = 12_000;

function options(): PeerOptions {
  const p = new URLSearchParams(location.search).get("peer");
  if (!p) return { debug: 0 };
  const [host, port] = p.split(":");
  return { host, port: Number(port), path: "/", secure: false, debug: 0 };
}

export const MESSAGES = {
  serveur: "Ce téléphone n'arrive pas à joindre le service de mise en relation. Vérifiez le réseau (un Wi-Fi d'entreprise ou d'école peut le bloquer), puis réessayez.",
  hote: (code: string) => `Partie ${code} introuvable. Vérifiez le code, et que le téléphone qui l'a créée a toujours l'appli ouverte, écran allumé.`,
  liaison: (code: string) => `La partie ${code} a été trouvée, mais la liaison directe a échoué (réseaux différents, Wi-Fi invité qui isole les appareils, 4G…). Le plus sûr : l'hôte active le partage de connexion de son téléphone et tout le monde s'y connecte en Wi-Fi.`,
};

export const monId = (): string => {
  let c = localStorage.getItem("declic:cid");
  if (!c) { c = "c" + Math.random().toString(36).slice(2, 10); localStorage.setItem("declic:cid", c); }
  return c;
};

/* =================== Hôte =================== */
export interface Salle { code: string; envoyer(cid: string, data: unknown): void; connectes(): string[]; fermer(): void }
export interface RappelsHote { hello(cid: string, nom: string): void; action(cid: string, a: unknown): void; depart(cid: string): void; erreur(msg: string): void }

export function creerSalle(r: RappelsHote): Promise<Salle> {
  return new Promise((ok, ko) => {
    const code = Array.from({ length: 4 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join("");
    const peer = new Peer(PREFIXE + code, options());
    const conns = new Map<string, DataConnection>();
    const vu = new Map<string, number>();
    let ouvert = false;
    let battement: ReturnType<typeof setInterval> | null = null;
    const oublier = (cid: string) => {
      const c = conns.get(cid);
      conns.delete(cid); vu.delete(cid);
      try { c?.close(); } catch { /* */ }
      r.depart(cid);
    };
    const minuteur = setTimeout(() => { if (!ouvert) { peer.destroy(); ko(new Error(MESSAGES.serveur)); } }, DELAI_MS);
    peer.on("open", () => {
      ouvert = true;
      clearTimeout(minuteur);
      battement = setInterval(() => {
        const t = Date.now();
        for (const [cid, c] of conns) {
          if (t - (vu.get(cid) ?? t) > SILENCE_MAX_MS) oublier(cid);
          else { try { c.send({ t: "ping" }); } catch { /* */ } }
        }
      }, BATTEMENT_MS);
      ok({
        code,
        envoyer: (cid, data) => { try { conns.get(cid)?.send(data); } catch { /* téléphone parti */ } },
        connectes: () => [...conns.keys()],
        fermer: () => {
          if (battement) clearInterval(battement);
          for (const c of conns.values()) { try { c.send({ t: "fin" }); } catch { /* */ } }
          setTimeout(() => peer.destroy(), 300);
        },
      });
    });
    peer.on("error", (e) => {
      if (e.type === "unavailable-id") { clearTimeout(minuteur); peer.destroy(); creerSalle(r).then(ok, ko); return; }
      if (!ouvert) { clearTimeout(minuteur); peer.destroy(); ko(new Error(MESSAGES.serveur)); }
      else if (e.type === "network" || e.type === "server-error") r.erreur("Connexion au service de mise en relation perdue : les joueurs déjà connectés restent en jeu, les nouveaux ne peuvent plus rejoindre.");
    });
    peer.on("disconnected", () => { try { peer.reconnect(); } catch { /* */ } });
    peer.on("connection", (c) => {
      let cid = "";
      c.on("data", (d) => {
        const m = d as { t?: string; cid?: string; nom?: string; a?: unknown };
        if (cid && conns.get(cid) === c) vu.set(cid, Date.now());
        if (m?.t === "hello" && typeof m.cid === "string" && m.cid !== "host") {
          cid = m.cid;
          const ancienne = conns.get(cid);
          if (ancienne && ancienne !== c) { try { ancienne.close(); } catch { /* */ } }
          conns.set(cid, c);
          vu.set(cid, Date.now());
          r.hello(cid, String(m.nom ?? ""));
        } else if (m?.t === "act" && cid) r.action(cid, m.a);
      });
      c.on("close", () => { if (cid && conns.get(cid) === c) oublier(cid); });
    });
  });
}

/* =================== Invité =================== */
export interface Invite { envoyer(a: unknown): void; fermer(): void }
export interface RappelsInvite { vue(v: unknown): void; notice(msg: string): void; perdu(msg: string): void }

export function rejoindre(code: string, nom: string, r: RappelsInvite): Promise<Invite> {
  return new Promise((ok, ko) => {
    const peer = new Peer(options());
    let etape: "serveur" | "hote" | "liaison" = "serveur";
    let fini = false;
    const echec = (msg: string) => { if (fini) return; fini = true; clearTimeout(minuteur); peer.destroy(); ko(new Error(msg)); };
    const minuteur = setTimeout(() => echec(etape === "serveur" ? MESSAGES.serveur : etape === "hote" ? MESSAGES.hote(code) : MESSAGES.liaison(code)), DELAI_MS);
    peer.on("error", (e) => {
      if (e.type === "peer-unavailable") echec(MESSAGES.hote(code));
      else if (!fini) echec(etape === "serveur" ? MESSAGES.serveur : MESSAGES.liaison(code));
    });
    peer.on("open", () => {
      etape = "hote";
      const c = peer.connect(PREFIXE + code, { reliable: true });
      c.on("iceStateChanged", () => { etape = "liaison"; });
      c.on("open", () => {
        if (fini) return;
        fini = true;
        clearTimeout(minuteur);
        c.send({ t: "hello", cid: monId(), nom });
        let dernier = Date.now();
        let perdu = false;
        const signalerPerte = (msg: string) => { if (perdu) return; perdu = true; clearInterval(battement); r.perdu(msg); peer.destroy(); };
        c.on("data", () => { dernier = Date.now(); });
        const battement = setInterval(() => {
          if (Date.now() - dernier > SILENCE_MAX_MS) signalerPerte("Connexion avec l'hôte perdue.");
          else { try { c.send({ t: "ping" }); } catch { /* */ } }
        }, BATTEMENT_MS);
        c.on("close", () => signalerPerte("Connexion avec l'hôte perdue."));
        ok({
          envoyer: (a) => { try { c.send({ t: "act", a }); } catch { /* */ } },
          fermer: () => { perdu = true; clearInterval(battement); peer.destroy(); },
        });
      });
      c.on("data", (d) => {
        const m = d as { t?: string; v?: unknown; msg?: string };
        if (m?.t === "vue") r.vue(m.v);
        else if (m?.t === "notice" && typeof m.msg === "string") r.notice(m.msg);
        else if (m?.t === "fin") { r.perdu("L'hôte a fermé la partie."); peer.destroy(); }
      });
    });
  });
}
