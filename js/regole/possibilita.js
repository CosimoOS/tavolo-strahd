/* La pagina «Tocca a te»: che cosa può fare un personaggio nel suo turno, diviso per momento.
   Funzioni pure, provate da test/possibilita.test.js. I dati vengono dalla scheda (js/regole/datiTurno.js).

   Le sezioni, nell'ordine in cui si gioca un turno:
     prima        ciò che va fatto PRIMA di tirare per colpire (Marchio del cacciatore, Voto di inimicizia, le punizioni…)
     armi         gli attacchi con le armi · incantesimi: quelli che attaccano · manovre: ciò che si fa al posto di un attacco
     colpisci     quando un colpo è andato a segno (Punizione divina, Attacco furtivo…)
     bonus        il resto delle azioni bonus
     altri        gli altri incantesimi che costano l'azione · azioni: privilegi, oggetti e le azioni di tutti
     reazioni     ciò che si può fare anche nel turno degli altri
     sempre       ciò che non costa niente e si usa quando serve (Ispirazione, Fortunato…)

   Una voce: { id, nome, testo, tipo, costo, liv, conc, vuole, slot, uso, num, disponibile, perche, … }
     tipo         "incantesimo" | "privilegio" | "oggetto" | "comune"
     costo        "azione" | "bonus" | "reazione" | "attacco" | null (non costa niente)
     vuole        "bersaglio" | "arma": prima di usarla bisogna dire su chi, o su che cosa
     slot         [{ liv, max, liberi, danni? }] gli slot con cui si può lanciare · uso: { k, nome, restano, max, costo, punti?, tetto? }
     uso.insieme  { k, nome, restano, costo } un'altra risorsa che la voce spende nello stesso momento
     rende        [{ liv, … }] gli slot spesi tra cui sceglierne uno che torna libero (Imbrigliare il potere divino)
     interrompe   la concentrazione che finirebbe usandola · sposta: il Marchio passa a un altro bersaglio, senza slot
     segna        usandola si scrive qualcosa sulla scheda (se no è solo un promemoria) */
import { comeSiLancia } from "./magia.js";
import { statoTurno, contoTurno, impetuosaPronta, dopoAttacco, dopoAzione, dopoBonus, puoIncantesimo } from "./turno.js";
import { EFFETTI, attiva } from "./effetti.js";
import { dado, quantita } from "./base.js";
import { posti, tocca } from "./losanghe.js";

/* ---------- in che momento serve una cosa ---------- */
/** Il nome senza «Talento: », «Stile di combattimento: », «Supplica: »… e senza gli usi tra parentesi in fondo. */
export const nomePulito = n => String(n || "").replace(/^(Talento|Stile di combattimento|Supplica|Dono del patto): /, "").replace(/ \([^)]*\)$/, "").trim();

/* la concentrazione si chiama con il nome dell'effetto, senza «Incanalare divinità: » davanti */
const senzaCanale = n => n.replace(/^Incanalare divinità: /, "");

