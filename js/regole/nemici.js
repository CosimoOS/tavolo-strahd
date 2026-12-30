/* Regole dei nemici e degli alleati del master. Funzioni pure, provate da test/nemici.test.js.
   I numeri veri (PF, CA, attacchi) li vede solo il master; ai giocatori arriva una parola. */

/** Come sta una creatura, detto a parole per i giocatori.
    illeso: PF pieni · ferito: sotto il massimo · a metà: metà o meno · in fin di vita: un quarto o meno · sconfitto: 0. */
export function ferite(pf, max) {
  if (pf <= 0) return "sconfitto";
  if (pf >= max) return "illeso";
  if (pf * 4 <= max) return "in fin di vita";
  return pf * 2 <= max ? "a metà" : "ferito";
}

/** Danno e cura: mai sotto 0, mai sopra il massimo. */
export const danno = (pf, n) => Math.max(0, pf - Math.max(0, n));
export const cura = (pf, max, n) => Math.min(max, pf + Math.max(0, n));

/** Nel campo dei PF di una creatura, prima di premere: che cosa succederà. Le stesse parole dei personaggi (anteprimaPf in js/regole/morte.js). */
export function anteprimaCreatura({ pf, max }, modo, n) {
  if (!n) return { testo: "", tono: "" };
  if (modo === "cura") { const x = cura(pf, max, n); return { testo: pf >= max ? "È già al massimo" : `Da ${pf} a ${x} PF${x === max ? ": il massimo" : ""}`, tono: "" }; }
  const x = danno(pf, n); return { testo: `Da ${pf} a ${x} PF${x ? "" : ": a terra"}`, tono: x ? "" : "male" };
}

/** Dopo averli segnati: che cosa è cambiato, per l'avviso con «Annulla». */
export const dettoCreatura = ({ nome, prima, dopo }) => dopo === prima ? `${nome} è già al massimo` : dopo ? `${nome}: da ${prima} a ${dopo} PF` : `${nome} è a terra: aveva ${prima} PF`;

/** Danni o cure uguali per più creature insieme: cambiano solo quelle in ids. */
export const segnaPfMolti = (creature, ids, modo, n) => creature.map(c => !ids.includes(c.id) ? c : { ...c, pf: modo === "cura" ? cura(c.pf, c.max, n) : danno(c.pf, n) });
/** Che cosa è successo, in una riga. lista: [{ nome, prima, dopo }]. */
export function dettoMolti(lista) {
  if (lista.length === 1) return dettoCreatura(lista[0]);
  const v = lista.filter(x => x.prima !== x.dopo), giu = v.filter(x => x.dopo <= 0).length, su = v.some(x => x.dopo > x.prima);
  return !v.length ? "Sono già tutte al massimo" : `${v.length} ${v.length === 1 ? "creatura" : "creature"} ${su ? (v.length === 1 ? "curata" : "curate") : v.length === 1 ? "colpita" : "colpite"}${giu ? `, ${giu} a terra` : ""}`;
}
/** I danni di un attacco: i dadi da mettere in colonna, e le parole che vanno sotto il nome. */
export function inDuePezzi(danni) {
  const t = String(danni || "").trim(), m = t.match(/^(\d+(?:d\d+)?(?:\s*[+−-]\s*\d+)?)(?!\s*[+d\d])\s*(.*)$/s);
  return m ? [m[1].replace(/\s+/g, ""), m[2]] : ["", t];
}
/** La sigla di ogni creatura sul suo stendardo: una lettera, due se un'altra comincia uguale, con il numero se il nome è lo stesso. */
export function sigle(nomi) {
  const puliti = nomi.map(n => String(n).replace(/\s*×\d+$/, "").trim()), base = n => n.replace(/\s+\d+$/, ""), num = n => (n.match(/\s(\d+)$/) || [])[1] || "";
  return puliti.map((n, i) => { const altri = puliti.filter((_, j) => j !== i); return num(n) && altri.some(x => base(x) === base(n)) ? base(n)[0] + num(n) : altri.some(x => base(x) !== base(n) && x[0] === n[0]) ? n.slice(0, 2) : n[0]; });
}

