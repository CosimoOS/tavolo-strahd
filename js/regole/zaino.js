/* Lo zaino: sintonia, quantità, togliere un oggetto, metterlo da parte. Funzioni pure, provate da test/zaino.test.js.
   Un oggetto è il testo scritto nello zaino ("Torce ×10"); la sintonia ricorda quel testo, quindi quando
   la quantità cambia va aggiornata insieme. */
import { conMano, manoDi } from "./aMano.js";
import { aggiungiOggetto, quantita, conQuantita } from "./base.js";
import { chiave, indossa } from "./armature.js";
import { neRestano, scortaAlPosto, scortaDi } from "./munizioni.js";
import { CATEGORIE, aCariche, armaDi, armiDi, contiDi, daScrivere, definizione, difesaDi, eOggetto, radici, serve, siIndossa, usoDellOggetto, rarita } from "./oggetti.js";

/** Quanti oggetti magici si possono tenere in sintonia: tre, come dice il manuale, o quanti se ne scrivono a mano. */
export const SINTONIA_MAX = 3;
/* C: le regole del personaggio, per le classi che ne permettono di più (l'artefice) */
export const maxSintonia = (S, C) => (((S || {}).mano || {}).sintonia || {}).max ?? (C && C.sintonie ? C.sintonie(S) : SINTONIA_MAX);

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

/** Lo stesso, sulla scheda: se è una munizione che si conta cambia la sua scorta, e può finire. { t: il testo nuovo, campi } */
export function cambiaQuanti(S, i, d) {
  const m = scortaAlPosto(S, i), q = cambiaQuantita({ inv: S.inv, inSintonia: S.attuned || [] }, i, m ? 0 : d);
  const campi = m ? { inv: S.inv, attuned: S.attuned || [], ...neRestano(S, m.id, m.n + d) } : { inv: q.inv, attuned: q.inSintonia };
  return { t: campi.inv[i], campi };
}

/** Toglie l'oggetto al posto i; la sua sintonia va via solo se non ne resta un altro uguale. tolto: il suo nome. */
export function togliOggetto({ inv, inSintonia }, i) {
  const t = inv[i], resto = inv.filter((_, k) => k !== i);
  return { inv: resto, inSintonia: resto.includes(t) ? inSintonia : inSintonia.filter(x => x !== t), tolto: rigaZaino(t, []).nome };
}

/** Dove sta adesso un oggetto che era al posto i. Mentre la sua pagina è aperta lo zaino può cambiare (un tocco al centro, un'altra finestra
    della stessa scheda, il master): cambia il posto, e anche quanti ce ne sono. −1 se non c'è più. */
export function ritrova(inv, i, t) {
  if (inv[i] === t) return i;
  const uguale = inv.indexOf(t), k = chiave(t); if (uguale >= 0) return uguale;
  return inv[i] != null && chiave(inv[i]) === k ? i : inv.findIndex(x => chiave(x) === k);
}

/** Lo toglie dalla scheda, con ciò che lo riguardava (sintonia, addosso, gli attacchi che si fanno con lui, la scorta di munizioni), se non ne
    resta un altro uguale. { tolto: il nome, campi } */
export function togliDalloZaino(S, i) {
  const m = scortaAlPosto(S, i), k = chiave(S.inv[i]), sue = armiDi(S, S.inv[i]), r = togliOggetto({ inv: S.inv, inSintonia: S.attuned || [] }, i), altro = r.inv.some(t => chiave(t) === k), senza = v => altro ? v : v.filter(x => x !== k);
  return { tolto: r.tolto, campi: { inv: r.inv, attuned: r.inSintonia, ...(Array.isArray(S.indossati) ? { indossati: senza(S.indossati) } : {}), ...(S.addosso ? { addosso: senza(S.addosso) } : {}), ...(!altro && sue.length ? { weapons: S.weapons.filter(w => !sue.includes(w)) } : {}), ...(m ? { munizioni: neRestano(S, m.id, 0).munizioni } : {}) } };
}

/** Cosa mostra la riga di un oggetto: il nome con la maiuscola, quanti sono, se è in sintonia. */
export function rigaZaino(t, inSintonia) {
  const q = quantita(t);
  return { nome: q.nome.charAt(0).toUpperCase() + q.nome.slice(1), n: q.n, sintonia: inSintonia.includes(t) };
}

/* ---------- le righe da mostrare ---------- */
const inFila = v => v.filter(Boolean).join(" · ");
const dado = ([n, f, piu]) => `${n}d${f}${piu ? ` + ${piu}` : ""}`;
/** Che difesa dà, in poche parole: «CA 14 + Destrezza, fino a +2», «+2 alla CA». */
export const difesaInBreve = x => x.tipo === "scudo" ? `+${x.base + x.bonus} alla CA` : `CA ${x.base + x.bonus}${x.des === "si" ? " + Destrezza" : x.des === "max2" ? " + Destrezza, fino a +2" : ""}`;
/* le righe piccole: ci sono solo quando dicono qualcosa che dal nome non si capisce. accanto è quella da mettere dove si legge anche la
   descrizione, che i numeri di un'armatura o di una pozione li dice già */