/* dove il testo non basta a capirlo, lo si dice qui. null: vale sempre da solo, o la pagina lo conta già da un'altra parte */
const A_MANO = {
  "Attacco irruento": "prima", "Lama infuocata": "prima", "Abito ultraterreno": "prima", "Avvelenatore": "prima",
  "Maestro d'armi possenti": "prima", "Tiratore scelto": "prima",
  "Colpo di fortuna": "colpisci",
  "Compagno del ranger": "azione", "Guaritore": "azione", "Raffica": "azione", "Attacco turbinante": "azione",
  "Vendicatore implacabile": "reazione", "Incantatore da guerra": "reazione",
  "Fortunato": "sempre", "Indomito": "sempre", "Indomabile": "sempre", "Fortuna dell'Oscuro": "sempre", "Carica arcana": "sempre",
  "Tutt'uno con le ombre": "azione", "Patto della Lama": "azione",
  "Punizione divina": null, "Punizione divina migliorata": null,   // la punizione ha la sua voce con gli slot, e quella migliorata è già nella nota dell'attacco
  "Attacco extra": null, "Azione impetuosa": null, "Patto della Catena": null,
  /* chierico: ciò che cambia un tiro già in corso, o che è un altro a fare */
  "Incanalare divinità: Ira distruttiva": "sempre", "Incanalare divinità: Colpo guidato": "sempre", "Colpo fulminante": "sempre", "Voce dell'autorità": "sempre",
  "Chiamata alla caccia": "prima",                       // quando si entra in ira
  "Portento": "sempre", "Incantesimi dalla mente": "sempre", "Calamo incantato": null,   // mago
  "Mira focalizzata": "sempre", "Sintonia elementale": null,   // monaco: il ki dopo un colpo mancato, i giochi con gli elementi
  "Ispirazione da combattimento": null, "Ispirazione magica": null,   // sono di chi ha il dado
  "Imboscata": null, "Presenza imponente": null, "Valutazione tattica": null,   // manovre per le prove e per l'iniziativa
  "Maree del caos": "sempre", "Guida magica": "sempre", "Stregoneria psionica": "sempre",   // stregone: cambiano un tiro, o il prezzo di un incantesimo
  "Pugnale velenoso": "azione", "Lama del sole": "prima", "Lingua di fuoco": "prima", "Bastone del colpire": "colpisci", "Bastone dell'avvizzimento": "colpisci",   // oggetti
  "Patto del Talismano": "sempre", "Protezione del talismano": "sempre", "Dono del protettore": "sempre", "Santuario del recipiente": null,   // warlock: servono a chi porta il talismano, o quando si è nel recipiente
};
/* un'azione bonus che cambia i colpi va fatta prima di tirare: farla dopo l'attacco la spreca */
const PREPARA = /prossimo (colpo|attacco)|ogni (tuo )?(colpo|attacco)|tiri per colpire|i tuoi (colpi|attacchi)|per colpire e per i danni|danni con (le |un')arm|vantaggio a un attacco con arma/i;
const COLPISCI = /quando colpisci|una volta per turno|chi colpisci|con danni (perforanti|taglienti|contundenti)/i;

/* i modi di fare che si sono scelti uno per uno e si pagano (metamagia, manovre, discipline): se il testo non dice quando, valgono quando servono */
const SCELTI = /^(Metamagia|Manovra|Disciplina): /;

/** In che momento del turno serve: "prima" | "colpisci" | "bonus" | "azione" | "reazione" | "sempre", o null se in un turno
    non c'è niente da fare. inc: l'incantesimo, se lo è (il suo tempo di lancio è un dato, non si legge dal testo). */
export function momento(nome, testo = "", inc = null) {
  const n = nomePulito(nome), corto = n.replace(SCELTI, ""), t = String(testo || "");
  if (corto in A_MANO) return A_MANO[corto];
  if (inc) {
    const come = comeSiLancia(inc);
    if (come === "Azione bonus") return PREPARA.test(t) ? "prima" : "bonus";
    if (/^quando\b/i.test(come)) return COLPISCI.test(come) ? "colpisci" : "sempre";   // il potere di un oggetto che scatta da solo: costa le sue cariche, non un'azione
    return come === "Reazione" ? "reazione" : /^(1 )?azione/i.test(come) ? "azione" : null;
  }
  const inTesta = t.split(/[:.·]/)[0];
  if (/\breazione\b/i.test(inTesta)) return "reazione";
  if (/\bazione bonus\b/i.test(inTesta)) return PREPARA.test(t) ? "prima" : "bonus";
  if (/^azione\b|, azione\b/i.test(inTesta)) return "azione";
  if (/^prima di\b/i.test(inTesta)) return "prima";
  if (COLPISCI.test(inTesta)) return "colpisci";
  if (/\bazione bonus\b/i.test(t)) return "bonus";
  if (/\breazione\b/i.test(t)) return "reazione";
  if (COLPISCI.test(t)) return "colpisci";
  return SCELTI.test(n) ? "sempre" : null;
}

/** Il testo senza il costo in testa, che si legge già dalla sezione, e senza «· riposo lungo» in fondo: nel turno conta quanti
    usi restano. «1 ki, azione bonus: …» resta com'è: quel costo serve. */
export const senzaCosto = testo => maiuscola(String(testo || "").replace(/^(azione bonus|reazione|azione)( e\b|\s*[:,·]|\.)\s*/i, "")
  .replace(/(\.|\s*·)\s*riposo (?:breve|lungo)\.?$/i, (_, prima) => prima === "." ? "." : "").trim());
const maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);
/* se prima dei due punti c'è soltanto il prezzo (la risorsa, l'azione, uno slot, i punti ki) si toglie anche quello: sta accanto al nome.
   «un dado di superiorità» si toglie sempre, anche in mezzo ad altro; «3 volte per riposo lungo.» in fondo, se gli usi sono contati */
function senzaPrezzo(testo, { nome: risorsa = "", una = "" } = {}) {
  const intero = senzaCosto(risorsa ? String(testo || "").replace(/ (una volta|\d+ volte) per riposo (breve|lungo)\.$/i, "") : testo), fin = intero.indexOf(":"); if (fin < 0) return intero;
  const testa = una ? intero.slice(0, fin).replace(new RegExp(`(^|, | e )una? ${una}`, "i"), "") : intero.slice(0, fin);
  const t = maiuscola((testa ? testa + intero.slice(fin) : intero.slice(fin + 1)).trim()), i = testa ? testa.length : -1; if (i < 0) return t;
  const resto = t.slice(0, i).toLowerCase().replace(/(da \d+ a )?\d+ (ki|punt[oi] stregoneria)/g, "").replace(risorsa.toLowerCase(), "").replace(/azione bonus|reazione|azione|uno slot|\be\b|[,\s]/g, "");
  return resto ? t : maiuscola(t.slice(i + 1).trim());
}