/** Nomi numerati: "Lupo 1", "Lupo 2"… Se ci sono già dei lupi nello scontro si continua da lì.
    Con uno solo resta "Lupo" (a meno che ce ne siano già altri). */
export function nomiNumerati(base, quanti, esistenti = []) {
  const re = new RegExp("^" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?: (\\d+))?$");
  let gia = 0;
  for (const n of esistenti) { const m = n.match(re); if (m) gia = Math.max(gia, m[1] ? +m[1] : 1); }
  if (quanti === 1 && gia === 0) return [base];
  return Array.from({ length: quanti }, (_, i) => `${base} ${gia + i + 1}`);
}

/** Da una scelta del master ("4 lupi, in branco") alle creature in campo e ai gruppi d'iniziativa.
    scelte:   [{ creatura, quanti, modo }]  modo: "branco" (un tiro per tutti) · "uno" (un tiro a testa)
    bestiario: { id → creatura }  ·  gia: creature già in campo (per continuare la numerazione)
    Restituisce { creature: [...], gruppi: [{ id, nome, membri:[id], ini }] }. */
export function schiera(scelte, bestiario, gia = []) {
  const creature = [], gruppi = [];
  let n = gia.length;
  const nomiGia = () => [...gia, ...creature];
  for (const { creatura, quanti, modo, nascosto, lato } of scelte) {
    const c = bestiario[creatura]; if (!c || !(quanti > 0)) continue;
    const nomi = nomiNumerati(c.nome, quanti, nomiGia().map(x => x.nome));
    const visti = nomiNumerati(c.giocatori || c.nome, quanti, nomiGia().map(x => x.giocatori));
    const nuove = nomi.map((nome, i) => ({
      id: `n${++n}`, creatura, nome, giocatori: visti[i], tipo: lato || c.tipo || "nemico",
      pf: c.pf, max: c.pf, ca: c.ca, ini: c.ini ?? 0, pfVisibili: !!c.pfVisibili, ...(nascosto ? { nascosto: true } : {}),
    }));
    const extra = nascosto ? { nascosto: true } : {};
    creature.push(...nuove);
    if (modo === "branco" && nuove.length > 1) {
      const plurale = (c.giocatori || c.nome) + " ×" + nuove.length;
      gruppi.push({ id: "g" + nuove[0].id, nome: plurale, membri: nuove.map(x => x.id), ini: nuove[0].ini, tipo: nuove[0].tipo, ...extra });
    } else {
      nuove.forEach(x => gruppi.push({ id: "g" + x.id, nome: x.giocatori, membri: [x.id], ini: x.ini, tipo: x.tipo, ...extra }));
    }
  }
  return { creature, gruppi };
}

/** Toglie dall'ordine dei turni una voce (un nemico sconfitto) senza far saltare il turno a qualcuno.
    Se si toglie chi sta prima di quello di turno, il segno scende di uno; se si toglie l'ultimo e tocca a lui,
    si passa al primo del round dopo. */
export function togliDaOrdine({ ordine, turno, round }, id) {
  const i = ordine.findIndex(v => v.id === id);
  if (i < 0) return { ordine, turno, round };
  const nuovo = ordine.filter((_, k) => k !== i);
  if (!nuovo.length) return { ordine: nuovo, turno: 0, round };
  if (i < turno) return { ordine: nuovo, turno: turno - 1, round };
  if (i === turno && turno >= nuovo.length) return { ordine: nuovo, turno: 0, round: round + 1 };
  return { ordine: nuovo, turno, round };
}

/** Danno medio di una formula come "2d6+3 taglienti + 1d6 fulmine" (le alternative tra parentesi non contano).
    null se non c'è nessun dado. */
export function media(danni) {
  const t = String(danni || "").replace(/\([^)]*\)/g, "");
  let tot = 0, dadi = false;
  for (const m of t.matchAll(/([+-]?)\s*(\d+)\s*d\s*(\d+)|([+-])\s*(\d+)(?!\s*d)/gi)) {
    if (m[2]) { dadi = true; tot += (m[1] === "-" ? -1 : 1) * (+m[2] * (+m[3] + 1)) / 2; }
    else tot += (m[4] === "-" ? -1 : 1) * +m[5];
  }
  return dadi ? Math.floor(tot) : null;
}

