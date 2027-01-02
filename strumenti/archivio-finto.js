/* Un archivio finto per le prove: un server con i documenti e quanti telefoni si vuole, che si comportano come con Firestore.
   Serve solo ai test (test/sincronia.test.js, test/copie.test.js): l'app non lo usa.
   Come Firestore: aggiorna e scrivi valgono subito sul proprio telefono e si confermano quando arrivano al server; senza rete restano in
   coda e non dicono mai «fatto»; una transazione invece legge dal server, e senza rete fallisce.
   Di ogni telefono si può decidere quando partono le sue scritture (lento, parti()), quando gli arrivano le novità (sordo, senti()),
   se ha la rete (inRete) e che cosa si rompe (guasto: fn(che, percorso) → vero = errore). */
import { conCampi } from "../js/regole/campi.js";

const copia = x => x === undefined || x === null ? null : JSON.parse(JSON.stringify(x));
const errore = code => Object.assign(new Error(code), { code });

export function serverFinto(db = {}) {
  const telefoni = [], diario = [];
  const cambia = (p, a) => a.dati ? copia(a.dati) : conCampi(copia(db[p]), a.campi);
  function atterra(p, a, chi) { db[p] = cambia(p, a); diario.push({ chi, p, ...a }); telefoni.forEach(t => t.novita(p)); }
  function telefono(nome) {
    const coda = [], ascolti = new Set(), posta = [];
    const visto = (p, dalServer) => coda.filter(x => x.p === p && !x.fn).reduce((d, x) => x.dati ? copia(x.dati) : conCampi(d, x.campi), copia(dalServer));
    const dice = (p, dalServer) => ascolti.forEach(a => { if (a.p === p) a.cb(visto(p, dalServer), { daCache: !t.inRete }); });
    const manda = x => new Promise((si, no) => { coda.push({ ...x, si, no }); if (!x.fn) dice(x.p, db[x.p]); if (!t.lento) t.parti(); });
    const t = {
      nome, inRete: true, lento: false, sordo: false, guasto: null, campagna: "tavolo",
      novita(p) { if (!t.inRete) return; if (t.sordo) posta.push([p, copia(db[p])]); else dice(p, db[p]); },
      senti() { posta.splice(0).forEach(([p, d]) => dice(p, d)); },
      /** Le scritture in coda arrivano al server, una dopo l'altra. */
      parti() {
        while (coda.length && t.inRete) {
          const x = coda[0];
          if (t.guasto && (x.ps || [x.p]).some(p => t.guasto(x.fn ? "transazione" : x.dati ? "scrivi" : "aggiorna", p))) { coda.shift(); x.no(errore("guasto")); if (!x.fn) setTimeout(() => dice(x.p, db[x.p])); continue; }   // come Firestore: la modifica rifiutata torna indietro
          if (x.fn) {
            const azioni = x.fn(x.ps.map(p => copia(db[p]))); coda.shift();
            if (azioni) azioni.forEach((a, i) => { if (a) atterra(x.ps[i], a, nome); });
            x.si(!!azioni); continue;
          }
          if (x.campi && !db[x.p]) { coda.shift(); x.no(errore("not-found")); continue; }
          coda.shift(); atterra(x.p, x.dati ? { dati: x.dati } : { campi: x.campi }, nome); x.si();
        }
      },
      torna() { t.inRete = true; t.parti(); ascolti.forEach(a => a.cb(visto(a.p, db[a.p]), { daCache: false })); },
      ascolta(p, cb) { const a = { p, cb }; ascolti.add(a); queueMicrotask(() => ascolti.has(a) && cb(visto(p, db[p]), { daCache: false })); return () => ascolti.delete(a); },
      async leggi(p) { return visto(p, db[p]); },
      async leggiRaccolta(r) { return Object.keys(db).filter(p => p.startsWith(r + "/") && !p.slice(r.length + 1).includes("/")).map(p => ({ id: p.slice(r.length + 1), dati: copia(db[p]) })); },
      aggiorna: (p, campi) => manda({ p, campi }),
      scrivi: (p, dati) => manda({ p, dati: copia(dati) }),
      transazione: (ps, fn) => t.inRete ? manda({ ps, fn }) : Promise.reject(errore("unavailable")),
    };
    telefoni.push(t); return t;
  }
  return { db, diario, telefono };
}
export const pausa = (ms = 0) => new Promise(r => setTimeout(r, ms));