/* ---------- gli attacchi del turno ---------- */
/** Un attacco fatto: come dopoAttacco, e in più tiene il conto (serve per annullarlo e per le losanghe). */
export function conAttacco(az, chiave, perAzione = 1) {
  const t = dopoAttacco(az, chiave, perAzione);
  return { ...t, attacchi: (t.attacchi || 0) + 1 };
}
/** L'ultimo attacco segnato per sbaglio: torna indietro. Se era il primo della sua azione, torna libera anche l'azione. */
export function senzaAttacco(az, chiave, perAzione = 1) {
  const t = contoTurno(az, chiave), n = t.attacchi || 0, per = Math.max(1, perAzione);
  if (!n) return t;
  if ((n - 1) % per === 0) return { ...t, attacchi: n - 1, azioni: Math.max(0, t.azioni - 1), restano: 0 };
  return { ...t, attacchi: n - 1, restano: Math.min(per - 1, t.restano + 1) };
}
/** Quanti attacchi sono stati fatti e quanti se ne possono fare in tutto, contando le azioni ancora libere. */
export function attacchiDelTurno(az, chiave, perAzione = 1) {
  const s = statoTurno(az, chiave, perAzione), fatti = s.attacchi || 0;
  return { fatti, tot: fatti + (s.raggi ? 0 : s.restano) + s.azioniLibere * s.perAzione };
}

/** Quali losanghe degli attacchi sono piene: quelle toccate, e per gli attacchi fatti col loro pulsante le ultime a destra. */
export function attacchiSegnati(az, chiave, perAzione = 1) {
  const { fatti, tot } = attacchiDelTurno(az, chiave, perAzione);
  return posti(contoTurno(az, chiave).segni, fatti, tot);
}
/** Toccata la losanga i: un attacco fatto in più o in meno, e cambia solo quella. */
export function toccaAttacco(az, chiave, perAzione, i) {
  const { fatti, tot } = attacchiDelTurno(az, chiave, perAzione), segni = tocca(contoTurno(az, chiave).segni, fatti, tot, i);
  return { ...(segni.length > fatti ? conAttacco : senzaAttacco)(az, chiave, perAzione), segni };
}

/* ---------- le voci ---------- */
const chiaveDi = n => n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** I dadi scritti: «2d8+1d6», «1d8+5». */
export const dadi = parti => parti.map(dado).join("+");
/** Di che tipo sono: «taglienti», «taglienti e fuoco». */
export const tipi = parti => [...new Set(parti.map(p => p.t).filter(Boolean))].join(" e ");

/* cosa aggiunge ai colpi con un'arma la concentrazione in corso */
const SUI_COLPI = { "Marchio del cacciatore": "+1d6", "Sortilegio": "+1d6", "Favore divino": "+1d4", "Sudario spirituale": "+1d8", "Manto del crociato": "+1d4", "Arma elementale": "+1d4" };
/* le condizioni che non cambiano niente di ciò che si fa nel turno */
const SENZA_PESO = ["Assordato"];
const FERMO = ["Incapacitato", "Paralizzato", "Pietrificato", "Stordito"];
const INCHIODATO = ["Afferrato", "Trattenuto", ...FERMO];

/* le azioni che può fare chiunque (Manuale del giocatore, capitolo sul combattimento), con parole nostre */
const COMUNI = [
  ["Scatto", "Il tuo movimento raddoppia per questo turno."],
  ["Disimpegno", "Per questo turno, allontanandoti dai nemici, non provochi attacchi di opportunità."],
  ["Schivata", "Fino al tuo prossimo turno chi ti attacca e che vedi ha svantaggio; tu hai vantaggio ai tiri salvezza su Destrezza."],
  ["Aiutare", "Un compagno ha vantaggio alla sua prossima prova, o al prossimo tiro per colpire contro un nemico entro 1,5 m da te."],
  ["Nascondersi", "Una prova di Furtività, se c'è dove nascondersi."],
  ["Prepararsi", "Decidi un'azione e che cosa la fa scattare: quando succede la fai con la reazione, prima del tuo prossimo turno."],
];
/* armi leggere: con due di queste in mano, un colpo in più con l'azione bonus */
const LEGGERA = /^(pugnale|spada corta|scimitarra|ascia|martello leggero|randello|falcetto)\b(?!.*(da battaglia|bipenne|pesante))/i;