/* Le azioni nel modulo del bestiario si scrivono una per riga:
     Nome | +5 | 2d4+2 perforanti | nota      (attacco)
     Nome | nota                              (azione senza tiro per colpire)                       */
export function leggiAzioni(testo) {
  return String(testo || "").split("\n").map(r => r.trim()).filter(Boolean).map(r => {
    const p = r.split("|").map(x => x.trim());
    const bonus = p[1] && /^[+-]?\d+$/.test(p[1]) ? parseInt(p[1], 10) : null;
    if (bonus === null) return { nome: p[0], ...(p.slice(1).join(" | ") ? { nota: p.slice(1).join(" | ") } : {}) };
    const a = { nome: p[0], colpire: bonus, danni: p[2] || "" };
    const m = media(a.danni); if (m !== null) a.medio = m;
    if (p[3]) a.nota = p.slice(3).join(" | ");
    return a;
  });
}
export function scriviAzioni(azioni) {
  return (azioni || []).map(a => a.colpire != null
    ? [a.nome, (a.colpire >= 0 ? "+" : "") + a.colpire, a.danni || "", a.nota || ""].join(" | ").replace(/ \| $/, "")
    : [a.nome, a.nota || ""].filter(Boolean).join(" | ")).join("\n");
}
/* I tratti: "Nome: testo", uno per riga. */
export function leggiTratti(testo) {
  return String(testo || "").split("\n").map(r => r.trim()).filter(Boolean).map(r => {
    const i = r.indexOf(":");
    return i > 0 ? { nome: r.slice(0, i).trim(), testo: r.slice(i + 1).trim() } : { nome: r, testo: "" };
  });
}
/* chi tiene la spiegazione in «nota» (azioni leggendarie) si scrive allo stesso modo; un testo su più righe diventa una riga sola */
export const scriviTratti = tratti => (tratti || []).map(t => { const x = String(t.testo || t.nota || "").replace(/\s*\n\s*/g, " "); return x ? `${t.nome}: ${x}` : t.nome; }).join("\n");
/** Le stesse voci rilette dopo una modifica: il testo torna nel campo dov'era, e di una voce che c'era già si tiene anche il resto. */
export const vociScritte = (testo, prima = [], campo = "testo") => leggiTratti(testo).map(v => {
  const { testo: _t, nota: _n, ...resto } = (prima || []).find(p => p.nome === v.nome) || {};
  return { ...resto, nome: v.nome, [campo]: v.testo };
});
/** Un'azione com'è scritta nel modulo di un mostro. Quello che il modulo non mostra resta, e il danno medio del manuale vale finché non cambiano i dadi. */
export function azioneScritta(prima, { nome = "", colpire = "", danni = "", portata = "", nota = "" }) {
  const { nome: _x, colpire: _c, danni: eranoDanni, medio: eraMedio, portata: _p, nota: _n, ...resto } = prima || {}, n = parseInt(colpire, 10);
  const medio = danni && danni === eranoDanni && eraMedio != null ? eraMedio : media(danni);
  return { ...resto, nome: nome.trim(), ...(Number.isInteger(n) ? { colpire: n } : {}), ...(danni ? { danni } : {}), ...(medio != null ? { medio } : {}),
    ...(portata ? { portata } : {}), ...(nota ? { nota } : {}) };
}

