/* Le quattro specializzazioni dell'artefice (Calderone di Tasha): Alchimista, Armaiolo, Artigliere, Fabbro da battaglia.
   Riassunti con parole nostre, non il testo del manuale. Provati da test/artefice.test.js. */
import { sg } from "../../regole/base.js";
import { almeno1, cdDi, compatta, conMod, conPronti, perRiposo, scelta } from "../comune.js";

const TASHA = "Calderone di Tasha";
const int = X => almeno1(X.M.int), cd = X => cdDi(X, "int");
const pronti = (chi, elenco, per) => conPronti(`Incantesimi da ${chi}`, elenco, per);
const strumenti = quali => ["Competenza negli strumenti", `Sai usare ${quali}. Se sapevi già farlo, impari uno strumento da artigiano a tua scelta.`];
const DUE = ["Attacco extra", "Due attacchi quando usi l'azione di attacco."];

const alchimista = { fonte: TASHA, resiste: l => l >= 15 ? ["Acido", "Veleno"] : [], ...compatta({
  nome: "Alchimista", testo: "Mescola reagenti che curano, corrodono e trasformano: un elisir diverso ogni giorno.",
  ...pronti("alchimista", { 3: ["Parola guaritrice", "Raggio di infermità"], 5: ["Freccia acida", "Sfera infuocata"], 9: ["Forma gassosa", "Parola guaritrice di massa"], 13: ["Inaridire", "Interdizione alla morte"], 17: ["Nube mortale", "Rianimare morti"] }, {
    3: [strumenti("le scorte da alchimista"), ["Elisir sperimentale", "Dopo ogni riposo lungo prepari un elisir dall'effetto casuale; altri li crei spendendo slot, e allora scegli tu.",
      (L, X) => `Alla fine di un riposo lungo, con le scorte da alchimista, riempi ${L >= 15 ? "tre ampolle" : L >= 6 ? "due ampolle" : "un'ampolla"}: per ognuna tira un d6. 1 Guarigione: ${conMod("2d4", X.M.int)} PF. 2 Rapidità: +3 m di velocità per 1 ora. 3 Resilienza: +1 alla CA per 10 minuti. 4 Coraggio: +1d4 ai tiri per colpire e ai tiri salvezza per 1 minuto. 5 Volo: voli a 3 m per 10 minuti. 6 Trasformazione: Alterare se stesso per 10 minuti. Berlo o darlo a chi è incapacitato è un'azione. Con un'azione e uno slot ne crei un altro, scegliendo l'effetto. Durano fino al tuo prossimo riposo lungo.`]],
    5: [["Alchemico sapiente", "Gli incantesimi lanciati con le scorte da alchimista curano o feriscono di più.",
      (L, X) => `Quando lanci un incantesimo con le scorte da alchimista in mano: +${int(X)} a un tiro che cura, o che fa danni da acido, da fuoco, necrotici o da veleno.`]],
    6: [["Due elisir al giorno", "Alla fine di un riposo lungo ne prepari due.", null]],
    9: [["Reagenti ristorativi", "Chi beve un tuo elisir ha anche PF temporanei, e lanci Ristorare inferiore senza slot.",
      (L, X) => `Chi beve un tuo elisir ottiene anche ${conMod("2d6", X.M.int)} PF temporanei. Lanci Ristorare inferiore senza slot e senza prepararlo, con le scorte da alchimista. ${perRiposo(int(X))}`]],
    15: [["Maestria nella chimica", "Resisti ad acido e veleno, non puoi essere avvelenato, e lanci gratis Ristorare superiore e Guarigione una volta ciascuno.",
      "Resisti ai danni da acido e da veleno (già nella scheda) e non puoi essere avvelenato. Con le scorte da alchimista lanci Ristorare superiore e Guarigione senza slot, senza prepararli e senza componenti materiali: una volta ciascuno per riposo lungo."],
      ["Tre elisir al giorno", "Alla fine di un riposo lungo ne prepari tre.", null]],
  }),
  risorse: (L, X) => [{ k: "elisir", nome: "Elisir sperimentali", testo: "Quelli preparati con il riposo: segna quelli bevuti · riposo lungo", max: L >= 15 ? 3 : L >= 6 ? 2 : 1, riposo: "lungo" },
    ...(L >= 9 ? [{ k: "reagenti", nome: "Reagenti ristorativi", testo: "Ristorare inferiore, senza slot · riposo lungo", max: int(X), riposo: "lungo" }] : []),
    ...(L >= 15 ? [{ k: "chimicaRistorare", nome: "Maestria nella chimica: Ristorare superiore", testo: "Senza slot · riposo lungo", max: 1, riposo: "lungo" }, { k: "chimicaGuarigione", nome: "Maestria nella chimica: Guarigione", testo: "Senza slot · riposo lungo", max: 1, riposo: "lungo" }] : [])],
}) };

