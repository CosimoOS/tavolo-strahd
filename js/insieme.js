/* I fogli con cui il master fa una cosa a tutto il gruppo in una volta, dai medaglioni in fondo al Tavolo: un riposo, l'ispirazione, danni e cure
   divisi (questo vale anche per un branco di creature: apriDivisi). Si vede sempre a chi tocca e che cosa gli succede, prima di farlo; poi un avviso solo, con un «Annulla» che rimette tutti com'erano.
   Che cosa cambia lo dicono js/regole/insieme.js e js/regole/riposo.js. Chi gioca se ne accorge dal suo telefono (dalMaster, in js/scheda.js). */
import { PERSONAGGI } from "./personaggi/index.js";
import { maxIspirazione } from "./regole/aMano.js";
import { conIspirazione, daSegnare, dettoTutti, parteDi, rigaRiposo } from "./regole/insieme.js";
import { toccaScheda } from "./regole/losanghe.js";
import { anteprimaPf } from "./regole/morte.js";
import { cheTorna, riposo } from "./regole/riposo.js";
import { battuta } from "./regole/segnaPf.js";
import { conMouse } from "./schermo.js";
import { TASTI } from "./cose/pf.js";
import { apriPagina, testaCon } from "./cose/pagina.js";
import { esc, interr, lista, riga, scelta, stemma } from "./disegno/pezzi.js";
import { usi } from "./disegno/mosse.js";
import { applicaDivisi, cambiaInsieme } from "./pagine/gruppo.js";
import { ctxDi } from "./scheda.js";

/* il gruppo, com'è adesso: i riepiloghi di chi è in gioco */
let gruppo = () => [];
export const avviaInsieme = g => { gruppo = g; };
const MASTER = { C: { stemma: "dm", name: "Il gruppo" }, S: {} };
const uno = (r, s, dopo) => riga({ cl: "mossa", prima: r.segno || stemma(r.stemma, { piena: true }), n: esc(r.nome), s, dopo });
/* scritto sulla scheda, avvisa il telefono di chi gioca */
const dice = (che, testo) => ({ dalMaster: { che, testo, t: Date.now() } });

/* ---------- un riposo ---------- */
export function apriRiposo(quale) {
  const lungo = quale === "lungo", nome = lungo ? "Riposo lungo" : "Riposo breve", svegli = new Set(), vanno = () => gruppo().filter(r => !svegli.has(r.id));
  const fai = p => {
    const v = vanno(), tutti = gruppo().length; p.via();
    cambiaInsieme(v.map(r => r.id), k => { const c = ctxDi(k), r = riposo(c.C, c.S, quale); c.salva({ ...r.campi, ...dice(quale, r.testo) }); }, () => dettoTutti(nome, v.map(r => r.nome), tutti), ["dalMaster"]);
  };
  apriPagina(MASTER, { sulPosto: true,
    vedi: () => testaCon(MASTER, lungo ? "luna" : "fiamma", nome, { sotto: lungo ? "Almeno otto ore, una volta al giorno" : "Almeno un'ora senza fare niente di faticoso",
      dopo: `<div class="chi-fa">${lista(gruppo().map(r => uno(r, esc(rigaRiposo(cheTorna(PERSONAGGI[r.id], ctxDi(r.id).S, quale))), interr(`data-riposa="${esc(r.id)}"`, !svegli.has(r.id), `${r.nome} riposa`))))}</div>${
        lungo ? "" : `<p class="cosa">I dadi vita li spende ognuno per sé: finito il riposo, il suo telefono glieli propone.</p>`}` }),
    tocco(b, p) { const k = b.dataset.riposa; if (!k) return false; if (!svegli.delete(k)) svegli.add(k); p.disegna(); return true; },
    comandi: () => [{ id: "fai", nome: vanno().length ? `Fai il ${nome.toLowerCase()}` : "Scegli chi riposa", tono: "up", spento: !vanno().length, fai }] });
}