function righePiccole(d, dif, manca, uso) {
  if (!d) return { sotto: dif ? difesaInBreve(dif) : "da descrivere", accanto: dif ? difesaInBreve(dif) : "", resto: "" };
  const speciale = aCariche(d), dice = dif ? difesaInBreve(dif) : d.bevi && d.bevi.cura ? `Cura ${dado(d.bevi.cura)} PF` : "", che = speciale && (d.raro || d.tipo !== "altro") ? CATEGORIE[d.tipo] || "" : "";
  const parola = uso && (speciale ? ["carica", "cariche"] : ["uso", "usi"]), restano = !uso ? "" : uso.max > 1 ? `${uso.restano} ${parola[uso.restano === 1 ? 0 : 1]} su ${uso.max}` : uso.restano ? "" : "già usato";
  const resto = [manca === "sintonia" && "richiede sintonia", restano];
  return { sotto: inFila([dice || che, !dice && rarita(d), ...resto]), accanto: inFila([che, rarita(d), ...resto]), resto: inFila(resto) };
}
/** Lo zaino riga per riga: { i: il suo posto, t: il testo, k: la chiave, nome, n: quanti, d: che cos'è (null se non si sa), testo: la sua
    descrizione, sotto: la riga piccola, accanto: la riga piccola dove si legge anche la descrizione, resto: solo quello che le manca e le
    cariche che ha, sintonia, addosso, indossa: vero se è
    una cosa che si indossa, arma: vero se ci si attacca, serve: che cosa gli manca per contare, uso: { k, max, restano },
    scorta: l'id della scorta di munizioni che lo conta (allora n è il suo numero, e può essere zero) }. */
export const righeZaino = S => (S.inv || []).map((t, i) => {
  const k = chiave(t), d = definizione(S, t), r = rigaZaino(t, S.attuned || []), dif = difesaDi(S, t), manca = serve(S, t), uso = usoDellOggetto(S, t), m = scortaAlPosto(S, i), piccole = righePiccole(d, dif, manca, uso), finite = m && !m.n && "finite";
  return { i, t, k, nome: r.nome, n: m ? m.n : r.n, scorta: m ? m.id : "", d, testo: (d && d.t) || "", sotto: inFila([finite, piccole.sotto]), accanto: inFila([finite, piccole.accanto]), resto: piccole.resto, sintonia: r.sintonia, addosso: [...(S.indossati || []), ...(S.addosso || [])].includes(k), indossa: !!dif || siIndossa(d), arma: !m && !dif && (!!armaDi(S, t) || armiDi(S, t).length > 0), serve: manca, uso };
});
/** Le armi che stanno solo tra gli attacchi: chi ci attacca le ha con sé, anche se nello zaino non le ha mai scritte. Righe come le altre, con i: -1 e
    atk: l'attacco da aprire al posto dell'oggetto, che non c'è. */
export function armiFuori(S) {
  const armi = S.weapons || [], viste = new Set((S.inv || []).flatMap(t => armiDi(S, t))), sole = new Set();
  /* dal nome più corto: «Arco lungo · freccia +1» è lo stesso arco di «Arco lungo» */
  [...armi].sort((a, b) => a.n.length - b.n.length).forEach(w => { if (viste.has(w) || !eOggetto(S, w.n)) return; sole.add(w); viste.add(w); armiDi(S, w.n).forEach(x => viste.add(x)); });
  return armi.filter(w => sole.has(w)).map(w => ({ i: -1, atk: w.id, t: w.n, k: chiave(w.n), nome: rigaZaino(w.n, []).nome, n: 1, scorta: "", d: definizione(S, w.n), testo: "", sotto: "", accanto: "", resto: "", sintonia: false, addosso: false, indossa: false, arma: true, serve: "", uso: null }));
}
/** In due gruppi: ciò che ha addosso o in sintonia, e il resto. */
export const gruppiZaino = S => { const v = righeZaino(S), su = r => r.addosso || r.sintonia; return { addosso: v.filter(su), zaino: v.filter(r => !su(r)) }; };