/* a quale risorsa contata è legato un privilegio, e quanti usi o punti costa: per nome, o perché il testo la nomina */
/* «mentre sei in ira» dice quando si può fare, non quanto costa: queste risorse si riconoscono solo dal nome del privilegio */
const STATI = ["ira"];
const SENZA_CONTO = ["Fonte di magia"];   // crea o consuma slot: quanto costa lo decide chi la usa
function risorsaDi(nome, testo, risorse) {
  const n = nomePulito(nome); if (SENZA_CONTO.includes(n)) return null;
  const min = n.toLowerCase(), tutto = String(testo || "").toLowerCase(), inTesta = tutto.split(/[:.]/)[0];
  /* finito l'uso gratis si paga con altro, se il privilegio lo permette (il Movimento telecinetico: un dado psionico) */
  const oppure = r => { const a = r.poi && !r.restano && risorse.find(x => x.k === r.poi.k); if (a) return { ...a, costo: r.poi.costo };
    const con = r.insieme && (r.insieme.k ? r.insieme : { k: r.insieme, costo: 1 }), altra = con && risorse.find(x => x.k === con.k);
    return { ...r, costo: 1, insieme: altra ? { ...altra, costo: con.costo } : null }; };
  const uguale = risorse.find(r => nomePulito(r.nome).toLowerCase() === min); if (uguale) return oppure(uguale);   // prima chi si chiama proprio così
  for (const r of risorse) {
    const punti = { ki: "ki", stregoneria: "punt[oi] stregoneria" }[r.k];
    /* «2 punti stregoneria» è il prezzo; «da 1 a 5 punti stregoneria»: quanti spenderne lo sceglie chi gioca, entro il massimo */
    if (punti) { const m = inTesta.match(new RegExp(`(?:da (\\d+) a )?(\\d+) ${punti}\\b`)); if (m) return m[1] ? { ...r, costo: +m[1], punti: true, tetto: +m[2] } : { ...r, costo: +m[2], punti: false }; continue; }
    const suo = nomePulito(r.nome).toLowerCase();
    if (STATI.includes(suo)) { if (min === suo) return oppure(r); continue; }
    if (min.startsWith(suo) || inTesta.includes(suo) || (r.una && inTesta.includes(r.una)) || tutto.includes(`uso di ${suo}`)) return oppure(r);
  }
  return null;
}

/** Tutto ciò che il personaggio può fare. d: datiTurno(…); chiave: il turno (chiaveTurno); reazione: false se è già stata usata;
    vivi: gli id delle creature ancora in piedi (per proporre di spostare il Marchio); pozioniBonus: la regola del tavolo. */