/* il modello dell'armatura arcana: finché non lo si è scelto la scheda mostra le armi di tutti e due */
const modello = S => scelta(S || {}, "modello-armatura"), puoEssere = (S, m) => !modello(S) || modello(S) === m;
const armaiolo = { fonte: TASHA, armature: ["pesante"], attacchi: l => l >= 5 ? 2 : 1,
  velocita: (l, S) => l >= 3 && modello(S) === "infiltrato" ? { nome: "Passi potenziati", metri: 1.5 } : null,
  armi: (l, S) => l < 3 ? [] : [
    ...(puoEssere(S, "guardiano") ? [{ id: "guanti-tuono", n: "Guanti del tuono", t: "Tuono", ab: "int", dice: [1, 8], magic: 0, note: "a mani vuote; chi colpisci ha svantaggio contro gli altri fino al tuo prossimo turno" }] : []),
    ...(puoEssere(S, "infiltrato") ? [{ id: "lanciatore-fulmini", n: "Lanciatore di fulmini", t: "Fulmine", ab: "int", dice: [1, 6], magic: 0, ranged: true, note: "gittata 27/90 m; una volta per turno +1d6 da fulmine" }] : [])],
  ...compatta({
    nome: "Armaiolo", testo: "L'armatura diventa una seconda pelle: colpisce, protegge e fa da focus per la magia.",
    ...pronti("armaiolo", { 3: ["Dardo incantato", "Onda tonante"], 5: ["Frantumare", "Immagine speculare"], 9: ["Fulmine", "Trama ipnotica"], 13: ["Invisibilità superiore", "Scudo di fuoco"], 17: ["Muro di forza", "Passapareti"] }, {
      3: [["Strumenti del mestiere", "Sai usare le armature pesanti e gli strumenti da fabbro. Se sapevi già usarli, impari uno strumento da artigiano a tua scelta."],
        ["Armatura arcana", "Azione, con gli strumenti da fabbro in mano: l'armatura che indossi diventa arcana. Non chiede più Forza, fa da focus per i tuoi incantesimi, non si può togliere a forza e sostituisce gli arti mancanti. La metti o la togli con un'azione, l'elmo con un'azione bonus."],
        ["Modello di armatura", "Guardiano o Infiltrato: ognuno ha la sua arma, che usa l'Intelligenza. Lo cambi dopo ogni riposo.",
          (L, X, S) => { const m = modello(S), g = `Guardiano: i Guanti del tuono, e con l'azione bonus il Campo difensivo, ${L} PF temporanei. ${perRiposo(X.P)}`, i = "Infiltrato: il Lanciatore di fulmini, +1,5 m di velocità e vantaggio alle prove di Furtività.";
            return `${m === "guardiano" ? g : m === "infiltrato" ? i : `${g} ${i}`} Le armi sono già tra i tuoi attacchi. Dopo un riposo breve o lungo, con gli strumenti da fabbro, puoi passare all'altro modello${m ? " (da «Rivedi le scelte»)" : ""}.`; }]],
      5: [DUE],
      9: [["Modifiche all'armatura", "Corazza, stivali, elmo e arma dell'armatura contano come oggetti separati per le infusioni, e puoi averne due in più, se sono lì.",
        "Corazza, stivali, elmo e arma speciale dell'armatura arcana contano come oggetti separati: ognuno può avere la sua infusione. Puoi tenere due oggetti infusi in più del solito, se fanno parte dell'armatura."]],
      15: [["Armatura perfezionata", "Il modello dell'armatura diventa più forte.",
        (L, X, S) => [puoEssere(S, "guardiano") && `Guardiano: reazione, quando una creatura Grande o più piccola che vedi finisce il turno entro 9 m, tiro salvezza su Forza CD ${cd(X)} o la tiri verso di te fino a 9 m; se arriva entro 1,5 m la attacchi in mischia. ${perRiposo(X.P)}`,
          puoEssere(S, "infiltrato") && "Infiltrato: chi subisce i danni del Lanciatore di fulmini brilla fino al tuo prossimo turno. Ha svantaggio ad attaccarti, e il prossimo tiro per colpirlo ha vantaggio e fa 1d6 danni da fulmine in più."].filter(Boolean).join(" ")]],
    }),
    scelte: l => l === 3 ? [{ id: "modello-armatura", titolo: "Che modello di armatura arcana?", breve: "modello dell'armatura", opzioni: [
      { id: "guardiano", nome: "Guardiano", testo: "In prima linea: guanti che tuonano (1d8) e distraggono il nemico, e PF temporanei con l'azione bonus." },
      { id: "infiltrato", nome: "Infiltrato", testo: "Per le missioni silenziose: un'arma a distanza che lancia fulmini (1d6), più velocità e vantaggio a Furtività." }] }] : [],
    risorse: (L, X, S) => puoEssere(S, "guardiano") ? [{ k: "campoDifensivo", nome: "Campo difensivo", testo: `Azione bonus: ${L} PF temporanei · riposo lungo`, max: X.P, riposo: "lungo" },
      ...(L >= 15 ? [{ k: "attrazione", nome: "Armatura perfezionata", testo: "Reazione: tiri a te una creatura · riposo lungo", max: X.P, riposo: "lungo" }] : [])] : [],
  }) };

