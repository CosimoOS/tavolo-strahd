/* Le vie del monaco oltre a quella della Mano Aperta: Ombra e Quattro Elementi (Manuale del Giocatore), Misericordia e Sé Astrale
   (Calderone di Tasha). Il prezzo in ki sta in testa a ogni testo: la pagina «Tocca a te» lo legge da lì.
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, cdDi, scelteElenco, conMod, dadoArti as dado } from "../comune.js";

const PHB = "Manuale del Giocatore", TASHA = "Calderone di Tasha";
const cd = X => cdDi(X, "sag");

const ombra = { fonte: PHB, ...compatta({
  nome: "Via dell'Ombra", testo: "Spie e assassini che si muovono nel buio: silenzio, passi da un'ombra all'altra, invisibilità.",
  per: {
    3: [["Arti dell'ombra", "2 ki, azione: lanci Oscurità, Passare senza tracce, Scurovisione o Silenzio senza componenti materiali. Conosci anche il trucchetto Illusione minore."]],
    6: [["Passo dell'ombra", "Azione bonus, se sei nella penombra o al buio: ti teletrasporti fino a 18 m in un punto libero che vedi, anche lui in ombra, e hai vantaggio al prossimo attacco in mischia di questo turno."]],
    11: [["Manto d'ombra", "Azione, se sei nella penombra o al buio: diventi invisibile finché non attacchi, non lanci un incantesimo o non finisci in piena luce."]],
    17: [["Opportunista", "Reazione, quando qualcun altro colpisce con un attacco una creatura entro 1,5 m da te: la attacchi in mischia."]],
  },
}) };

/* Le discipline dei Quattro Elementi: [nome-chiave, nome, da che livello, il prezzo e quando, che cosa fa]. cd: « CD 13», o niente
   nella finestra, dove i numeri del personaggio non ci sono ancora */