/* ---------- testi più chiari per la scheda del master ---------- */
const CAR = { For: "Forza", Des: "Destrezza", Cos: "Costituzione", Int: "Intelligenza", Sag: "Saggezza", Car: "Carisma" };
/** Scioglie le abbreviazioni dei manuali: "TS Sag CD 14" → "tiro salvezza su Saggezza CD 14", "For CD 12" → "Forza CD 12". */
export function chiaro(testo) {
  return String(testo || "")
    .replace(/\bTS (For|Des|Cos|Int|Sag|Car)\b/g, (_, k) => "tiro salvezza su " + CAR[k])
    .replace(/\bTS\b/g, "tiri salvezza")
    .replace(/\b(For|Des|Cos|Int|Sag|Car)(?= CD\b)/g, k => CAR[k]);
}
const LIBRI = { CoS: "Maledizione di Strahd", MM: "Manuale dei Mostri", PHB: "Manuale del Giocatore" };
const LIBERE = "Regole libere di D&D (SRD 5.1)";
/** "CoS p.231" → "Maledizione di Strahd, pagina 231"; "PHB app. D" → "Manuale del Giocatore, appendice D". */
export function fonteChiara(f) {
  return String(f || "").split("/").map(x => x.trim()).filter(Boolean).map(x => x
    .replace(/^SRD$/, LIBERE).replace(/^(CoS|MM|PHB)\b/, k => LIBRI[k] + ",")
    .replace(/\bp\.\s*(\d+)/, "pagina $1").replace(/\bapp\.\s*/, "appendice ")).join(" · ");
}
/** Separa il testo degli incantesimi in righe: { intro, livelli:[{ livello: 0 per i trucchetti o 1..9, elenco }] }.
    Accetta sia "1° (4): dardo incantato" sia "1°: dardo incantato" sia "Trucchetti: luce". */
export function incantesimi(testo) {
  const t = String(testo || "");
  const re = /(Trucchetti|(\d)°(?:\s*\(\d+\))?)\s*:\s*/g;
  const pezzi = [...t.matchAll(re)];
  if (!pezzi.length) return { intro: t.trim(), livelli: [] };
  const intro = t.slice(0, pezzi[0].index).trim().replace(/[.\s]+$/, "");
  const livelli = pezzi.map((m, i) => ({
    livello: m[2] ? +m[2] : 0,
    elenco: t.slice(m.index + m[0].length, i + 1 < pezzi.length ? pezzi[i + 1].index : t.length).trim().replace(/[.\s]+$/, ""),
  }));
  return { intro, livelli };
}

/** Inserisce nell'ordine dei turni chi arriva a scontro iniziato (rinforzi), al posto giusto per iniziativa.
    A parità entra dopo chi c'era già. Se entra prima di chi sta giocando, il segno del turno scivola di uno
    così il turno resta a chi lo aveva. */
export function inserisciInOrdine({ ordine, turno }, voce) {
  let i = ordine.findIndex(v => v.tot < voce.tot);
  if (i < 0) i = ordine.length;
  const nuovo = [...ordine.slice(0, i), voce, ...ordine.slice(i)];
  return { ordine: nuovo, turno: i <= turno ? turno + 1 : turno };
}

/** Una creatura che cambia modello (il popolano che si rivela lupo mannaro): prende CA, PF massimi e nome
    del nuovo modello, ma conserva le ferite già subite (mai sotto 1 PF) e lo schieramento. */
export function trasforma(c, m) {
  const max = m.pf, persi = Math.max(0, c.max - c.pf);
  return { ...c, creatura: m.id, nome: m.nome, giocatori: m.giocatori || m.nome, ca: m.ca, ini: m.ini ?? c.ini,
    max, pf: Math.max(1, max - persi) };
}

/** Creature evocate: nel round in cui arrivano giocano subito dopo chi le ha evocate.
    La voce porta "evocati: round" per ricordarsi di spostarla dopo. */
export function inserisciDopo({ ordine, turno }, voce, idEvocatore) {
  let i = ordine.findIndex(v => v.id === idEvocatore);
  if (i < 0) i = turno;
  const nuovo = [...ordine.slice(0, i + 1), voce, ...ordine.slice(i + 1)];
  return { ordine: nuovo, turno: i + 1 <= turno ? turno + 1 : turno };
}
/** Dal round dopo l'evocazione le creature evocate prendono il posto della loro iniziativa (anche più in alto
    dell'evocatore). Il turno resta a chi lo aveva. null se non c'è niente da spostare. */