const artigliere = { fonte: TASHA, ...compatta({
  nome: "Artigliere", testo: "Un cannone magico al suo fianco, che spara, brucia o protegge i compagni.",
  ...pronti("artigliere", { 3: ["Onda tonante", "Scudo"], 5: ["Frantumare", "Raggio rovente"], 9: ["Muro di vento", "Palla di fuoco"], 13: ["Muro di fuoco", "Tempesta di ghiaccio"], 17: ["Cono di freddo", "Muro di forza"] }, {
    3: [strumenti("gli strumenti da intagliatore"), ["Cannone occulto", "Azione: crei un cannone magico che spara, lancia fiamme o dà PF temporanei. Lo comandi con l'azione bonus.",
      (L, X) => { const d = L >= 9 ? 3 : 2; return `Azione, con gli strumenti da intagliatore o da fabbro: crei un cannone Piccolo o Minuscolo entro 1,5 m, per 1 ora. La prima volta è gratis, poi costa uno slot fino al prossimo riposo lungo. CA 18, ${5 * L} PF, immune a veleno e danni psichici. Azione bonus, se sei entro 18 m: si sposta di 4,5 m, se ha le gambe, e si attiva. Balista della forza: ${sg(X.P + X.M.int)} per colpire entro 36 m, ${d}d8 danni da forza e 1,5 m di spinta. Lanciafiamme: cono di 4,5 m, tiro salvezza su Destrezza CD ${cd(X)}, ${d}d8 danni da fuoco o la metà. Protettore: chi vuoi tu entro 3 m dal cannone ha 1d8+${int(X)} PF temporanei. Riparare gli rende 2d6 PF.`; }]],
    5: [["Arma da fuoco arcana", "Incidi una bacchetta, un bastone o una verga: gli incantesimi lanciati con quella fanno 1d8 danni in più.",
      "Dopo un riposo lungo, con gli strumenti da intagliatore, incidi una bacchetta, un bastone o una verga: finché non ne incidi un'altra è il tuo focus, e ogni incantesimo da artefice lanciato con quella ha +1d8 a uno dei tiri per i danni."]],
    9: [["Cannone esplosivo", "Il cannone fa 1d8 danni in più, e puoi farlo esplodere.",
      (L, X) => `Azione, se sei entro 18 m: fai esplodere il cannone. Chi è entro 6 m fa un tiro salvezza su Destrezza CD ${cd(X)}: 3d8 danni da forza, o la metà.`]],
    15: [["Posizione fortificata", "Due cannoni insieme, e chi ci sta vicino è a mezza copertura.",
      "Tu e gli alleati entro 3 m da un tuo cannone avete mezza copertura (+2 alla CA e ai tiri salvezza su Destrezza). Puoi avere due cannoni: li crei con la stessa azione, spendendo per il secondo uno slot, e li attivi con la stessa azione bonus."]],
  }),
  riserva: l => l >= 3 ? { k: "cannone", nome: "PF del cannone occulto", testo: "Segna quelli che perde · riposo lungo", max: 5 * l, riposo: "lungo" } : null,
  risorse: () => [{ k: "creaCannone", nome: "Cannone occulto", testo: "Azione: crearne uno senza spendere slot · riposo lungo", max: 1, riposo: "lungo" }],
}) };

