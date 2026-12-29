/* Lo zaino: sintonia, quantità, togliere un oggetto, metterlo da parte. Funzioni pure, provate da test/zaino.test.js.
   Un oggetto è il testo scritto nello zaino ("Torce ×10"); la sintonia ricorda quel testo, quindi quando
   la quantità cambia va aggiornata insieme. */
import { quantita, conQuantita } from "./base.js";
import { chiave, indossa } from "./armature.js";

/** Quanti oggetti magici si possono tenere in sintonia: tre, come dice il manuale, o quanti se ne scrivono a mano. */
export const SINTONIA_MAX = 3;
export const maxSintonia = S => (((S || {}).mano || {}).sintonia || {}).max ?? SINTONIA_MAX;

/** Mette o toglie la sintonia. esito: "messa", "tolta", oppure "piena" se non c'è più posto (e non cambia niente). */
export function cambiaSintonia(inSintonia, oggetto, max = SINTONIA_MAX) {
  if (inSintonia.includes(oggetto)) return { inSintonia: inSintonia.filter(t => t !== oggetto), esito: "tolta" };
  if (inSintonia.length >= max) return { inSintonia, esito: "piena" };
  return { inSintonia: [...inSintonia, oggetto], esito: "messa" };
}

/** Uno in più o uno in meno dell'oggetto al posto i; mai sotto uno (per toglierlo c'è togliOggetto). */
export function cambiaQuantita({ inv, inSintonia }, i, d) {
  const vecchio = inv[i], q = quantita(vecchio), nuovo = conQuantita(q.nome, Math.max(1, q.n + d));
  return { inv: inv.map((t, k) => k === i ? nuovo : t), inSintonia: inSintonia.map(t => t === vecchio ? nuovo : t) };
}

/** Toglie l'oggetto al posto i; la sua sintonia va via solo se non ne resta un altro uguale. tolto: il suo nome. */
export function togliOggetto({ inv, inSintonia }, i) {
  const t = inv[i], resto = inv.filter((_, k) => k !== i);
  return { inv: resto, inSintonia: resto.includes(t) ? inSintonia : inSintonia.filter(x => x !== t), tolto: rigaZaino(t, []).nome };
}

/** Cosa mostra la riga di un oggetto: il nome con la maiuscola, quanti sono, se è in sintonia. */
export function rigaZaino(t, inSintonia) {
  const q = quantita(t);
  return { nome: q.nome.charAt(0).toUpperCase() + q.nome.slice(1), n: q.n, sintonia: inSintonia.includes(t) };
}

/* ---------- da parte ----------
   Un oggetto perso, rubato o prestato può tornare: invece di toglierlo si mette da parte, e si ricorda com'era.
   S.daParte = [{ id, t: il testo nello zaino, posto: dov'era (-1: era solo un'arma tra gli attacchi), sintonia, indossato,
                  armi: [{ posto, a: l'attacco con il suo nome }], dal }]
   Finché è da parte non conta niente di suo: CA, sintonia, incantesimi, effetti legati a lui, attacco. */
const inserisci = (v, i, x) => { const n = v.slice(); n.splice(Math.max(0, i), 0, x); return n; };

/** Mette da parte l'oggetto al posto i dello zaino, o l'attacco con quell'id (e il suo oggetto, se è nello zaino).
    Restituisce { nome, campi: ciò che cambia nella scheda }. Se resta un altro oggetto uguale, sintonia e attacco restano a lui. */
export function mettiDaParte(S, { i = -1, arma = null }, dal = 0) {
  const inv = S.inv || [], armi = S.weapons || [], sua = arma ? armi.find(x => x.id === arma) : null;
  if (sua && i < 0) i = inv.findIndex(x => chiave(x) === chiave(sua.n));
  const t = i >= 0 ? inv[i] : sua.n, k = chiave(t), resto = inv.filter((_, n) => n !== i), altro = resto.some(x => chiave(x) === k);
  const vanno = armi.map((a, posto) => ({ posto, a })).filter(({ a }) => a === sua || (!altro && i >= 0 && chiave(a.n) === k));
  const voce = { id: "p" + (Math.max(0, ...(S.daParte || []).map(x => +x.id.slice(1) || 0)) + 1), t, posto: i,
    sintonia: !altro && (S.attuned || []).includes(t), indossato: !altro && (S.indossati || []).includes(k), armi: vanno, dal };
  return { nome: rigaZaino(t, []).nome, campi: {
    inv: resto, attuned: altro ? S.attuned || [] : (S.attuned || []).filter(x => x !== t), weapons: armi.filter(a => !vanno.some(v => v.a === a)),
    ...(Array.isArray(S.indossati) ? { indossati: altro ? S.indossati : S.indossati.filter(x => x !== k) } : {}), daParte: [...(S.daParte || []), voce] } };
}
/** Lo riprende com'era: di nuovo nello zaino, addosso, in sintonia (se c'è posto), con il suo attacco. null se non c'è. */
export function riprendi(S, id) {
  const v = (S.daParte || []).find(x => x.id === id); if (!v) return null;
  const k = chiave(v.t), attuned = S.attuned || [], posto = attuned.length < maxSintonia(S), giaDentro = attuned.includes(v.t);
  const sintonia = v.sintonia && (giaDentro || posto), indossato = v.indossato && Array.isArray(S.indossati);
  return { nome: rigaZaino(v.t, []).nome, sintonia, indossato, sintoniaPiena: v.sintonia && !sintonia, campi: {
    inv: v.posto < 0 ? S.inv || [] : inserisci(S.inv || [], v.posto, v.t), attuned: sintonia && !giaDentro ? [...attuned, v.t] : attuned,
    weapons: v.armi.reduce((armi, x) => armi.some(a => a.id === x.a.id) ? armi : inserisci(armi, x.posto, x.a), S.weapons || []),
    ...(Array.isArray(S.indossati) ? { indossati: indossato && !S.indossati.includes(k) ? indossa(S.indossati, k) : S.indossati } : {}),
    daParte: S.daParte.filter(x => x !== v) } };
}
/** Non tornerà più: ciò che resta da parte senza di lui. */
export const scorda = (S, id) => (S.daParte || []).filter(x => x.id !== id);