const DISCIPLINE = [
  ["zanne", "Zanne del serpente di fuoco", 3, "Prima di attaccare, 1 ki", () => "fino alla fine del turno i tuoi colpi senz'armi arrivano 3 m più lontano e fanno danni da fuoco. Quando uno va a segno, con 1 altro ki fa anche +1d10 danni da fuoco."],
  ["pugno-tuoni", "Pugno dei quattro tuoni", 3, "2 ki, azione", c => `lanci Onda tonante: chi è nel cubo di 4,5 m accanto a te fa un tiro salvezza su Costituzione${c}, o subisce 2d8 danni da tuono ed è spinto di 3 m; se riesce, metà danni e basta.`],
  ["pugno-aria", "Pugno d'aria compressa", 3, "2 ki, azione", c => `una creatura entro 9 m fa un tiro salvezza su Forza${c}, o subisce 3d10 danni contundenti e puoi spingerla di 6 m e buttarla a terra; se riesce, metà danni e basta. +1d10 per ogni ki in più.`],
  ["spiriti-vento", "Impeto degli spiriti del vento", 3, "2 ki, azione", c => `lanci Folata di vento (concentrazione): una linea di vento lunga 18 m che spinge via chi non supera un tiro salvezza su Forza${c}.`],
  ["fiume", "Plasmare il fiume", 3, "1 ki, azione", () => "in un'area di ghiaccio o d'acqua entro 36 m, larga al massimo 9 m, ghiacci l'acqua, sciogli il ghiaccio o gli dai la forma che vuoi (muri, pilastri, fossi), alta al massimo la metà della larghezza. Non puoi intrappolare né ferire nessuno."],
  ["braci", "Colpo delle braci", 3, "2 ki, azione", c => `lanci Mani brucianti: chi è nel cono di 4,5 m fa un tiro salvezza su Destrezza${c}, o subisce 3d6 danni da fuoco; la metà se riesce.`],
  ["frusta", "Frusta d'acqua", 3, "2 ki, azione bonus", c => `una creatura che vedi entro 9 m fa un tiro salvezza su Destrezza${c}, o subisce 3d10 danni contundenti e puoi buttarla a terra o tirarla verso di te fino a 7,5 m; se riesce, metà danni e basta. +1d10 per ogni ki in più.`],
  ["vento-nord", "Morsa del vento del nord", 6, "3 ki, azione", c => `lanci Blocca persone (concentrazione): un umanoide entro 18 m fa un tiro salvezza su Saggezza${c}, o resta paralizzato; ripete il tiro alla fine di ogni suo turno.`],
  ["gong", "Gong della vetta", 6, "3 ki, azione", c => `lanci Frantumare: chi è entro 3 m da un punto che vedi, entro 18 m, fa un tiro salvezza su Costituzione${c}, o subisce 3d8 danni da tuono; la metà se riesce.`],
  ["montagna", "Difesa della montagna eterna", 11, "5 ki, azione", () => "lanci Pelle di pietra su di te (concentrazione): per 1 ora resisti ai danni contundenti, perforanti e taglienti non magici."],
  ["fenice", "Fiamme della fenice", 11, "4 ki, azione", c => `lanci Palla di fuoco: chi è entro 6 m da un punto che vedi, entro 45 m, fa un tiro salvezza su Destrezza${c}, o subisce 8d6 danni da fuoco; la metà se riesce.`],
  ["nebbia", "Posizione della nebbia", 11, "4 ki, azione", () => "lanci Forma gassosa su di te (concentrazione): per 1 ora sei una nuvola che vola a 3 m e passa dalle fessure, ma non attacca."],
  ["cavalcare-vento", "Cavalcare il vento", 11, "4 ki, azione", () => "lanci Volare su di te (concentrazione): per 10 minuti voli a 18 m."],
  ["soffio-inverno", "Soffio dell'inverno", 17, "6 ki, azione", c => `lanci Cono di freddo: chi è nel cono di 18 m fa un tiro salvezza su Costituzione${c}, o subisce 8d8 danni da freddo; la metà se riesce.`],
  ["fiume-fiamme", "Fiume di fiamme", 17, "5 ki, azione", c => `lanci Muro di fuoco (concentrazione): chi è nello spazio in cui compare fa un tiro salvezza su Destrezza${c}, o subisce 5d8 danni da fuoco, la metà se riesce; poi brucia chi gli sta accanto dalla parte che scegli.`],
  ["onda-terra", "Onda di terra", 17, "6 ki, azione", () => "lanci Muro di pietra (concentrazione): un muro solido entro 36 m, della forma che vuoi; se mantieni la concentrazione per 10 minuti resta per sempre."],
];
const maxKi = l => l >= 17 ? 6 : l >= 13 ? 5 : l >= 9 ? 4 : 3;
const disciplineDi = S => DISCIPLINE.filter(d => scelteElenco(S, "disciplina").includes(d[0]));
const nuovaDisciplina = ["Un'altra disciplina", "La scegli qui sotto; se vuoi, cambi anche una di quelle che hai già.", null];
const quattroElementi = { fonte: PHB, ...compatta({
  nome: "Via dei Quattro Elementi", testo: "Il ki che piega acqua, aria, fuoco e terra: ogni disciplina è una magia che si paga con i tuoi punti.",
  per: {
    3: [["Discepolo degli elementi", "Conosci una disciplina elementale, da scegliere qui sotto; le altre arrivano al 6°, 11° e 17° livello.",
        (L, X, S) => { const n = disciplineDi(S).length; return `${n ? `Conosci ${n === 1 ? "una disciplina" : `${n} discipline`}, oltre a Sintonia elementale` : "Le discipline sono ancora da scegliere"}. CD ${cd(X)}. Quelle che lanciano un incantesimo non chiedono componenti materiali${L >= 5 ? `, e con 1 ki in più per livello lo lanci più forte: al massimo ${maxKi(L)} ki in tutto` : ""}.`; }],
      ["Sintonia elementale", "Azione: piccoli effetti innocui entro 9 m: scintille, un soffio d'aria o un po' di nebbia, accendere o spegnere una candela, scaldare o raffreddare un oggetto per 1 ora, dare per 1 minuto una forma a terra, acqua, fuoco o nebbia."]],
    5: [["Discipline più forti", "Con 1 ki in più per livello lanci più forte l'incantesimo di una disciplina: per ora al massimo 3 ki in tutto.", null]],
    6: [nuovaDisciplina], 11: [nuovaDisciplina], 17: [nuovaDisciplina],
  },
  voci: (L, X, S) => disciplineDi(S).map(([, nome, , quando, fa]) => [`Disciplina: ${nome}`, `${quando}: ${fa(` CD ${cd(X)}`)}`]),
  scelte: (l, S) => [3, 6, 11, 17].includes(l) ? [{ id: "disciplina", titolo: "Disciplina elementale",
    opzioni: DISCIPLINE.filter(d => d[2] <= l && !scelteElenco(S, "disciplina").includes(d[0])).map(([id, nome, , quando, fa]) => ({ id, nome, testo: `${quando}: ${fa("")}` })) }] : [],
  extraDanni: (l, X, S) => scelteElenco(S, "disciplina").includes("zanne") ? [{ id: "zanne-serpente", nome: "Zanne del serpente di fuoco", parti: [{ n: 1, f: 10, t: "fuoco" }], mischia: true, nota: "1 ki, dopo averne speso uno per accenderle; colpi senz'armi" }] : [],
}) };