/* ---------- l'ispirazione ---------- */
export function apriIspirazione() {
  const data = r => { const { C, S } = ctxDi(r.id); return conIspirazione(C, S); }, avvisa = r => dice("ispirazione", "il master ti dà l'ispirazione");
  apriPagina(MASTER, { sulPosto: true,
    vedi: () => testaCon(MASTER, "stella", "Ispirazione", { sotto: "Si spende per avere vantaggio a un tiro",
      dopo: `<div class="chi-fa">${lista(gruppo().map(r => { const { C, S } = ctxDi(r.id), max = maxIspirazione(C, S);
        return uno(r, "", max ? `<span data-isp="${esc(r.id)}">${usi(S, "insp", max, { avere: true, detto: "Ispirazione" })}</span>` : `<span class="poco">non la conta</span>`); }))}</div>` }),
    tocco(b, p) {
      const di = b.closest("[data-isp]"); if (!di) return false;
      const r = gruppo().find(x => x.id === di.dataset.isp), c = ctxDi(r.id), N = toccaScheda(c.S, "insp", maxIspirazione(c.C, c.S), +b.dataset.i, true);
      c.salva({ ...N, ...(N.insp > (c.S.insp || 0) ? avvisa(r) : {}) }); p.disegna(); return true;
    },
    comandi: () => { const v = gruppo().filter(data); return [{ id: "tutti", nome: v.length ? "Una a tutti" : "Ne hanno già tutti il massimo", tono: "up", spento: !v.length, fai: p => {
      const tutti = gruppo().length; cambiaInsieme(v.map(r => r.id), k => { const c = ctxDi(k); c.salva({ ...conIspirazione(c.C, c.S), ...avvisa(k) }); }, () => dettoTutti("Ispirazione", v.map(r => r.nome), tutti), ["dalMaster"]); p.disegna(); } }]; } });
}

/* ---------- danni e cure divisi ---------- */
const MODI = [["danno", "Danno"], ["cura", "Cura"]], QUANTO = [["tutto", "Tutto"], ["meta", "Metà"], ["niente", "No"]], LETTERE = { d: "danno", c: "cura" };
let conferma = null;   // il pulsante che segna, dal foglio aperto o con Invio
if (typeof document !== "undefined") document.addEventListener("submit", e => { if (e.target.closest("[data-ins-form]")) { e.preventDefault(); if (conferma) conferma(); } });
export const apriDanni = () => apriDivisi({ sotto: "A più d'uno in una volta: un'esplosione, una preghiera", chi: gruppo, come: (r, modo, n) => anteprimaPf(ctxDi(r.id).S, modo, n, { altrui: true }).testo, segna: applicaDivisi });
/** sotto: a chi · chi(): [{ id, nome, hp, max, segno? }], com'è adesso · come(r, modo, n): che cosa gli succederà · segna(modo, [{ id, n }]) */
export function apriDivisi({ sotto, chi, come, segna }) {
  let v = "", modo = "danno"; const quanto = {}, n = () => +v || 0, righe = () => daSegnare(chi(), modo, n(), quanto);
  const scritta = r => { const q = parteDi(n(), quanto[r.id]); return esc(!n() ? `${r.hp} PF su ${r.max}` : q ? come(r, modo, q) : `Resta a ${r.hp} PF`); };
  const p = apriPagina(MASTER, { sulPosto: true, chiuso: () => { conferma = null; },
    vedi: () => testaCon(MASTER, "cuore", "Danni e cure", { sotto, dopo: `<form class="divisi" data-ins-form autocomplete="off">${scelta(x => `data-ins-modo="${x}"`, MODI, modo)}
      <div class="pf-q ${modo}">${conMouse() ? `<label class="n"><span>${modo === "danno" ? "−" : "+"}</span><input inputmode="numeric" placeholder="0" aria-label="Quanti punti ferita" data-ins-n value="${v}"></label>` : `<b class="n${v ? "" : " vuoto"}">${v ? (modo === "danno" ? "−" : "+") + v : 0}</b>`}</div>${conMouse() ? "" : TASTI}
      <div class="chi-fa">${lista(chi().map(r => uno(r, scritta(r), scelta(x => `data-ins-di="${esc(r.id)}" data-quanto="${x}"`, QUANTO, quanto[r.id] || "tutto"))))}</div>
      <div class="pf-fai"><button type="submit" class="b largo ${modo === "danno" ? "rosso" : "verde"}"${righe().length ? "" : " disabled"}>${modo === "danno" ? "Segna i danni" : "Cura"}</button></div></form>` }),
    scritto(el, p) {
      if (!("insN" in el.dataset)) return;
      const l = LETTERE[(/[dc]/i.exec(el.value) || [""])[0].toLowerCase()]; if (l) modo = l;
      v = [...el.value.replace(/\D/g, "")].reduce(battuta, ""); el.value = v; p.disegna();
    },
    tocco(b, p) {
      const d = b.dataset;
      if (d.pfT) v = battuta(v, d.pfT); else if (d.insModo) modo = d.insModo; else if (d.insDi) quanto[d.insDi] = d.quanto; else return false;
      p.disegna(); fuoco(); return true;
    } });
  const fuoco = () => { const i = document.querySelector("#passi [data-ins-n]"); if (i) i.focus({ preventScroll: true }); };
  fuoco(); conferma = () => { const r = righe(); if (!r.length) return fuoco(); const m = modo; p.via(); segna(m, r); };
}