export function possibilita(d, { chiave, reazione = true, vivi = null, pozioniBonus = false } = {}) {
  const st = statoTurno(d.az, chiave, d.perAzione), fatte = st.fatte || [];
  const fermo = FERMO.find(c => d.conds.includes(c)) || null, genere = c => c.toLowerCase().replace(/o$/, d.femminile ? "a" : "o");
  const caduto = !!(d.effetto && (d.effetto.prima || (d.effetto.bersaglio && vivi && !vivi.includes(d.effetto.bersaglio))));   // prima: era in uno scontro finito (nelloScontro)

  /* perché una voce adesso non si può usare; vuoto se si può */
  const perche = v => {
    if (fermo) return `Sei ${genere(fermo)}`;
    if (v.costo === "reazione" && !reazione) return "Reazione già usata";
    if (v.costo === "bonus" && st.bonus) return "Azione bonus già usata";
    if (v.costo === "attacco" && !st.puoAttaccare) return "Attacchi finiti";
    if (v.costo === "azione" && !st.puoAzione && !(v.ancheBonus && !st.bonus)) return st.inAttacco ? "Stai già attaccando" : "Azione già usata";
    if (v.tipo === "incantesimo" && !v.sposta && ["azione", "bonus"].includes(v.costo) && !puoIncantesimo(d.az, chiave, { come: v.costo, livello: v.liv }))
      return v.costo === "bonus" ? "Hai già lanciato un incantesimo con l'azione" : "Dopo un incantesimo con l'azione bonus, con l'azione solo trucchetti";
    if (v.slot && !v.slot.some(s => s.liberi > 0)) return "Slot finiti";
    if (v.rende && !v.rende.length) return "Nessuno slot da recuperare";
    if (v.uso && v.uso.insieme && v.uso.insieme.restano < v.uso.insieme.costo) return `${v.uso.insieme.nome} finito`;
    if (v.uso && v.uso.cariche && v.uso.restano < (v.uso.costo || 1)) return !v.uso.restano ? "Cariche finite" : v.uso.restano === 1 ? "Resta 1 carica" : `Restano ${v.uso.restano} cariche`;
    if (v.uso && v.uso.restano < (v.uso.costo || 1)) return v.uso.k === "ki" ? "Ki finito" : v.uso.k === "stregoneria" ? "Punti stregoneria finiti" : "Usi finiti";
    return v.unaVolta && fatte.includes(v.id) ? "Già fatto in questo turno" : "";
  };
  const presi = new Map();   // un privilegio può chiamarsi come un incantesimo (Legame protettivo): restano due voci diverse
  const chiudi = voce => {
    const n = (presi.get(voce.id) || 0) + 1, v = n > 1 ? { ...voce, id: `${voce.id}-${n}` } : voce; presi.set(voce.id, n);
    const no = perche(v);
    return { slot: null, uso: null, conc: false, liv: 0, ...v, segna: !!(v.costo || v.slot || v.uso || v.unaVolta || v.conc),
      ...(v.conc && d.conc && d.conc !== v.nome ? { interrompe: d.conc } : {}), disponibile: !no, perche: no };
  };

  const S = { prima: [], colpisci: [], incantesimi: [], altri: [], bonus: [], azioni: [], reazioni: [], sempre: [] };
  const COSTO = { prima: "bonus", bonus: "bonus", azione: "azione", reazione: "reazione", colpisci: null, sempre: null };
  const DOVE = { prima: "prima", colpisci: "colpisci", bonus: "bonus", azione: "azioni", reazione: "reazioni", sempre: "sempre" };
  const numeri = o => ({ colpire: o.tipo === "ts" ? null : o.hit, cd: o.tipo === "ts" ? o.cd : null, ts: o.ts || null, meta: !!o.meta, danni: dadi(o.parti), tipoDanni: tipi(o.parti), raggi: o.raggi || 1 });

  /* gli usi di ciò che dà un oggetto o un dono: contati uno a uno, o a cariche (e uno può costarne più d'una) */
  const usoDi = (i, k) => k ? { k, nome: i.n, restano: i.usiRimasti, max: i.max, costo: i.costo || 1, ...(i.cariche ? { cariche: true } : {}) } : null;

  /* 1. gli incantesimi che conosce o ha preparato */
  d.incantesimi.forEach(i => {
    const m = momento(i.n, i.t, i); if (!m) return;
    if (i.n === d.conc) return;                                   // è già in corso: sta in cima alla pagina
    const o = d.opzioni.find(x => x.n === i.n && x.tipo !== "arma" && !x.daOggetto && !x.consuma);
    const v = chiudi({ id: chiaveDi(i.n), nome: i.n, testo: senzaCosto(i.t), tipo: i.potere ? "oggetto" : "incantesimo", costo: COSTO[m], liv: i.liv || 0, conc: !!i.conc,
      vuole: (EFFETTI[i.n] || {}).vuole || null, uso: usoDi(i, i.k), ...(i.di ? { di: i.di } : {}), slot: i.liv && !i.extra ? d.slot.filter(s => s.liv >= i.liv).map(s => ({ ...s })) : null, num: o ? numeri(o) : null, ...(o && o.nota ? { nota: o.nota } : {}) });
    S[m === "azione" ? (o ? "incantesimi" : "altri") : DOVE[m]].push(v);
  });
  /* il marchiato è caduto: il Marchio si sposta con la sola azione bonus */
  if (caduto) S.prima.push(chiudi({ id: `sposta-${chiaveDi(d.conc)}`, nome: d.conc, tipo: "incantesimo", costo: "bonus", vuole: "bersaglio", sposta: true, liv: 0,
    testo: `${d.effetto.nome || "Il bersaglio"} ${d.effetto.prima ? "era nello scontro di prima" : "è a terra"}: spostalo su un'altra creatura, senza spendere slot.` }));

  /* 2. gli incantesimi di un oggetto magico e l'acqua santa */
  d.opzioni.filter(o => o.daOggetto || o.consuma).forEach(o => S.incantesimi.push(chiudi({ id: `oggetto-${chiaveDi(o.n)}`, nome: o.n, testo: "", nota: o.nota || "", tipo: "oggetto", costo: "azione",
    num: numeri(o), uso: usoDi(o, o.uso), ...(o.di ? { di: o.di } : {}), ...(o.consuma ? { consuma: o.consuma } : {}) })));

  /* e gli oggetti magici che si adoperano da soli: con un'azione, un'azione bonus, una reazione, o quando si colpisce. «da 1 a 3 cariche»: quante, si sceglie */
  (d.oggetti || []).forEach(({ nome, testo, uso }) => {
    const m = momento(nome, testo); if (!m || m === "sempre") return;
    const quante = uso && uso.cariche && testo.match(/(?:da (\d+) a|fino a) (\d+) cariche/i);
    const rende = +(testo.match(/recuperi uno slot[^.]*fino al (\d)° livello/i) || [])[1] || 0;   // la Perla del potere
    S[DOVE[m]].push(chiudi({ id: `oggetto-${chiaveDi(nome)}`, nome, testo: senzaCosto(testo), tipo: "oggetto", ...(rende ? { rende: d.slot.filter(s => s.liv <= rende && s.liberi < s.max).map(s => ({ ...s })) } : {}), costo: m === "prima" ? "bonus" : COSTO[m],
      uso: uso ? { ...uso, nome, costo: 1, ...(quante ? { punti: true, tetto: +quante[2] } : {}) } : null }));
  });

  /* 3. i privilegi di classe, i talenti e gli stili */
  const legate = new Set();
  const privilegio = (nome, testo) => {
    const n = nomePulito(nome), m = momento(nome, testo), r = risorsaDi(nome, testo, d.risorse);
    if (r) legate.add(r.k);
    if (!m || senzaCanale(n) === d.conc) return;
    /* «prima» senza un'azione bonus è una scelta sul tiro, o l'azione bonus la nomina il testo stesso */
    const costo = m === "prima" && !/azione bonus/i.test(String(testo).split(/[:.]/)[0]) && n !== "Avvelenatore" ? null : COSTO[m];
    const unaVolta = /una volta per turno|al primo attacco del turno|primo colpo di ogni/i.test(testo || "");
    const rende = +(String(testo).match(/recuperi uno slot fino al (\d)° livello/i) || [])[1] || 0;   // Imbrigliare il potere divino: uno slot torna libero
    S[DOVE[m]].push(chiudi({ id: chiaveDi(n), nome: n.replace(SCELTI, ""), testo: senzaPrezzo(testo, r || {}), tipo: "privilegio", costo, conc: /\(concentrazione\)/i.test(testo || ""),
      ...(rende ? { rende: d.slot.filter(s => s.liv <= rende && s.liberi < s.max).map(s => ({ ...s })) } : {}),
      ...(/\buno slot\b/i.test(String(testo).split(/[:.]/)[0]) ? { slot: d.slot.map(s => ({ ...s })) } : {}),
      uso: r ? { k: r.k, nome: r.nome, restano: r.restano, max: r.max, costo: r.costo, ...(r.punti ? { punti: true } : {}), ...(r.tetto ? { tetto: r.tetto } : {}), ...(r.una ? { una: r.una } : {}), ...(r.insieme ? { insieme: { k: r.insieme.k, nome: r.insieme.nome, restano: r.insieme.restano, costo: r.insieme.costo } } : {}) } : null,
      ...(unaVolta ? { unaVolta: true } : {}), ...(r && r.k === "re" ? { cura: true, dado: 10, piu: d.livello } : {}) }));
  };
  const visti = new Set();
  d.privilegi.forEach(([nome, testo]) => { const n = nomePulito(nome); if (visti.has(n)) return; visti.add(n); privilegio(nome, testo); });
  /* le risorse di cui nessun privilegio parla (Imposizione delle mani, Percezione del divino…) */
  d.risorse.filter(r => !legate.has(r.k) && !visti.has(nomePulito(r.nome))).forEach(r => { visti.add(nomePulito(r.nome)); privilegio(r.nome, r.testo); });
  if (d.punizione && d.slot.length) S.colpisci.push(chiudi({ id: "punizione-divina", nome: "Punizione divina", tipo: "privilegio", costo: null,
    testo: "Dopo un colpo in mischia, prima di tirare i danni: spendi uno slot e aggiungi danni radianti. +1d8 contro immondi e non morti; con un critico i dadi raddoppiano.",
    slot: d.slot.map(s => ({ ...s, danni: `${Math.min(5, 1 + s.liv)}d8` })) }));

  /* 4. ciò che può fare chiunque */
  if (d.usabili.length) S.azioni.push(chiudi({ id: "usa-oggetto", nome: "Usare un oggetto", tipo: "oggetto", costo: "azione", apre: "oggetto", ancheBonus: pozioniBonus,
    testo: `${d.usabili.map(t => quantita(t).nome).join(", ")}.${pozioniBonus ? " Una pozione che bevi tu costa solo l'azione bonus." : ""}` }));
  COMUNI.forEach(([nome, testo]) => S.azioni.push(chiudi({ id: chiaveDi(nome), nome, testo, tipo: "comune", costo: "azione" })));
  const leggere = d.attacchi.filter(a => !a.distanza && LEGGERA.test(a.n)), due = d.stili.includes("Combattere con due armi");
  if (leggere.length > 1 || (leggere.length && due)) S.bonus.push(chiudi({ id: "seconda-arma", nome: "Colpo con la seconda arma", tipo: "comune", costo: "bonus",
    testo: `Dopo aver attaccato con un'arma leggera, un colpo con un'altra arma leggera che tieni nell'altra mano${due ? ", con il modificatore ai danni grazie al tuo stile" : ": ai danni solo il dado, senza il modificatore"}.` }));
  S.reazioni.unshift(chiudi({ id: "opportunita", nome: "Attacco di opportunità", tipo: "comune", costo: "reazione", testo: "Quando un nemico che vedi esce dalla tua portata senza disimpegnarsi: un attacco in mischia contro di lui." }));
  if (d.insp > 0) S.sempre.unshift(chiudi({ id: "ispirazione", nome: "Ispirazione", tipo: "comune", costo: null, uso: { k: "insp", nome: "Ispirazione", restano: d.insp, max: d.insp, costo: 1 },
    testo: "Vantaggio a un tiro per colpire, a una prova o a un tiro salvezza: lo dici prima di tirare." }));

  /* prima di attaccare: in cima ciò che dura per tutto lo scontro, in fondo ciò che vale per un colpo solo e i promemoria sul tiro */
  const peso = v => v.sposta ? 0 : v.vuole === "bersaglio" ? 1 : !v.segna ? 5 : v.tipo === "privilegio" ? 2 : /prossimo (colpo|attacco)/i.test(v.testo) ? 4 : 3;
  S.prima = S.prima.map((v, i) => [peso(v), i, v]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);

  /* le armi, con ciò che la concentrazione aggiunge a ogni colpo */
  const arma = d.effetto && d.effetto.arma, sui = !caduto && SUI_COLPI[d.conc];
  const armi = d.attacchi.map(a => ({ id: `arma-${a.wid}`, wid: a.wid, nome: a.n, colpire: a.hit, danni: dadi(a.parti), tipoDanni: a.parti.length ? tipi(a.parti) : "nessun danno", nota: a.nota, distanza: a.distanza, munizione: a.munizione,
    piu: sui ? `${sui} ${d.conc}` : arma && arma === a.wid ? "Arma magica: già nei numeri" : "" }));
  const manovre = [chiudi({ id: "afferrare", nome: "Afferrare o spingere", tipo: "comune", costo: "attacco",
    testo: "Al posto di un attacco: la tua Atletica contro l'Atletica o l'Acrobazia del bersaglio. Se vinci lo afferri (velocità 0), oppure lo butti a terra o lo spingi di 1,5 m." })];

  /* il movimento: quello della scheda, meno ciò che le condizioni tolgono */
  const inchiodato = INCHIODATO.find(c => d.conds.includes(c)), metri = parseFloat(String(d.vel).replace(",", ".")) || 0;
  const movimento = inchiodato ? { metri: "0 m", nota: `sei ${genere(inchiodato)}` }
    : d.exh >= 5 ? { metri: "0 m", nota: "per l'indebolimento" }
    : { metri: d.exh >= 2 ? `${String(metri / 2).replace(".", ",")} m` : d.vel, nota: [d.exh >= 2 ? "dimezzato dall'indebolimento" : "", d.conds.includes("Prono") ? "rialzarti ne costa la metà" : ""].filter(Boolean).join(" · ") };

  const incorso = d.incantesimi.find(i => i.n === d.conc) || null;
  return { ...S, armi, manovre, movimento, fermo, avvisi: d.condizioni.filter(c => !SENZA_PESO.includes(c.nome)), attacchi: { ...attacchiDelTurno(d.az, chiave, d.perAzione), segnati: attacchiSegnati(d.az, chiave, d.perAzione) }, magia: d.magia,
    stato: { azione: st.puoAttaccare, inAttacco: st.inAttacco, restano: st.raggi ? 0 : st.restano, azioni: st.azioniLibere, bonus: !st.bonus, reazione },
    attivo: d.conc ? { nome: d.conc, su: (d.effetto && d.effetto.nome) || "", testo: incorso ? senzaCosto(incorso.t) : "", caduto } : null,
    impetuosa: !fermo && impetuosaPronta(d.az, chiave, d.perAzione, d.impetuose) ? { restano: d.impetuose.max - d.impetuose.usate } : null };
}