/* ---------- Calderone di Tasha ---------- */
const misericordia = { fonte: TASHA, abilita: () => ["Intuizione", "Medicina"], ...compatta({
  nome: "Via della Misericordia", testo: "Guaritori con la maschera: la stessa mano che chiude le ferite sa anche aprirle.",
  per: {
    3: [["Strumenti di misericordia", "Competenza in Intuizione, in Medicina e nella borsa da erborista. Porti spesso una maschera, dell'aspetto che vuoi."],
      ["Mano guaritrice", "1 ki, azione: tocchi una creatura e le rendi un po' di PF. Anche al posto di un colpo della Raffica di colpi.",
        (L, X) => `1 ki, azione: tocchi una creatura, che recupera ${conMod(`1d${dado(L)}`, X.M.sag)} PF${L >= 6 ? " e, se vuoi, si libera di una malattia o di una condizione: accecata, assordata, avvelenata, paralizzata o stordita" : ""}. Con la Raffica di colpi puoi usarla al posto di ${L >= 11 ? "ogni colpo" : "un colpo"}, senza spendere altro ki.`],
      ["Mano del dolore", "Una volta per turno, quando colpisci senz'armi, 1 ki: danni necrotici in più.",
        (L, X) => `Una volta per turno, quando colpisci senz'armi, 1 ki: +${conMod(`1d${dado(L)}`, X.M.sag)} danni necrotici${L >= 6 ? ", e se vuoi il bersaglio resta avvelenato fino alla fine del tuo prossimo turno" : ""}.${L >= 11 ? " Durante la Raffica di colpi non costa ki." : ""}`]],
    6: [["Tocco del medico", "La Mano guaritrice toglie anche una malattia o una condizione; la Mano del dolore avvelena.", null]],
    11: [["Raffica di guarigione e dolore", "Con la Raffica di colpi ogni colpo può diventare una Mano guaritrice, e la Mano del dolore non costa ki.", null]],
    17: [["Mano della misericordia suprema", "Azione e 5 ki: riporti in vita una creatura morta da meno di un giorno, una volta per riposo lungo.",
      (L, X) => `5 ki, azione: tocchi una creatura morta da meno di 24 ore, che torna in vita con ${conMod("4d10", X.M.sag)} PF e senza condizioni che la accecano, assordano, avvelenano, paralizzano o stordiscono. Una volta per riposo lungo.`]],
  },
  risorse: L => L >= 17 ? [{ k: "misericordiaSuprema", nome: "Mano della misericordia suprema", testo: "Azione e 5 ki: riporti in vita chi è morto da poco · riposo lungo", max: 1, riposo: "lungo", insieme: { k: "ki", costo: 5 } }] : [],
  extraDanni: (l, X) => [{ id: "mano-dolore", nome: "Mano del dolore", parti: [{ n: 1, f: dado(l), mod: X.M.sag, t: "necrotici" }], volte: "turno", mischia: true, nota: `${l >= 11 ? "1 ki, gratis con la Raffica di colpi" : "1 ki"}, una volta per turno, colpi senz'armi` }],
}) };

const seAstrale = { fonte: TASHA, armi: l => [{ id: "braccia-astrali", n: "Braccia del sé astrale", t: "Da forza", ab: "sag", dice: [1, dado(l)], magic: 0, note: "dopo averle evocate, portata 3 m nel tuo turno" }], ...compatta({
  nome: "Via del Sé Astrale", testo: "Il corpo è solo un'illusione: evochi il tuo vero sé, un pezzo alla volta, e combatti con le sue braccia.",
  per: {
    3: [["Braccia del sé astrale", "1 ki, azione bonus: braccia spettrali per 10 minuti, con cui colpisci più lontano usando la Saggezza.",
      (L, X) => `1 ki, azione bonus: compaiono per 10 minuti, e chi vuoi tu entro 3 m fa un tiro salvezza su Destrezza CD ${cd(X)} o subisce 2d${dado(L)} danni da forza. Finché ci sono, usi la Saggezza al posto della Forza nelle prove e nei tiri salvezza, e i tuoi colpi con le braccia (già tra gli attacchi) usano la Saggezza e nel tuo turno arrivano 1,5 m più lontano.`]],
    6: [["Volto del sé astrale", "1 ki, azione bonus, anche la stessa delle braccia: per 10 minuti vedi fino a 36 m anche nel buio magico, hai vantaggio in Intuizione e Intimidire, e la tua voce arriva a uno solo entro 18 m o a tutti entro 180 m."]],
    11: [["Corpo del sé astrale", "Quando hai evocato insieme braccia e volto compare anche il corpo, senza spendere altro: devia l'energia e rende più forti le braccia."],
      ["Deviare energia", "Reazione, quando subisci danni da acido, forza, freddo, fulmine, fuoco o tuono con il corpo astrale evocato: li riduci.",
        (L, X) => `Reazione, quando subisci danni da acido, forza, freddo, fulmine, fuoco o tuono: li riduci di ${conMod("1d10", X.M.sag)}, almeno di 1. Solo con il corpo astrale evocato.`],
      ["Braccia potenziate", "Una volta per turno, quando colpisci con le Braccia del sé astrale: danni in più.",
        L => `Una volta per turno, quando colpisci con le Braccia del sé astrale: +1d${dado(L)} danni da forza. Solo con il corpo astrale evocato.`]],
    17: [["Sé astrale risvegliato", "5 ki, azione bonus: per 10 minuti evochi insieme braccia, volto e corpo. Hai +2 alla CA, e i tuoi attacchi diventano tre invece di due se li fai tutti con le braccia."]],
  },
  extraDanni: l => l >= 11 ? [{ id: "braccia-potenziate", nome: "Braccia potenziate", parti: [{ n: 1, f: dado(l), t: "forza" }], volte: "turno", mischia: true, nota: "una volta per turno, con le braccia astrali e il corpo evocato" }] : [],
}) };

export const MONACO = { ombra, "quattro-elementi": quattroElementi, misericordia, "se-astrale": seAstrale };