/** Lo indossa, o lo toglie se lo ha addosso. { nome, messo, campi }. Armature e scudi fanno la CA; il resto conta solo se è addosso. */
export function indossaOggetto(S, i) {
  const t = S.inv[i], k = chiave(t), nome = rigaZaino(t, []).nome;
  if (difesaDi(S, t)) { const indossati = indossa(S.indossati || [], t, x => difesaDi(S, x)); return { nome, messo: indossati.includes(k), campi: { indossati } }; }
  const prima = S.addosso || [], messo = !prima.includes(k);
  return { nome, messo, campi: { addosso: messo ? [...prima, k] : prima.filter(x => x !== k) } };
}
/** Lo mette nello zaino: un nome scritto a mano o uno dell'elenco. Se c'è già, al singolare o al plurale, ne aumenta il numero (e resta in
    sintonia); una dotazione si apre in ciò che contiene. Le munizioni che si contano si aggiungono alla loro scorta. */
export function aggiungiAlloZaino(S, che) {
  const nomi = (typeof che === "string" ? [che] : che.dentro || [che.n]).map(t => t.replace(/\s+/g, " ").trim().slice(0, 80)).filter(Boolean);
  let attuned = S.attuned || [];
  const inv = nomi.reduce((v, t) => {
    const q = quantita(t), r = radici(q.nome), i = r ? v.findIndex(x => radici(quantita(x).nome) === r) : -1, dopo = aggiungiOggetto(v, i < 0 ? t : conQuantita(quantita(v[i]).nome, q.n));
    if (i >= 0) attuned = attuned.map(x => x === v[i] ? dopo[i] : x);
    return dopo;
  }, S.inv || []);
  const scorte = nomi.reduce((N, t) => { const m = scortaDi(N, t); return m ? { ...N, ...neRestano(N, m.id, m.n + quantita(t).n) } : N; }, { ...S, inv });
  return { nomi, campi: { inv: scorte.inv, ...((S.attuned || []).some((x, i) => x !== attuned[i]) ? { attuned } : {}), ...(scorte.munizioni !== S.munizioni ? { munizioni: scorte.munizioni } : {}) } };
}

/* ---------- da parte ----------
   Un oggetto perso, rubato o prestato può tornare: invece di toglierlo si mette da parte, e si ricorda com'era.
   S.daParte = [{ id, t: il testo nello zaino, posto: dov'era (-1: era solo un'arma tra gli attacchi), sintonia, indossato,
                  armi: [{ posto, a: l'attacco con il suo nome }], dal, scorta: { id, n } se erano munizioni contate }]
   Finché è da parte non conta niente di suo: CA, sintonia, incantesimi, effetti legati a lui, attacco. */
const inserisci = (v, i, x) => { const n = v.slice(); n.splice(Math.max(0, i), 0, x); return n; };

/** Mette da parte l'oggetto al posto i dello zaino, o l'attacco con quell'id (e il suo oggetto, se è nello zaino).
    Restituisce { nome, campi: ciò che cambia nella scheda }. Se resta un altro oggetto uguale, sintonia e attacco restano a lui. */
export function mettiDaParte(S, { i = -1, arma = null }, dal = 0) {
  const inv = S.inv || [], armi = S.weapons || [], sua = arma ? armi.find(x => x.id === arma) : null;
  if (sua && i < 0) i = inv.findIndex(x => chiave(x) === chiave(sua.n));
  const t = i >= 0 ? inv[i] : sua.n, k = chiave(t), resto = inv.filter((_, n) => n !== i), altro = resto.some(x => chiave(x) === k);
  const m = i >= 0 ? scortaAlPosto(S, i) : null, sue = armiDi(S, t), vanno = armi.map((a, posto) => ({ posto, a })).filter(({ a }) => a === sua || (!altro && i >= 0 && sue.includes(a)));
  const voce = { id: "p" + (Math.max(0, ...(S.daParte || []).map(x => +x.id.slice(1) || 0)) + 1), t, posto: i,
    sintonia: !altro && (S.attuned || []).includes(t), indossato: !altro && [...(S.indossati || []), ...(S.addosso || [])].includes(k), armi: vanno, dal, ...(m ? { scorta: { id: m.id, n: m.n } } : {}) };
  return { nome: rigaZaino(t, []).nome, campi: {
    inv: resto, attuned: altro ? S.attuned || [] : (S.attuned || []).filter(x => x !== t), weapons: armi.filter(a => !vanno.some(v => v.a === a)),
    ...(Array.isArray(S.indossati) ? { indossati: altro ? S.indossati : S.indossati.filter(x => x !== k) } : {}), ...(S.addosso ? { addosso: altro ? S.addosso : S.addosso.filter(x => x !== k) } : {}), daParte: [...(S.daParte || []), voce], ...(m ? { munizioni: neRestano(S, m.id, 0).munizioni } : {}) } };
}
/** Lo riprende com'era: di nuovo nello zaino, addosso, in sintonia (se c'è posto), con il suo attacco. null se non c'è. */
export function riprendi(S, id, C) {
  const v = (S.daParte || []).find(x => x.id === id); if (!v) return null;
  const k = chiave(v.t), attuned = S.attuned || [], posto = attuned.length < maxSintonia(S, C), giaDentro = attuned.includes(v.t);
  /* un'armatura o uno scudo tornano tra ciò che fa la CA, il resto (un mantello, degli occhiali) tra ciò che si ha addosso */
  const veste = !!difesaDi(S, v.t), sintonia = v.sintonia && (giaDentro || posto), indossato = v.indossato && (!veste || Array.isArray(S.indossati));
  return { nome: rigaZaino(v.t, []).nome, sintonia, indossato, sintoniaPiena: v.sintonia && !sintonia, campi: {
    inv: v.posto < 0 ? S.inv || [] : inserisci(S.inv || [], v.posto, v.t), attuned: sintonia && !giaDentro ? [...attuned, v.t] : attuned,
    weapons: v.armi.reduce((armi, x) => armi.some(a => a.id === x.a.id) ? armi : inserisci(armi, x.posto, x.a), S.weapons || []),
    ...(indossato && !veste ? { addosso: [...(S.addosso || []).filter(x => x !== k), k] } : {}),
    ...(Array.isArray(S.indossati) ? { indossati: indossato && veste && !S.indossati.includes(k) ? indossa(S.indossati, k, x => difesaDi(S, x)) : S.indossati } : {}),
    daParte: S.daParte.filter(x => x !== v), ...(v.scorta && (S.munizioni || []).some(m => m.id === v.scorta.id) ? { munizioni: S.munizioni.map(m => m.id === v.scorta.id ? { ...m, n: m.n + v.scorta.n } : m) } : {}) } };
}
/** Non tornerà più: ciò che resta da parte senza di lui. */
export const scorda = (S, id) => (S.daParte || []).filter(x => x.id !== id);