export function sistemaEvocati({ ordine, turno, round }) {
  const daSpostare = ordine.filter(v => v.evocati != null && v.evocati < round);
  if (!daSpostare.length) return null;
  const attivo = ordine[turno] && ordine[turno].id;
  let st = { ordine: ordine.filter(v => !daSpostare.includes(v)), turno: 0 };
  for (const v of daSpostare) { const { evocati, ...pulita } = v; st = inserisciInOrdine(st, pulita); }
  /* a inizio round (turno 0) si riparte dal nuovo primo, che può essere proprio un evocato; altrimenti il turno resta a chi lo aveva */
  const t = st.ordine.findIndex(v => v.id === attivo);
  return { ordine: st.ordine, turno: turno === 0 || t < 0 ? 0 : t };
}

/** Il turno di un branco, un membro alla volta: chi agisce adesso tra quelli in piedi (i-esimo), a che punto si è,
    chi viene dopo e se è l'ultimo (allora si chiude il turno del branco). null se in piedi ce n'è uno solo. */
export function passoBranco(vivi, i) {
  if (!vivi || vivi.length < 2) return null;
  const k = Math.max(0, Math.min(i, vivi.length - 1)), ultimo = k === vivi.length - 1;
  return { membro: vivi[k], n: k + 1, tot: vivi.length, ultimo, prossimo: ultimo ? null : vivi[k + 1].nome };
}

/** Mentre gioca un personaggio: la prossima creatura del master in ordine di turno (chi è a terra si salta) e tra quanti turni.
    Sul computer la sua scheda sta già lì, così il master si prepara. → { id del gruppo, passi } o null */
export function prossimoGruppo({ ordine = [], turno = 0 }, gruppi, creature) {
  const n = ordine.length;
  for (let k = 1; k < n; k++) {
    const g = gruppi.find(x => x.id === ordine[(turno + k) % n].id);
    if (g && creature.some(c => g.membri.includes(c.id) && c.pf > 0)) return { id: g.id, passi: k };
  }
  return null;
}

/** Lo scontro può partire? Serve qualcuno del gruppo e almeno una creatura messa "contro" (regola del nostro tavolo:
    è capitato di far partire scontri vuoti). scelte: quelle della preparazione; modelli: il bestiario per id. */
export function puoIniziare({ gruppo, scelte, modelli }) {
  const contro = s => (s.lato || (modelli[s.creatura] || {}).tipo || "nemico") !== "alleato";
  if (!(scelte || []).some(contro)) return { ok: false, perche: "Aggiungi almeno un nemico: senza nemici lo scontro non parte." };
  if (!gruppo) return { ok: false, perche: "Scegli almeno un personaggio del gruppo." };
  return { ok: true, perche: "" };
}

/** Cerca tra le creature del bestiario, per nome vero o per il nome che vedono i giocatori; in ordine alfabetico. */
export function cercaCreature(creature, testo) {
  const piano = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), q = piano(testo).trim();
  return creature.filter(c => !q || piano(c.nome).includes(q) || piano(c.giocatori).includes(q)).sort((a, b) => a.nome.localeCompare(b.nome, "it"));
}