/* ---------- quanto costa ---------- */
/* come si dicono i punti: uno, più di uno */
const PUNTI = { ki: ["ki", "ki"], stregoneria: ["punto stregoneria", "punti stregoneria"] }, CARICHE = ["carica", "cariche"];
const contati = (n, [uno, tanti]) => `${n} ${n === 1 ? uno : tanti}`;
/** Quanti punti si possono spendere in una volta: quelli che restano, entro il massimo del privilegio («da 1 a 5 punti»). */
export const tettoPunti = uso => Math.min(uso.restano, uso.tetto || Infinity);
/** Il prezzo in breve: «2 ki», «da 1 a 5 punti stregoneria», «3 dadi». Vuoto se è un uso qualunque, o una riserva da cui si prende quanto serve. */
export function prezzo(uso) {
  if (!uso) return "";
  const punti = PUNTI[uso.k] || (uso.cariche && CARICHE), n = uso.costo || 1;
  if (uso.punti) return punti && uso.tetto ? `da ${n} a ${contati(uso.tetto, punti)}` : "";
  return punti ? contati(n, punti) : uso.una ? contati(n, ["dado", "dadi"]) : "";
}
/** Ciò che la voce spende anche di un'altra risorsa, da dire prima di usarla. */
export function spendeAnche(uso) {
  const i = uso && uso.insieme; if (!i) return "";
  return `spende anche ${PUNTI[i.k] ? contati(i.costo, PUNTI[i.k]) : i.costo === 1 ? `un uso di ${i.nome}` : `${i.costo} usi di ${i.nome}`}`;
}