/* ---------- il nome ----------
   A un oggetto sono legate tante cose, tutte tramite il nome: la sintonia, l'essere addosso, l'attacco, gli effetti, ciò che si è scritto di lui. */
/* la stessa descrizione, comunque si chiami */
const stessaCosa = (a, b) => JSON.stringify({ ...a, n: "" }) === JSON.stringify({ ...b, n: "" });
/** Cambia nome all'oggetto al posto i, con tutto quello che gli è legato. Se con il nome nuovo l'app non saprebbe più che cos'è, se lo ricorda. */
export function rinominaOggetto(S, i, nome) {
  const nuovo = String(nome || "").replace(/\s+/g, " ").trim().slice(0, 80), t = (S.inv || [])[i]; if (!nuovo || t == null) return S;
  const testo = conQuantita(nuovo, quantita(t).n), k = chiave(t), k2 = chiave(testo); if (testo === t) return S;
  const cambia = v => v && v.map(x => x === k ? k2 : x), d = definizione(S, t), oggetti = { ...(S.oggetti || {}) }, mio = oggetti[k];
  const m = scortaAlPosto(S, i), N = { ...S, ...(m ? { munizioni: S.munizioni.map(x => x === m ? { ...x, nome: nuovo.slice(0, 40) } : x) } : {}), inv: S.inv.map((x, n) => n === i ? testo : x), attuned: (S.attuned || []).map(x => x === t ? testo : x), weapons: (S.weapons || []).map(a => chiave(a.n) === k ? { ...a, n: nuovo } : a),
    ...(S.indossati ? { indossati: cambia(S.indossati) } : {}), ...(S.addosso ? { addosso: cambia(S.addosso) } : {}), effetti: (S.effetti || []).map(e => e.oggetto === k ? { ...e, oggetto: k2 } : e),
    /* e resta nella sezione in cui era stato messo (regole/sezioni.js) */
    ...(S.dove && S.dove[k] ? { dove: Object.fromEntries(Object.entries(S.dove).map(([x, v]) => [x === k ? k2 : x, v])) } : {}) };
  if (k === k2) return N;
  if (mio) { delete oggetti[k]; oggetti[k2] = { ...mio, n: nuovo }; }
  else if (d && !stessaCosa(definizione(N, testo), d)) oggetti[k2] = { ...daScrivere(S, t), n: nuovo };
  /* gli usi già spesi, e quanti ne ha se li si è corretti, seguono il nome nuovo; il conto vecchio resta a zero */
  let M = Object.keys(oggetti).length || S.oggetti ? { ...N, oggetti } : N; const prima = contiDi(k, d), dopo = contiDi(k2, definizione(M, testo));
  prima.forEach((c, i) => {
    if (!dopo[i] || dopo[i] === c) return;
    if (S[c]) M = { ...M, [dopo[i]]: S[c], [c]: 0 };
    if (manoDi(S, "ris", c)) M = conMano(conMano(M, "ris", dopo[i], manoDi(S, "ris", c)), "ris", c, null);
  });
  return M;
}