const pfDifensore = (l, X) => 2 + X.M.int + 5 * l;
const fabbro = { fonte: TASHA, attacchi: l => l >= 5 ? 2 : 1,
  /* Pronto per la battaglia: con un'arma magica l'Intelligenza può prendere il posto di Forza e Destrezza */
  carArma: (l, a, magica) => l >= 3 && magica ? "int" : null,
  ...compatta({
    nome: "Fabbro da battaglia", testo: "Combatte accanto a un difensore d'acciaio che ha costruito, e rimette in piedi i compagni.",
    ...pronti("fabbro da battaglia", { 3: ["Eroismo", "Scudo"], 5: ["Punizione marchiante", "Legame protettivo"], 9: ["Aura di vitalità", "Raffica evocata"], 13: ["Aura di purezza", "Scudo di fuoco"], 17: ["Cura ferite di massa", "Punizione esiliante"] }, {
      3: [strumenti("gli strumenti da fabbro"), ["Pronto per la battaglia", "Sai usare le armi da guerra, e con le armi magiche attacchi con l'Intelligenza.", "Sai usare le armi da guerra. Con un'arma magica usi l'Intelligenza al posto di Forza o Destrezza, se è meglio: è già nei numeri dei tuoi attacchi."],
        ["Difensore d'acciaio", "Un compagno meccanico che combatte al tuo fianco e protegge chi gli sta vicino.",
          (L, X) => `Agisce subito dopo di te: si muove e usa le reazioni da solo, ma per qualcosa di diverso dallo schivare serve un ordine con la tua azione bonus. CA ${L >= 15 ? 17 : 15}, ${pfDifensore(L, X)} PF, velocità 12 m, immune al veleno, non può essere sorpreso. Squarcio: ${sg(X.P + X.M.int)} per colpire, 1d8+${X.P} danni da forza. Riparazione, 3 volte al giorno: 2d8+${X.P} PF a sé o a un costrutto entro 1,5 m. Con la sua reazione dà svantaggio a chi attacca un altro entro 1,5 m da lui${L >= 15 ? `, e chi ha attaccato subisce ${conMod("1d4", X.M.int)} danni da forza` : ""}. Riparare gli rende 2d6 PF; se è morto da meno di 1 ora lo rianimi con un'azione e uno slot, se no ne crei un altro alla fine di un riposo lungo.`]],
      5: [DUE],
      9: [["Scossa arcana", "Quando tu, con un'arma magica, o il difensore colpite, l'energia fa danni in più o cura qualcuno.",
        (L, X) => `Quando colpisci con un'arma magica, o colpisce il tuo difensore, una volta per turno: ${L >= 15 ? 4 : 2}d6 danni da forza in più, oppure ${L >= 15 ? 4 : 2}d6 PF a una creatura o un oggetto che vedi entro 9 m dal bersaglio. ${perRiposo(int(X))}`]],
      15: [["Difensore migliorato", "La scossa arcana passa a 4d6; il difensore ha +2 alla CA, e chi viene deviato dalla sua reazione subisce danni.", null]],
    }),
    riserva: (l, X) => l >= 3 && X ? { k: "difensore", nome: "PF del difensore d'acciaio", testo: "Segna quelli che perde · riposo lungo", max: Math.max(1, pfDifensore(l, X)), riposo: "lungo" } : null,
    risorse: (L, X) => [{ k: "riparazione", nome: "Riparazione del difensore", testo: `Azione del difensore: 2d8+${X.P} PF · riposo lungo`, max: 3, riposo: "lungo" },
      ...(L >= 9 ? [{ k: "scossaArcana", nome: "Scossa arcana", testo: `Quando colpisci: ${L >= 15 ? 4 : 2}d6 danni o cure · riposo lungo`, max: int(X), riposo: "lungo" }] : [])],
  }) };

export const ARTEFICE = { alchimista, armaiolo, artigliere, fabbro };
