/* Gli archetipi del ranger oltre al Cacciatore: Signore delle bestie (Manuale del Giocatore, con i compagni primordiali di Tasha),
   Viandante fatato e Custode degli sciami (Calderone di Tasha), Cacciatore delle Tenebre, Viandante dell'Orizzonte e Uccisore di Mostri (Guida di Xanathar).
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, conPronti, cdDi, perRiposo, almeno1, scelta } from "../comune.js";

const PHB = "Manuale del Giocatore", TASHA = "Calderone di Tasha";
const cd = X => cdDi(X, "sag"), aPiu = n => `${n < 0 ? "−" : "+"}${Math.abs(n)}`;
const conosciuti = (nome, pronti, per) => conPronti(nome, pronti, per, "senza contare tra i conosciuti");

/* i compagni primordiali: pf [fissi, per livello] · dadi del colpo con la sua caratteristica (la competenza si aggiunge) */
const BESTIE = {
  terra: { nome: "Bestia della terra", pf: [5, 5], velocita: "12 m, e altrettanto quando si arrampica", punteggi: "For 14, Des 14, Cos 15, Int 8, Sag 14, Car 11", colpo: "Dilaniare", dadi: "1d8", mod: 2, tipo: "taglienti",
    testo: "Corre, si arrampica e travolge caricando.", speciale: X => `Se prima di colpire corre dritta per almeno 6 m verso il bersaglio, fa 1d6 danni in più e lui cade prono se fallisce un tiro salvezza su Forza CD ${cd(X)}.` },
  mare: { nome: "Bestia del mare", pf: [5, 5], velocita: "1,5 m, 18 m a nuoto", punteggi: "For 14, Des 14, Cos 15, Int 8, Sag 14, Car 11", colpo: "Colpo afferrante", dadi: "1d6", mod: 2, tipo: "contundenti o perforanti",
    testo: "Nuota velocissima e afferra chi colpisce.", speciale: X => `Chi colpisce resta afferrato (CD ${cd(X)} per liberarsi), e finché lo tiene può attaccare solo lui. Respira nell'aria e nell'acqua.` },
  cielo: { nome: "Bestia del cielo", pf: [4, 4], velocita: "3 m, 18 m in volo", punteggi: "For 6, Des 16, Cos 13, Int 8, Sag 14, Car 11", colpo: "Sbrandellare", dadi: "1d4", mod: 3, tipo: "taglienti",
    testo: "Piccola e veloce: vola via dai nemici senza rischi.", speciale: () => "Quando vola via dalla portata di un nemico non provoca attacchi di opportunità." },
};
/* il compagno primordiale scelto; niente senza le regole di Tasha o con una bestia vera */
const primordiale = (S, opz) => (opz && opz.tasha && BESTIE[scelta(S || {}, "compagno")]) || null;

/* il compagno primordiale, per primo tra i suoi privilegi: gli ordini che gli si danno e com'è fatto */
const vociPrimordiale = (X, S, opz) => { const b = primordiale(S, opz); return b ? [
  ["Compagno primordiale", `Azione bonus: gli ordini di attaccare (${b.colpo}: ${aPiu(X.P + X.M.sag)} a colpire, ${b.dadi}+${b.mod + X.P} danni ${b.tipo}), scattare, disimpegnarsi o aiutare. Senza ordini si muove e schiva. Può anche attaccare al posto di un tuo attacco. Se muore, entro un'ora lo riporti in vita toccandolo e spendendo uno slot; dopo un riposo lungo puoi chiamarne uno di un altro tipo.`],
  [b.nome, `CA ${13 + X.P}, velocità ${b.velocita}. ${b.punteggi}, e +${X.P} a ogni sua prova e tiro salvezza. Vede al buio entro 18 m. ${b.speciale(X)}`],
] : []; };