/* ---------- usare una voce ---------- */
/** Che cosa cambia sulla scheda S usando la voce v: solo i campi da scrivere. liv: lo slot scelto; dove: il bersaglio o l'arma
    ({ bersaglio, nome } | { arma, nome }); quanto: i punti spesi da una riserva; ora: il segno della reazione (segnoReazione). */
export function usa(S, v, { chiave, liv = 0, dove = {}, quanto = 1, ora = null } = {}) {
  const c = {};
  if (v.slot && liv) c[`slot${liv}`] = (S[`slot${liv}`] || 0) + 1;
  if (v.rende && liv) c[`slot${liv}`] = Math.max(0, (S[`slot${liv}`] || 0) - 1);
  if (v.uso) {
    const n = v.uso.punti ? Math.min(quanto, tettoPunti(v.uso)) : v.uso.costo || 1;
    if (v.uso.insieme) c[v.uso.insieme.k] = (S[v.uso.insieme.k] || 0) + v.uso.insieme.costo;
    c[v.uso.k] = v.uso.k === "insp" ? Math.max(0, (S.insp || 0) - n) : (S[v.uso.k] || 0) + n;   // l'ispirazione conta quella che hai, il resto gli usi spesi
  }
  if (v.sposta) c.effetto = attiva(v.nome, dove);
  else if (v.conc) { c.conc = senzaCanale(v.nome); c.effetto = attiva(v.nome, dove); }
  if (v.costo === "azione") c.az = dopoAzione(S.az, chiave, { livello: v.tipo === "incantesimo" ? v.liv : null });
  if (v.costo === "bonus") c.az = dopoBonus(S.az, chiave, { incantesimo: v.tipo === "incantesimo" && !v.sposta });
  if (v.costo === "reazione") c.reazione = ora;
  if (v.unaVolta) { const t = c.az || contoTurno(S.az, chiave); c.az = { ...t, fatte: [...(t.fatte || []), v.id] }; }
  return c;
}

