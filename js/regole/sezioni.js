/* Lo zaino diviso in sezioni, come le vuole chi gioca. Funzioni pure, provate da test/sezioni.test.js.
     S.sezioni = [{ id, nome }]          le sezioni, nel loro ordine; se non c'è valgono le quattro di partenza
     S.dove    = { chiave: id }          solo le cose spostate a mano: le altre stanno nella sezione del loro tipo
   Una cosa non può mai restare fuori: se la sua sezione non c'è più torna in quella del suo tipo, o nella prima rimasta. */
import { chiave } from "./armature.js";
import { difesaDi } from "./oggetti.js";
import { scortaDi } from "./munizioni.js";
import { armiFuori, righeZaino } from "./zaino.js";

export const SEZIONI = [{ id: "armatura", nome: "Armatura" }, { id: "armi", nome: "Armi" }, { id: "zaino", nome: "Nello zaino" }, { id: "altro", nome: "Altro" }];
const pulito = t => String(t || "").replace(/\s+/g, " ").trim().slice(0, 40);
export function sezioniDi(S) {
  const v = Array.isArray(S.sezioni) ? S.sezioni.filter(s => s && typeof s.id === "string" && pulito(s.nome)) : [];
  return v.length ? v.map(s => ({ id: s.id, nome: pulito(s.nome) })) : SEZIONI;
}
/* il tipo di una cosa: ciò che difende, ciò con cui si attacca, il resto; e in «Altro» quello che l'app non conosce */
const diTipo = (S, r) => difesaDi(S, r.t) ? "armatura" : r.arma || scortaDi(S, r.t) || (r.d && r.d.tipo === "munizioni") ? "armi" : r.d ? "zaino" : "altro";
const suo = (S, r, l) => { const t = diTipo(S, r), c = id => l.some(s => s.id === id); return c(t) ? t : c("zaino") ? "zaino" : l[0].id; };
/** La sezione in cui sta una riga dello zaino. */
export function sezioneDi(S, r, l = sezioniDi(S)) { const scelta = (S.dove || {})[r.k]; return typeof scelta === "string" && l.some(s => s.id === scelta) ? scelta : suo(S, r, l); }
/* due voci uguali di una cosa che si impugna o si indossa (le due spade corte) sono una riga sola: il loro interruttore è uno */
const unite = v => v.reduce((a, r) => { const u = (r.arma || r.indossa) && a.find(x => x.k === r.k); if (u) u.n += r.n; else a.push({ ...r }); return a; }, []);
/** Tutto l'inventario: [{ id, nome, righe }]. Ci sono anche le armi scritte solo tra gli attacchi. */
export function zainoASezioni(S) {
  const l = sezioniDi(S), righe = unite([...righeZaino(S), ...armiFuori(S)]).map(r => ({ ...r, sezione: sezioneDi(S, r, l) }));
  return l.map(s => ({ ...s, righe: righe.filter(r => r.sezione === s.id) }));
}
/** Sposta una cosa (il suo testo nello zaino) in una sezione. */
export function mettiIn(S, t, id) {
  const l = sezioniDi(S); if (!l.some(s => s.id === id)) return S;
  const k = chiave(t), dove = { ...(S.dove && typeof S.dove === "object" ? S.dove : {}) }, r = righeZaino({ ...S, inv: [t] })[0];
  if (suo(S, r, l) === id) delete dove[k]; else dove[k] = id;
  return { ...S, dove };
}
export function nuovaSezione(S, nome) {
  const n = pulito(nome); if (!n) return S; const l = sezioniDi(S);
  let i = 1; const ids = new Set([...l.map(s => s.id), ...Object.values(S.dove || {}), ...SEZIONI.map(s => s.id)]); while (ids.has(`s${i}`)) i++;
  return { ...S, sezioni: [...l, { id: `s${i}`, nome: n }] };
}
export function rinominaSezione(S, id, nome) { const n = pulito(nome); return n ? { ...S, sezioni: sezioniDi(S).map(s => s.id === id ? { ...s, nome: n } : s) } : S; }
export function spostaSezione(S, id, verso) {
  const l = sezioniDi(S).slice(), i = l.findIndex(s => s.id === id), j = i + verso; if (i < 0 || j < 0 || j >= l.length) return S;
  [l[i], l[j]] = [l[j], l[i]]; return { ...S, sezioni: l };
}
/** Toglie una sezione; l'ultima resta. Le cose che c'erano dentro tornano al posto del loro tipo. */
export function togliSezione(S, id) {
  const l = sezioniDi(S), n = l.filter(s => s.id !== id); if (!n.length || n.length === l.length) return S;
  return { ...S, sezioni: n, dove: Object.fromEntries(Object.entries(S.dove || {}).filter(([, v]) => v !== id)) };
}
/** Le sezioni divise in due colonne alte più o meno uguali, nello stesso ordine. prima: quanto è alto ciò che sta sopra alla prima colonna. */
export function dueColonne(sez, prima = 0) {
  const h = sez.map((s, i) => (i ? 0 : prima) + 80 + Math.max(24, s.righe.reduce((a, r) => a + (r.arma || r.indossa || r.sotto || r.sintonia || r.comando || r.detto ? 62 : 48), 0))), tot = h.reduce((a, b) => a + b, 0);
  let dove = 1, meglio = Infinity, s = 0;
  h.slice(0, -1).forEach((x, i) => { s += x; const d = Math.max(s, tot - s); if (d < meglio) { meglio = d; dove = i + 1; } });
  return [sez.slice(0, dove), sez.slice(dove)].filter(x => x.length);
}