const conBestia = { fonte: PHB, ...compatta({
  nome: "Signore delle bestie", testo: "Un compagno animale che combatte ai tuoi ordini.",
  per: {
    3: [["Compagno del ranger", "Una bestia combatte al tuo fianco e ubbidisce ai tuoi ordini.", (L, X, S, opz) => primordiale(S, opz) ? null
      : `Azione: gli ordini di attaccare, scattare, disimpegnarsi, schivare o aiutare${L >= 5 ? "; se lo fai attaccare, attacchi una volta anche tu" : ""}. Farlo muovere non costa niente. È una bestia Media o più piccola, di grado di sfida 1/4 al massimo, e somma +${X.P} alla CA, ai colpi, ai danni e a ciò in cui è competente. Se muore, in 8 ore ti leghi a un'altra.`]],
    7: [["Addestramento eccezionale", "Con l'azione bonus gli ordini di scattare, disimpegnarsi, schivare o aiutare, e i suoi attacchi contano come magici.", (L, X, S, opz) => primordiale(S, opz) ? "Gli attacchi del compagno contano come magici."
      : "Azione bonus, nei turni in cui il compagno non attacca: gli ordini di scattare, disimpegnarsi, schivare o aiutare. I suoi attacchi contano come magici."]],
    11: [["Furia bestiale", "Quando gli ordini di attaccare, il compagno attacca due volte."]],
    15: [["Condividere incantesimi", "Un incantesimo che lanci su di te vale anche per il compagno, se è entro 9 m."]],
  },
}),
  scelte: (l, S, opz) => l === 3 && opz && opz.tasha ? [{ id: "compagno", titolo: "Che compagno hai?", breve: "compagno", opzioni: [
    { id: "bestia", nome: "Una bestia vera", testo: "Un lupo, una pantera, un falco… con i numeri del Manuale dei Mostri. Attacca quando gliel'ordini con la tua azione." },
    ...Object.entries(BESTIE).map(([id, b]) => ({ id, nome: `${b.nome} (Tasha)`, testo: `Compagno primordiale, con i numeri che crescono con te e gli ordini con l'azione bonus. ${b.testo}` })),
  ] }] : [],
  /* i PF del compagno: si segnano quelli che perde */
  riserva: (l, X, S, opz) => { if (l < 3) return null; const b = primordiale(S, opz), [fissi, perLivello] = b ? b.pf : [0, 4];
    return { k: "pfCompagno", nome: "PF del compagno", testo: `${b ? b.nome : "O quelli della bestia, se sono di più"} · riposo lungo`, max: fissi + perLivello * l, riposo: "lungo" }; },
};
const bestie = { ...conBestia, privilegi: (L, X, S, opz) => [...vociPrimordiale(X, S, opz), ...conBestia.privilegi(L, X, S, opz)] };

/* ---------- Calderone di Tasha ---------- */
const DONI = [["farfalle", "Farfalle", "Farfalle illusorie ti volano intorno quando riposi."], ["fiori", "Fiori", "A ogni alba ti spuntano fiori freschi tra i capelli."], ["profumo", "Profumo", "Sai sempre di spezie, o di erbe buone."],
  ["ombra", "Ombra danzante", "La tua ombra balla quando nessuno la guarda."], ["corna", "Corna", "Ti sono cresciute corna, o palchi da cervo."], ["stagioni", "Colori di stagione", "La tua pelle e i tuoi capelli cambiano colore con le stagioni."]]
  .map(([id, nome, testo]) => ({ id, nome, testo }));
const FASCINO = ["Inganno", "Intrattenere", "Persuasione"];