/* ---------- l'Annulla ---------- */
const uguali = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/** Che cosa è cambiato tra due copie della scheda: { prima, dopo } con i soli campi diversi, o null se non è cambiato niente.
    Un campo che non c'era vale null: l'archivio non accetta campi senza valore. */
export function differenze(prima, dopo) {
  const cambiati = [...new Set([...Object.keys(prima), ...Object.keys(dopo)])].filter(k => !uguali(prima[k], dopo[k]));
  const solo = S => Object.fromEntries(cambiati.map(k => [k, S[k] ?? null]));
  return cambiati.length ? { prima: solo(prima), dopo: solo(dopo) } : null;
}
/** I campi da riscrivere per tornare com'era: solo quelli che nel frattempo nessun altro ha toccato. */
export const annulla = (S, d) => Object.fromEntries(Object.keys(d.prima).filter(k => uguali(S[k], d.dopo[k])).map(k => [k, d.prima[k]]));

/* ---------- la pagina ---------- */
/** Che cosa si apre da solo a inizio turno: il Marchio (o il Sortilegio), da mettere o da spostare PRIMA di attaccare.
    Niente se gli attacchi sono finiti o se farebbe perdere un'altra concentrazione. */
export function daAprire(p) {
  const v = p.prima[0];
  if (!v || !v.disponibile || v.interrompe || p.attacchi.fatti >= p.attacchi.tot) return null;
  return v.sposta || (v.vuole === "bersaglio" && !p.attivo) ? v.id : null;
}
/** Che cosa resta da fare prima di passare il turno: ["1 attacco", "azione bonus"]. L'azione bonus solo se c'è come usarla. */
export function restaDaFare(p) {
  if (p.fermo) return [];
  const { restano, azioni, bonus } = p.stato, out = [];
  if (restano) out.push(restano === 1 ? "1 attacco" : `${restano} attacchi`);
  if (azioni) out.push(azioni === 1 ? "azione" : `${azioni} azioni`);
  if (bonus && [...p.prima, ...p.bonus].some(v => v.costo === "bonus" && v.disponibile)) out.push("azione bonus");
  return out;
}