/* i nomi inglesi che i manuali mettono tra parentesi: nell'app resta solo l'italiano */
const INGLESE = /\s*\((?:tree blight|twig blight|needle blight|vine blight|mongrelfolk|wereraven|werewolf|flameskull|night hag|nightmare|specter|will-o'-wisp|[a-z]+ (?:blight|hag|spawn|swarm|golem|zombie|skeleton))\)\s*$/i;
/** "Albero avvizzito (tree blight)" → "Albero avvizzito". Le parentesi in italiano restano. */
export const soloItaliano = nome => typeof nome === "string" ? nome.replace(INGLESE, "") : nome;

/** In che parte del bestiario sta una creatura: "manuale" (regole libere, js/mostri/srd.js: uguali per tutti), "alleati" (combattono con il gruppo), "persone" (abitanti e PNG:
    la parte si sceglie quando entrano in campo), "mostri" (partono contro il gruppo). */
export const sezioneBestiario = c => c.libera ? "manuale" : c.tipo === "alleato" ? "alleati" : c.categoria === "persona" ? "persone" : "mostri";

/** Le creature delle regole libere da mostrare accanto a quelle della campagna. Se la campagna ne ha una con lo stesso nome
    (o ne ha salvata una sua versione), vale quella e la copia libera non si mostra. */
export function daManuale(libere, mie) {
  const piano = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const id = new Set(mie.map(c => c.id)), nomi = new Set(mie.map(c => piano(c.nome)));
  return libere.filter(c => !id.has(c.id) && !nomi.has(piano(c.nome))).map(c => ({ ...c, libera: true }));
}
/** Le specie dei mostri, al plurale: la prima parola del genere ("Non morto Medio, legale malvagio" → "Non morti"). */
export const SPECIE = [["Aberrazione", "Aberrazioni"], ["Bestia", "Bestie"], ["Celestiale", "Celestiali"], ["Costrutto", "Costrutti"], ["Drago", "Draghi"], ["Elementale", "Elementali"],
  ["Folletto", "Folletti"], ["Gigante", "Giganti"], ["Immondo", "Immondi"], ["Melma", "Melme"], ["Mostruosità", "Mostruosità"], ["Non morto", "Non morti"], ["Sciame", "Sciami"], ["Umanoide", "Umanoidi"], ["Vegetale", "Vegetali"]];
export const specieDi = c => (SPECIE.find(([k]) => String((c && c.genere) || "").startsWith(k)) || [])[1] || "";

/** Tutti i partecipanti hanno il loro tiro d'iniziativa? Allora lo scontro parte da solo. */
export const tuttiHannoTirato = (partecipanti, haTirato) => partecipanti.length > 0 && partecipanti.every(p => haTirato(p.id));

/** I sei punteggi di caratteristica di un modello con il modificatore ("+2", "−1"); null se il modello non li ha tutti. */
const SIGLE = [["for", "FOR"], ["des", "DES"], ["cos", "COS"], ["int", "INT"], ["sag", "SAG"], ["car", "CAR"]];
export function caratteristiche(m) {
  const c = m && m.car;
  if (!c || SIGLE.some(([k]) => !Number.isFinite(+c[k]) || c[k] === "" || c[k] == null)) return null;
  return SIGLE.map(([k, sigla]) => { const mo = Math.floor((+c[k] - 10) / 2); return { k, sigla, valore: +c[k], mod: (mo < 0 ? "−" : "+") + Math.abs(mo) }; });
}

/** Il grado di sfida come numero ("1/4" → 0,25): serve per mettere in ordine il bestiario. Senza GS va in fondo. */
export function valoreGs(gs) {
  const t = String(gs ?? "").trim(); if (!t) return Infinity;
  const f = t.match(/^(\d+)\s*\/\s*(\d+)$/);
  const n = f ? +f[1] / +f[2] : parseFloat(t.replace(",", "."));
  return Number.isFinite(n) ? n : Infinity;
}
/** Il bestiario in ordine: "gs" dal più debole al più forte, "ca" e "pf" dal più basso (a parità per nome), altrimenti per nome.
    alContrario: dal più alto. Chi non ha quel numero resta in fondo comunque. */
export function ordinaBestiario(lista, come, alContrario = false) {
  const perNome = (a, b) => a.nome.localeCompare(b.nome, "it"), verso = alContrario ? -1 : 1;
  const numero = { gs: c => valoreGs(c.gs), ca: c => c.ca ?? Infinity, pf: c => c.pf ?? Infinity }[come];
  if (!numero) return [...lista].sort((a, b) => verso * perNome(a, b));
  return [...lista].sort((a, b) => {
    const x = numero(a), y = numero(b); if (x === y) return perNome(a, b);
    return x === Infinity ? 1 : y === Infinity ? -1 : verso * (x - y);
  });
}

/** Quanti nemici sono caduti, per il riepilogo di fine scontro: quelli scesi in campo meno quelli ancora in piedi
    (chiudendo lo scontro a mano possono essercene ancora: prima il riepilogo li contava tutti come sconfitti). */
export const nemiciCaduti = ({ totali = 0, inPiedi = 0 } = {}) => Math.max(0, totali - inPiedi);
