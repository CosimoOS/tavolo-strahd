/* A che cosa appartiene un privilegio, e se nel manuale c'è già. Funzioni pure, provate da test/privilegi.test.js.
   Il posto è il nome-chiave del suo gruppo nella pagina «Privilegi» (C.gruppiPrivilegi):
     "guerriero", "guerriero.campione"   una classe, una sottoclasse
     "stile", "talento", "razza", "background"
     "t:Doni oscuri"                     un titolo scritto da chi gioca
     "altro"                             ciò che non sta da nessuna parte: il gruppo si vede solo se ha qualcosa dentro
   Quelli scritti a mano sono [nome, testo, posto] in S.privilegi; senza il posto (scritti prima che ci fosse) si guarda il nome. */
import { STILI } from "./stili.js";
import { TALENTI } from "./talenti.js";
import { BACKGROUND, RAZZE } from "./creazione.js";
import { cambiaAsi, prontoAsi, statoAsi } from "./aumenti.js";
import { cambiaPrivilegio, chiaveVoce, conMano, nuovoPrivilegio } from "./aMano.js";
import { aggiunte, conAggiunta, opzioniDiClasse } from "./percorso.js";

const semplice = t => chiaveVoce(String(t || "").replace(/^[^:]+: /, "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'");

/* ciò che danno i background del Manuale del Giocatore: i nomi, per metterli al loro posto */
const DEI_BACKGROUND = new Set([...BACKGROUND.flatMap(b => b.privilegi.map(p => p[0])), "Falsa identità", "Contatto criminale", "A richiesta popolare", "Ospitalità rustica",
  "Membro della gilda", "Scoperta", "Posizione privilegiata", "Viandante", "Ricercatore", "Passaggio in nave", "Rango militare", "Segreti della città"].map(semplice));
const DELLE_RAZZE = new Set(RAZZE.flatMap(r => r.privilegi.map(p => p[0])).concat("Scurovisione", "Trance", "Maschera della natura").map(semplice));

/** Un tratto del personaggio viene dalla razza o dal background? */
export const razzaOBackground = nome => DEI_BACKGROUND.has(semplice(nome)) ? "background" : "razza";

/** Quel nome c'è nel manuale? { gruppo, nome, … } o null. Se si può avere davvero, così che conti nei numeri:
      id, valore, classe?   come li vuole conAggiunta (id "talento": valore è la sua chiave)
      conta     il suo bonus entra nei numeri · gia: ce l'ha già · pronto: false se chiede ancora una scelta (Resiliente) */
export function riconosci(C, S, nome) {
  const k = semplice(nome); if (!k) return null;
  const e = x => semplice(x) === k, stile = STILI.find(s => e(s.nome));
  if (stile) return { gruppo: "stile", id: "stile", valore: stile.nome, nome: stile.nome, conta: !!stile.conta, gia: (S.styles || []).includes(stile.nome), pronto: true };
  const parti = C.partiDi(S);
  for (const d of opzioniDiClasse(parti, S, C.opzioni())) {
    const o = d.opzioni.find(o => e(o.nome)); if (!o) continue;
    const libera = aggiunte(C, S).some(a => a.id === d.id && a.classe === d.classe && a.opzioni.some(x => x.id === o.id));
    return { gruppo: d.classe, id: d.id, classe: d.classe, valore: o.id, nome: o.nome, gia: !libera, pronto: true };
  }
  for (const p of parti) for (const [da, gruppo] of [[p.sub, `${p.id}.${p.sottoclasse}`], [p.cl, p.id]])
    for (let l = 1; da.novita && l <= 20; l++) { const v = da.novita(l, C.opzioni()).find(v => e(v[0])); if (v) return { gruppo, nome: v[0] }; }
  if (DEI_BACKGROUND.has(k)) return { gruppo: "background", nome };
  if (DELLE_RAZZE.has(k)) return { gruppo: "razza", nome };
  const t = TALENTI.find(t => e(t.nome));
  return t ? { gruppo: "talento", id: "talento", valore: t.id, nome: t.nome, conta: !!(t.effetti || t.piu1), gia: (S.asi || []).some(a => a.feat === t.id),
    pronto: prontoAsi({ ...statoAsi(), mode: "feat", feat: t.id }) } : null;
}

/** Quello del manuale, al posto delle parole scritte a mano: entra nei numeri come se l'avesse dato un livello, e il testo di chi gioca
    resta. info: la voce scritta a mano che se ne va (il terzo pezzo di C.gruppiPrivilegi), se c'era già. */
export function conManuale(C, S, r, testo = "", info = null) {
  const S0 = info ? cambiaPrivilegio(S, info, null) : S;
  const N = r.id === "talento" ? cambiaAsi(S0, null, { feat: r.valore }) : conAggiunta(C, S0, r.id, r.valore, r.classe), t = String(testo || "").trim();
  return t ? conMano(N, "priv", `${r.id === "stile" || r.id === "talento" ? r.id : "scelta"}/${chiaveVoce(r.nome)}`, { t: t.slice(0, 1200) }) : N;
}

/** Quello del manuale che si può prendere al posto di ciò che si scrive: solo se lo si mette dove sta davvero, e non lo si ha già. */
export function delManuale(C, S, nome, dove) {
  const r = riconosci(C, S, nome);
  return r && r.id && !r.gia && r.gruppo === dove ? r : null;
}

/** Un privilegio in più: v = { n, t, dove, max?, riposo?, cosa?, quanto? }. Se nel manuale c'è e non chiede altro, conta come il suo. */
export function aggiungiPrivilegio(C, S, v) {
  const r = delManuale(C, S, v.n, v.dove);
  return nuovoPrivilegio(S, v, r && r.pronto ? conManuale(C, S, r, v.t) : undefined);
}

/** Dove si può mettere un privilegio, da scegliere in un menu: [[titolo, [[posto, nome]]]]. «titolo»: se ne scrive uno nuovo. */
export function postiPrivilegi(C, S) {
  const classi = C.partiDi(S).flatMap(p => [...(p.sottoclasse && p.sub.nome ? [[`${p.id}.${p.sottoclasse}`, p.sub.nome]] : []), [p.id, p.cl.nome]]);
  const corr = Object.values((S.mano || {}).priv || {}).map(c => c.dove), miei = [...new Set([...(S.privilegi || []).map(p => p[2]), ...corr])].filter(d => /^t:/.test(d || ""));
  return [["Dalla classe", classi], ["Dal personaggio", [["stile", "Stile di combattimento"], ["talento", "Talenti"], ["razza", "Razza"], ["background", "Background"]]],
    ["Il resto", [...miei.map(d => [d, d.slice(2)]), ["titolo", "Un titolo scritto da te"], ["altro", "Altro"]]]];
}

/** I gruppi con ogni voce al suo posto. gruppi: [{ id, titolo, voci }] nell'ordine in cui si leggono, anche vuoti; mie: le voci scritte a
    mano. Il posto di una voce è info.dove; una classe che non c'è più lascia le sue voci alla classe madre, o ad «Altro». */
export function alLoroPosto(gruppi, mie) {
  const out = gruppi.map(g => ({ ...g, voci: [] })), titoli = [], altro = { id: "altro", titolo: "Altro", voci: [] };
  const posto = dove => {
    if (/^t:./.test(dove)) { let g = titoli.find(x => x.id === dove); if (!g) titoli.push(g = { id: dove, titolo: dove.slice(2), voci: [] }); return g; }
    return out.find(g => g.id === dove) || out.find(g => g.id === String(dove).split(".")[0]) || altro;
  };
  [...gruppi.flatMap(g => g.voci), ...mie].forEach(([n, t, info]) => { const g = posto(info.dove); g.voci.push([n, t, { ...info, dove: g.id }]); });
  return [...out, ...titoli, altro].filter(g => g.voci.length);
}