const viandante = { fonte: TASHA, bonusProve: (l, M) => l >= 3 ? { car: almeno1(M.sag) } : {}, ...compatta({
  nome: "Viandante fatato", testo: "Toccato dalla Selva Fatata: affascinante con gli amici, terribile con i nemici.",
  ...conosciuti("Magia del viandante fatato", { 3: ["Charme su persone"], 5: ["Passo velato"], 9: ["Dissolvi magie"], 13: ["Porta dimensionale"], 17: ["Fuorviare"] }, {
    3: [["Colpi terribili", "Quando colpisci con un'arma puoi fare 1d4 danni psichici in più, una volta per turno per ogni bersaglio.",
        L => `Quando colpisci con un'arma: 1d${L >= 11 ? 6 : 4} danni psichici in più, una volta per turno per ogni bersaglio.`],
      ["Fascino ultraterreno", "Sommi la Saggezza a tutte le prove di Carisma, e diventi competente in Inganno, Intrattenere o Persuasione.",
        (L, X) => `+${almeno1(X.M.sag)} a tutte le prove di Carisma: è già nei numeri delle abilità.`]],
    7: [["Scambio seducente", "Hai vantaggio ai tiri salvezza contro chi ti affascina o ti spaventa. E quando qualcuno vicino resiste a un effetto così, con la reazione lo giri su un'altra creatura.",
      (L, X) => `Reazione, quando una creatura che vedi entro 36 m supera un tiro salvezza contro l'essere affascinata o spaventata: un'altra che vedi entro 36 m fa un tiro salvezza su Saggezza CD ${cd(X)}, o per 1 minuto è affascinata o spaventata, come vuoi tu; ripete il tiro alla fine di ogni suo turno. Tu contro quegli effetti hai vantaggio.`]],
    11: [["Colpi terribili più forti", "I danni psichici in più diventano 1d6.", null],
      ["Rinforzi fatati", "Conosci Evoca folletto e lo lanci senza componenti materiali; una volta per riposo lungo anche senza slot.",
        "Azione: lanci Evoca folletto senza slot. Quando lo lanci non ti servono i componenti materiali, e puoi farlo durare solo 1 minuto per non doverti concentrare. Una volta per riposo lungo."]],
    15: [["Viandante velato", "Azione bonus: lanci Passo velato senza slot, e quando lo lanci puoi portare con te un compagno vicino.",
      (L, X) => `Azione bonus: lanci Passo velato senza slot. Ogni volta che lo lanci puoi portare con te una creatura consenziente entro 1,5 m, che ricompare accanto a te. ${perRiposo(almeno1(X.M.sag))}`]],
  }),
  voci: (L, X, S) => { const d = DONI.find(x => x.id === scelta(S, "dono-fatato")); return d ? [["Dono della Selva Fatata", d.testo]] : []; },
  scelte: l => l === 3 ? [{ id: "abilita-fatata", tipo: "abilita", quante: 1, tra: FASCINO, titolo: "Fascino ultraterreno: un'abilità" }, { id: "dono-fatato", titolo: "Dono della Selva Fatata", opzioni: DONI }] : [],
  extraDanni: L => L >= 3 ? [{ id: "colpi-terribili", nome: "Colpi terribili", parti: [{ n: 1, f: L >= 11 ? 6 : 4, t: "psichici" }], volte: "turno", nota: "una volta per turno per ogni bersaglio" }] : [],
  risorse: (L, X) => [...(L >= 11 ? [{ k: "rinforziFatati", nome: "Rinforzi fatati", testo: "Evoca folletto senza slot · riposo lungo", max: 1, riposo: "lungo" }] : []),
    ...(L >= 15 ? [{ k: "viandanteVelato", nome: "Viandante velato", testo: "Passo velato senza slot · riposo lungo", max: almeno1(X.M.sag), riposo: "lungo" }] : [])],
}) };
/* Evoca folletto arriva con un privilegio suo, non con la tabella degli altri: si aggiunge a parte */
const conFolletto = s => ({ ...s, incantesimiPronti: (L, S) => [...s.incantesimiPronti(L, S), ...(L >= 11 ? ["Evoca folletto (Tasha)"] : [])] });

const sciami = { fonte: TASHA, ...compatta({
  nome: "Custode degli sciami", testo: "Uno sciame di spiriti della natura ti brulica addosso, e ti aiuta a ogni colpo.",
  ...conosciuti("Magia del custode degli sciami", { 3: ["Luminescenza", "Mano magica"], 5: ["Ragnatela"], 9: ["Forma gassosa"], 13: ["Occhio arcano"], 17: ["Piaga degli insetti"] }, {
    3: [["Sciame riunito", "Una volta per turno, quando colpisci, lo sciame fa danni in più, o sposta il bersaglio, o sposta te.",
      (L, X) => `Una volta per turno, quando colpisci, lo sciame fa una cosa a scelta: 1d${L >= 11 ? 8 : 6} danni perforanti in più; oppure il bersaglio, se fallisce un tiro salvezza su Forza CD ${cd(X)}, è spostato di 4,5 m dove vuoi tu${L >= 11 ? " e, se vuoi, cade prono" : ""}; oppure sposta te di 1,5 m${L >= 11 ? ", e fino al tuo prossimo turno hai mezza copertura" : ""}.`]],
    7: [["Marea avvolgente", "Azione bonus: per 1 minuto lo sciame ti solleva e ti fa volare.",
      (L, X) => `Azione bonus: per 1 minuto lo sciame ti solleva, voli con velocità 3 m e resti sospeso in aria. Finisce se sei incapacitato. ${perRiposo(X.P)}`]],
    11: [["Sciame possente", "Lo sciame fa 1d8 danni, può far cadere prono chi sposta, e quando sposta te ti dà mezza copertura.", null]],
    15: [["Dispersione brulicante", "Reazione, quando subisci danni: ti dissolvi nello sciame, ne dimezzi i danni e ricompari poco lontano.",
      (L, X) => `Reazione, quando subisci danni: resisti a quei danni, sparisci nello sciame e ricompari in un posto libero che vedi entro 9 m. ${perRiposo(X.P)}`]],
  }),
  voci: (L, X, S) => { const a = scelta(S, "aspetto-sciame"); return a ? [["Aspetto dello sciame", `${a}.`]] : []; },
  scelte: l => l === 3 ? [{ id: "aspetto-sciame", tipo: "testo", titolo: "Che aspetto ha il tuo sciame?", breve: "aspetto dello sciame", segnaposto: "Insetti, uccellini, rametti, folletti…" }] : [],
  extraDanni: L => L >= 3 ? [{ id: "sciame", nome: "Sciame riunito", parti: [{ n: 1, f: L >= 11 ? 8 : 6, t: "perforanti" }], volte: "turno", nota: "una volta per turno, al posto di spostare qualcuno" }] : [],
  risorse: (L, X) => [...(L >= 7 ? [{ k: "mareaAvvolgente", nome: "Marea avvolgente", testo: "Azione bonus: voli per 1 minuto · riposo lungo", max: X.P, riposo: "lungo" }] : []),
    ...(L >= 15 ? [{ k: "dispersione", nome: "Dispersione brulicante", testo: "Reazione: resisti e ti sposti · riposo lungo", max: X.P, riposo: "lungo" }] : [])],
}) };

/* ---------- Guida di Xanathar ---------- */
const XANATHAR = "Guida di Xanathar", contata = (k, nome, testo, max, riposo = "lungo") => ({ k, nome, testo: `${testo} · riposo ${riposo}`, max, riposo });
const tenebre = { fonte: XANATHAR, bonusIni: (l, P, M) => Math.max(0, M.sag), tsExtra: l => l >= 7 ? ["sag"] : [], ...compatta({
  nome: "Cacciatore delle Tenebre", testo: "A casa dove gli altri hanno paura: colpisci per primo, dal buio, e nessuno ti vede arrivare. In inglese: Gloom Stalker.",
  ...conosciuti("Magia del cacciatore delle tenebre", { 3: ["Camuffare se stesso"], 5: ["Trucco della corda"], 9: ["Paura"], 13: ["Invisibilità superiore"], 17: ["Sembrare"] }, {
    3: [["Imboscata terrificante", "Sommi la Saggezza all'iniziativa. Nel tuo primo turno di uno scontro ti muovi 3 m in più, e se attacchi con l'azione fai un attacco in più, che se va a segno fa +1d8 danni.",
        (L, X) => `${X.M.sag > 0 ? `+${X.M.sag} all'iniziativa, già nel numero. ` : ""}Nel tuo primo turno di uno scontro ti muovi 3 m in più, e se attacchi con l'azione fai un attacco in più: se va a segno, +1d8 danni.`],
      ["Vista dell'ombra", "Vedi al buio entro 18 m, o 9 m più lontano se già ci vedevi. Finché sei al buio, chi conta sulla sua scurovisione per vederti non ti vede."]],
    7: [["Mente di ferro", "Competenza nei tiri salvezza su Saggezza.", "Competenza nei tiri salvezza su Saggezza: è già nei numeri. Se l'avevi già, al suo posto prendi Intelligenza o Carisma: accendila tu, toccando il tiro salvezza."]],
    11: [["Raffica del cacciatore", "Una volta per ogni tuo turno, se manchi un attacco con un'arma ne fai subito un altro."]],
    15: [["Schivata dell'ombra", "Reazione, quando una creatura tira per colpirti senza avere vantaggio: il suo tiro ha svantaggio. Lo decidi prima di sapere com'è andato."]],
  }),
  extraDanni: () => [{ id: "agguato-tenebre", nome: "Imboscata terrificante", parti: [{ n: 1, f: 8, t: "arma" }], volte: "turno", nota: "l'attacco in più del tuo primo turno" }],
}) };

const orizzonte = { fonte: XANATHAR, ...compatta({
  nome: "Viandante dell'Orizzonte", testo: "Sorvegli le porte tra i mondi, e impari a passare dove non c'è una porta. In inglese: Horizon Walker.",
  ...conosciuti("Magia del viandante dell'orizzonte", { 3: ["Protezione dal bene e dal male"], 5: ["Passo velato"], 9: ["Velocità"], 13: ["Esilio"], 17: ["Cerchio di teletrasporto"] }, {
    3: [["Individuazione dei portali", "Azione: sai quanto è lontano e in che direzione il portale planare più vicino, entro 1,5 km. Una volta per riposo breve."],
      ["Combattente planare", "Azione bonus: il tuo prossimo colpo contro una creatura fa solo danni da forza, e 1d8 in più; 2d8 dall'11° livello.",
        L => `Azione bonus: scegli una creatura che vedi entro 9 m. Il tuo prossimo colpo a segno con un'arma contro di lei, in questo turno, fa tutti danni da forza, e +${L >= 11 ? 2 : 1}d8.`]],
    7: [["Passo etereo", "Azione bonus: lanci Forma eterea su di te senza slot, ma finisce alla fine del turno. Una volta per riposo breve."]],
    11: [["Colpo distante", "Quando attacchi con l'azione, prima di ogni attacco puoi teletrasportarti fino a 3 m, in un posto libero che vedi. Se attacchi almeno due creature diverse, fai un terzo attacco contro una terza."]],
    15: [["Difesa spettrale", "Reazione, quando un attacco ti ferisce: resisti a tutti i danni di quell'attacco."]],
  }),
  extraDanni: l => [{ id: "guerriero-planare", nome: "Combattente planare", parti: [{ n: l >= 11 ? 2 : 1, f: 8, t: "forza" }], volte: "turno", nota: "dopo l'azione bonus; anche gli altri danni diventano da forza" }],
  risorse: L => [contata("individuarePortali", "Individuazione dei portali", "Azione: il portale più vicino", 1, "breve"), ...(L >= 7 ? [contata("passoEtereo", "Passo etereo", "Azione bonus: nel Piano Etereo per un turno", 1, "breve")] : [])],
}) };

const uccisore = { fonte: XANATHAR, ...compatta({
  nome: "Uccisore di Mostri", testo: "Vampiri, draghi, streghe: li studi, li bracchi, e quando provano a colpirti sai già che cosa fare. In inglese: Monster Slayer.",
  ...conosciuti("Magia dell'uccisore di mostri", { 3: ["Protezione dal bene e dal male"], 5: ["Zona di verità"], 9: ["Cerchio magico"], 13: ["Esilio"], 17: ["Blocca mostri"] }, {
    3: [["Percezione del cacciatore", "Azione: scopri a che cosa una creatura è immune, resistente o vulnerabile.",
        (L, X) => `Azione: di una creatura che vedi entro 18 m sai subito se ha immunità, resistenze o vulnerabilità, e quali. Se è protetta dalla divinazione, sembra non averne. ${perRiposo(almeno1(X.M.sag))}`],
      ["Preda dell'uccisore", "Azione bonus: scegli come preda una creatura che vedi entro 18 m. Ogni primo colpo del turno contro di lei fa 1d6 danni in più. Dura fino a un riposo, o finché non ne scegli un'altra."]],
    7: [["Difesa soprannaturale", "Quando la tua preda ti costringe a un tiro salvezza, o provi a liberarti dalla sua presa, aggiungi 1d6 al tiro."]],
    11: [["Nemesi degli incantatori", "Reazione: fai fallire un incantesimo o un teletrasporto. Una volta per riposo breve.",
      (L, X) => `Reazione, quando una creatura che vedi entro 18 m lancia un incantesimo o si teletrasporta: tiro salvezza su Saggezza CD ${cd(X)}, o non le riesce, e lo ha sprecato. Una volta per riposo breve.`]],
    15: [["Contrattacco dell'uccisore", "Reazione, quando la tua preda ti costringe a un tiro salvezza: prima di tirarlo, un attacco con un'arma contro di lei. Se la colpisci, il tiro salvezza ti riesce da solo."]],
  }),
  extraDanni: () => [{ id: "preda-uccisore", nome: "Preda dell'uccisore", parti: [{ n: 1, f: 6, t: "arma" }], volte: "turno", nota: "il primo colpo del turno contro la tua preda" }],
  risorse: (L, X) => [contata("sensiCacciatore", "Percezione del cacciatore", "Azione: i punti forti e deboli di una creatura", almeno1(X.M.sag)), ...(L >= 11 ? [contata("nemesiIncantatore", "Nemesi degli incantatori", "Reazione: un incantesimo non riesce", 1, "breve")] : [])],
}) };

export const RANGER = { "signore-bestie": bestie, "viandante-fatato": conFolletto(viandante), "custode-sciami": sciami, "cacciatore-tenebre": tenebre, "viandante-orizzonte": orizzonte, "uccisore-mostri": uccisore };
