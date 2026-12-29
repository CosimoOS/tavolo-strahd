/* Warlock (regole libere: SRD 5.1). Sottoclasse: L'Immondo.
   Magia del patto: pochi slot, tutti dello stesso livello, che tornano con un riposo breve. Li scrive la classe
   tra le sue risorse (incantatore: "patto"), non la tabella degli incantatori. Gli incantesimi vengono dall'elenco
   comune (incantesimi.js), più quelli che aggiunge il patrono. */
import { sg } from "../regole/base.js";
import { scelta, scelteElenco } from "./comune.js";
import { incantesimiDi, trucchettiDi, perNome } from "./incantesimi.js";

const CONOSCIUTI = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];
const conosciuti = l => CONOSCIUTI[Math.max(1, Math.min(20, l)) - 1];
const trucchetti = l => l >= 10 ? 4 : l >= 4 ? 3 : 2;
const nSlot = l => l >= 17 ? 4 : l >= 11 ? 3 : l >= 2 ? 2 : 1;
const livSlot = l => Math.min(5, Math.ceil(l / 2));
const nSuppliche = l => l === 2 ? 2 : [5, 7, 9, 12, 15, 18].includes(l) ? 1 : 0;   // quante se ne scelgono arrivando a quel livello
const ARCANUM = [[11, 6], [13, 7], [15, 8], [17, 9]];   // [livello da warlock, livello dell'incantesimo]
/* gli incantesimi che il patrono aggiunge a quelli tra cui scegliere: due per livello di slot, dal 1° al 5° */
const DEL_PATRONO = { immondo: ["Mani brucianti", "Comando", "Cecità/Sordità", "Raggio rovente", "Palla di fuoco", "Nube maleodorante", "Scudo di fuoco", "Muro di fuoco", "Colpo infuocato", "Santificare"] };

/* Dono del patto: [nome-chiave, nome, cosa dà] */
const DONI = [
  ["catena", "Patto della Catena", "Conosci Trova famiglio e lo lanci come rituale, senza che conti tra gli incantesimi conosciuti. Il famiglio può essere anche un imp, uno pseudodrago, un quasit o uno spiritello; con l'azione di attacco puoi rinunciare a un tuo attacco perché attacchi lui, con la sua reazione."],
  ["lama", "Patto della Lama", "Azione: fai comparire in mano un'arma da mischia della forma che vuoi; è magica e sei competente nell'usarla. Svanisce se resta a più di 1,5 m da te per 1 minuto o se la congedi. Con un rituale di 1 ora puoi legare al patto un'arma magica, che comparirà al suo posto."],
  ["tomo", "Patto del Tomo", "Il Libro delle ombre: tre trucchetti di qualsiasi classe, che lanci a volontà finché hai il libro con te e che non contano tra i trucchetti conosciuti (scrivili tu tra i privilegi). Se lo perdi, con una cerimonia di 1 ora ne ricevi un altro."],
];
/* Suppliche occulte: [nome-chiave, nome, livello da warlock richiesto (0: nessuno), altro requisito, cosa fa].
   L'altro requisito è un dono del patto oppure "deflagrazione" (conoscere il trucchetto Deflagrazione occulta).
   X sono i numeri della scheda: mentre si sceglie non ci sono, e restano le parole. */
const unaVolta = nome => `Lanci ${nome} una volta usando uno slot del patto; poi serve un riposo lungo.`;
const SUPPLICHE = [
  ["agonizzante", "Deflagrazione agonizzante", 0, "deflagrazione", X => `Ogni raggio di Deflagrazione occulta che colpisce aggiunge ${X ? sg(X.M.car) : "il modificatore di Carisma"} ai danni.`],
  ["armatura-ombre", "Armatura di ombre", 0, "", "Lanci Armatura magica su di te a volontà, senza slot né componenti materiali."],
  ["passo-ascendente", "Passo ascendente", 9, "", "Lanci Levitazione su di te a volontà, senza slot né componenti materiali."],
  ["linguaggio-bestie", "Linguaggio delle bestie", 0, "", "Lanci Parlare con gli animali a volontà, senza slot."],
  ["influenza", "Influenza seducente", 0, "", "Competenza in Inganno e Persuasione: aggiungile tu alle abilità, da Modifica scheda."],
  ["sussurri-ammalianti", "Sussurri ammalianti", 7, "", unaVolta("Compulsione")],
  ["antichi-segreti", "Libro degli antichi segreti", 0, "tomo", "Scrivi nel Libro delle ombre due incantesimi di 1° livello con «rituale», di qualsiasi classe: li lanci solo come rituali, e come rituali lanci anche i tuoi incantesimi da warlock che lo permettono. Puoi copiarne altri che trovi, fino a metà del tuo livello da warlock (per eccesso): 2 ore e 50 mo per livello dell'incantesimo."],
  ["catene-carceri", "Catene di Carceri", 15, "catena", "Lanci Blocca mostri a volontà su un celestiale, un immondo o un elementale, senza slot né componenti materiali; sulla stessa creatura di nuovo solo dopo un riposo lungo."],
  ["vista-diavolo", "Vista del diavolo", 0, "", "Vedi normalmente nell'oscurità, anche magica, fino a 36 m."],
  ["parola-terrificante", "Parola terrificante", 7, "", unaVolta("Confusione")],
  ["vista-occulta", "Vista occulta", 0, "", "Lanci Individuazione del magico a volontà, senza slot."],
  ["lancia-occulta", "Lancia occulta", 0, "deflagrazione", "Deflagrazione occulta arriva a 90 m."],
  ["occhi-rune", "Occhi del custode delle rune", 0, "", "Leggi qualsiasi scrittura."],
  ["vigore-immondo", "Vigore immondo", 0, "", "Lanci Vita falsata su di te a volontà, come incantesimo di 1° livello, senza slot né componenti materiali."],
  ["sguardo-due-menti", "Sguardo delle due menti", 0, "", "Azione: tocchi un umanoide consenziente e percepisci con i suoi sensi fino alla fine del tuo prossimo turno; con un'azione a turno continui, finché siete sullo stesso piano. Intanto sei cieco e sordo a ciò che hai intorno."],
  ["bevitore-vita", "Bevitore di vita", 12, "lama", X => `Ogni colpo con l'arma del patto fa anche danni necrotici: ${X ? Math.max(1, X.M.car) : "il modificatore di Carisma (minimo 1)"}.`],
  ["maschera-volti", "Maschera dei molti volti", 0, "", "Lanci Camuffare se stesso a volontà, senza slot."],
  ["mille-forme", "Maestro delle mille forme", 15, "", "Lanci Alterare se stesso a volontà, senza slot."],
  ["servitori-caos", "Servitori del caos", 9, "", unaVolta("Evoca elementale")],
  ["impantanare-mente", "Impantanare la mente", 5, "", unaVolta("Lentezza")],
  ["visioni-velate", "Visioni velate", 0, "", "Lanci Immagine silenziosa a volontà, senza slot né componenti materiali."],
  ["tuttuno-ombre", "Tutt'uno con le ombre", 5, "", "Azione, in penombra o al buio: diventi invisibile finché non ti muovi o non fai un'azione o una reazione."],
  ["balzo-ultraterreno", "Balzo ultraterreno", 9, "", "Lanci Saltare su di te a volontà, senza slot né componenti materiali."],
  ["respingente", "Deflagrazione respingente", 0, "deflagrazione", "Quando colpisci una creatura con Deflagrazione occulta puoi spingerla fino a 3 m lontano da te, in linea retta."],
  ["scultore-carne", "Scultore di carne", 7, "", unaVolta("Metamorfosi")],
  ["segno-malaugurio", "Segno di malaugurio", 5, "", unaVolta("Scagliare maledizione")],
  ["ladro-fati", "Ladro dei cinque fati", 0, "", unaVolta("Anatema")],
  ["lama-assetata", "Lama assetata", 5, "lama", "Con l'azione di attacco attacchi due volte con l'arma del patto."],
  ["reami-lontani", "Visioni di reami lontani", 15, "", "Lanci Occhio arcano a volontà, senza slot."],
  ["voce-catene", "Voce del signore delle catene", 0, "catena", "Finché siete sullo stesso piano comunichi telepaticamente con il famiglio e percepisci con i suoi sensi; intanto puoi parlare attraverso di lui con la tua voce."],
  ["sussurri-tomba", "Sussurri della tomba", 9, "", "Lanci Parlare con i morti a volontà, senza slot."],
  ["vista-stregata", "Vista stregata", 15, "", "Vedi la vera forma dei mutaforma e delle creature nascoste da illusioni o trasmutazioni, entro 9 m e in linea di vista."],
];
const requisito = ([, , liv, r]) => [liv ? `${liv}° livello` : "", r === "deflagrazione" ? "trucchetto Deflagrazione occulta" : r ? DONI.find(d => d[0] === r)[1] : ""].filter(Boolean).join(", ");
const testoDi = (s, X) => typeof s[4] === "function" ? s[4](X) : s[4];

export default {
  id: "warlock", nome: "Warlock", dadoVita: 8, pfMedia: 5, ts: ["sag", "car"],
  armature: ["leggera"], magia: () => true, incantatore: "patto",
  asi: [4, 8, 12, 16, 19], stileAl: 0,
  attacchi: () => 1,
  sottoclasseAl: 1, nomeSottoclasse: "Patrono ultraterreno",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza.
     I pugnali sono due: uno entra nello zaino insieme all'arma, l'altro da qui. */
  creazione: {
    abilita: { quante: 2, tra: ["Arcano", "Indagare", "Inganno", "Intimidire", "Natura", "Religione", "Storia"] },
    competenze: [["Armature", "Leggere"], ["Armi", "Semplici"]],
    equip: { armi: ["Balestra leggera", "Bastone ferrato", "Pugnale"], oggetti: ["Armatura di cuoio", "Quadrelli ×20", "Pugnale", "Borsa per componenti", "Dotazione da studioso"], indossa: ["Armatura di cuoio"] },
  },

  /* gli slot del patto (una riga sola: sono tutti dello stesso livello), l'Arcanum mistico e, al 20°, Maestro dell'occulto */
  risorse(L, X, S) {
    const r = [{ k: "slot" + livSlot(L), nome: `Slot del patto (${livSlot(L)}° livello)`, testo: "Ogni incantesimo si lancia a questo livello · riposo breve", max: nSlot(L), riposo: "breve" }];
    ARCANUM.filter(([l]) => L >= l).forEach(([, n]) => r.push({ k: "arcanum" + n, nome: `Arcanum mistico (${n}° livello)`, testo: `${scelta(S, "arcanum-" + n) || `Un incantesimo di ${n}° livello`}, senza slot · riposo lungo`, max: 1, riposo: "lungo" }));
    if (L >= 20) r.push({ k: "maestro", nome: "Maestro dell'occulto", testo: "1 minuto di supplica al patrono: tornano tutti gli slot del patto · riposo lungo", max: 1, riposo: "lungo" });
    return r;
  },
  /* Deflagrazione agonizzante: il Carisma ai danni di ogni raggio di Deflagrazione occulta */
  bonusIncantesimo: (nome, X, S) => nome === "Deflagrazione occulta" && scelteElenco(S, "suppliche").includes("agonizzante") ? X.M.car : 0,
  /* incantesimi: CD, quanti se ne conoscono (mai oltre il 5° livello: i più alti arrivano con l'Arcanum mistico) */
  carMagia: "car",
  magiaTesto: (L, X) => `CD ${8 + X.P + X.M.car} · ${sg(X.P + X.M.car)} per colpire · ${nSlot(L)} slot di ${livSlot(L)}° livello, che ${nSlot(L) > 1 ? "tornano" : "torna"} con un riposo breve`,
  quantiConosciuti: conosciuti,
  quantiTrucchetti: trucchetti,
  maxLivelloIncantesimi: livSlot,
  incantesimiClasse: (opz, sotto) => {
    const suoi = incantesimiDi("warlock", opz);
    return [...suoi, ...perNome(DEL_PATRONO[sotto] || []).filter(i => !suoi.some(x => x.n === i.n))];
  },
  trucchettiClasse: opz => trucchettiDi("warlock", opz),

  novita(l) {
    const f = [], arc = ARCANUM.find(a => a[0] === l);
    if (l === 1) f.push(["Patrono ultraterreno", "Scegli l'entità con cui hai stretto il patto, qui sotto."],
      ["Magia del patto", "Due trucchetti e due incantesimi conosciuti, lanciati con il Carisma. Uno slot solo, che però torna con un riposo breve."]);
    if (l === 2) f.push(["Suppliche occulte", "Due frammenti di sapere proibito che ti danno capacità permanenti: sceglili qui sotto."]);
    if (l === 3) f.push(["Dono del patto", "Il patrono ti premia con un famiglio, un'arma o un tomo: scegli qui sotto."]);
    if (l > 2 && nSuppliche(l)) f.push(["Una supplica occulta in più", "La scegli qui sotto."]);
    if (l > 1 && nSlot(l) > nSlot(l - 1)) f.push(["Uno slot del patto in più", `Ora sono ${nSlot(l)}, e tornano sempre con un riposo breve.`]);
    if (l > 1 && livSlot(l) > livSlot(l - 1)) f.push([`Slot del patto di ${livSlot(l)}° livello`, "Ogni incantesimo si lancia a questo livello, e fino a questo livello puoi impararne di nuovi."]);
    if (l > 1 && conosciuti(l) > conosciuti(l - 1)) f.push(["Un incantesimo conosciuto in più", "Lo scegli tra quelli da warlock fino al livello dei tuoi slot; puoi anche cambiarne uno che conosci già."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 4 || l === 10) f.push(["Un trucchetto in più", `Il ${l === 4 ? "terzo" : "quarto"} trucchetto da warlock.`]);
    if (arc) {
      const nomi = incantesimiDi("warlock").filter(i => i.liv === arc[1]).map(i => i.n).join(", ");
      f.push([`Arcanum mistico (${arc[1]}° livello)`, `Scegli un incantesimo da warlock di ${arc[1]}° livello${nomi ? ` (${nomi})` : ""}: lo lanci una volta per riposo lungo, senza spendere slot.`]);
    }
    if (l === 20) f.push(["Maestro dell'occulto", "Una volta per riposo lungo, con 1 minuto di supplica al patrono recuperi tutti gli slot del patto."]);
    return f;
  },
  privilegi(L, X, S) {
    const f = [["Magia del patto", `${nSlot(L)} slot di ${livSlot(L)}° livello: ogni incantesimo si lancia a quel livello, e ${nSlot(L) > 1 ? "gli slot tornano tutti" : "lo slot torna"} con un riposo breve o lungo.`]];
    const prese = scelteElenco(S, "suppliche"), dono = DONI.find(d => d[0] === scelta(S, "dono-patto"));
    if (L >= 2 && !prese.length) f.push(["Suppliche occulte", "Ancora da scegliere."]);
    if (L >= 2) SUPPLICHE.filter(s => prese.includes(s[0])).forEach(s => f.push([`Supplica: ${s[1]}`, testoDi(s, X)]));
    if (L >= 3) f.push(dono ? [`Dono del patto: ${dono[1]}`, dono[2]] : ["Dono del patto", "Ancora da scegliere: Patto della Catena, della Lama o del Tomo."]);
    const arcani = ARCANUM.filter(([l]) => L >= l).map(([, n]) => `${scelta(S, "arcanum-" + n) || "da scegliere"} (${n}°)`);
    if (arcani.length) f.push(["Arcanum mistico", `${arcani.join(", ")}: una volta ${arcani.length > 1 ? "ciascuno " : ""}per riposo lungo, senza spendere slot.`]);
    if (L >= 20) f.push(["Maestro dell'occulto", "Una volta per riposo lungo: con 1 minuto di supplica al patrono recuperi tutti gli slot del patto."]);
    return f;
  },
  /* suppliche (due al 2° livello, poi una alla volta), dono del patto al 3°, l'incantesimo di ogni Arcanum mistico.
     Si propongono le suppliche non ancora prese e per cui si ha il livello; quelle legate a un dono solo a chi ha quel dono
     (o a chi il dono non l'ha segnato: il requisito è comunque scritto all'inizio del testo). */
  scelte(l, S) {
    const c = [], n = nSuppliche(l), arc = ARCANUM.find(a => a[0] === l);
    if (n) {
      const prese = scelteElenco(S, "suppliche"), dono = scelta(S, "dono-patto"), eDono = r => DONI.some(d => d[0] === r);
      c.push({ id: "suppliche", titolo: n > 1 ? "Suppliche occulte: scegline due" : "Suppliche occulte: scegline un'altra", quante: n,
        opzioni: SUPPLICHE.filter(s => !prese.includes(s[0]) && s[2] <= l && (!eDono(s[3]) || (l > 3 && (!dono || dono === s[3]))))
          .map(s => ({ id: s[0], nome: s[1], testo: `${requisito(s) ? `Requisito: ${requisito(s)}. ` : ""}${testoDi(s)}` })) });
    }
    if (l === 3) c.push({ id: "dono-patto", titolo: "Dono del patto", opzioni: DONI.map(([id, nome, testo]) => ({ id, nome, testo })) });
    if (arc) c.push({ id: "arcanum-" + arc[1], tipo: "testo", titolo: `Arcanum mistico: quale incantesimo di ${arc[1]}° livello?`, segnaposto: "Il nome dell'incantesimo" });
    return c;
  },

  sottoclassi: {
    immondo: {
      nome: "L'Immondo", testo: "Un patto con un signore dei piani inferiori: fuoco, fortuna e nuove forze a ogni nemico abbattuto.",
      novita(l) {
        return { 1: [["Benedizione dell'Oscuro", "Quando porti a 0 PF una creatura ostile ottieni PF temporanei: Carisma + livello da warlock."],
            ["Incantesimi dell'Immondo", "Tra quelli che puoi imparare entrano Mani brucianti, Comando e, salendo, gli altri incantesimi del patrono."]],
          6: [["Fortuna dell'Oscuro", "Aggiungi 1d10 a una prova di caratteristica o a un tiro salvezza, dopo aver visto il dado; una volta per riposo breve."]],
          10: [["Resistenza immonda", "Dopo ogni riposo scegli un tipo di danno a cui resistere."]],
          14: [["Scagliare all'inferno", "Quando colpisci con un attacco, il bersaglio sparisce nei piani inferiori per un turno e subisce 10d10 danni psichici; una volta per riposo lungo."]] }[l] || [];
      },
      /* i privilegi del patrono con usi contati, da segnare come le altre risorse */
      risorse(L) {
        const r = [];
        if (L >= 6) r.push({ k: "fortunaOscuro", nome: "Fortuna dell'Oscuro", testo: "+1d10 a una prova di caratteristica o a un tiro salvezza · riposo breve", max: 1, riposo: "breve" });
        if (L >= 14) r.push({ k: "inferno", nome: "Scagliare all'inferno", testo: "Quando colpisci: 10d10 danni psichici · riposo lungo", max: 1, riposo: "lungo" });
        return r;
      },
      privilegi(L, X) {
        const f = [["Benedizione dell'Oscuro", `Quando porti a 0 PF una creatura ostile ottieni ${Math.max(1, X.M.car + L)} PF temporanei.`],
          ["Incantesimi dell'Immondo", `Puoi imparare anche: ${DEL_PATRONO.immondo.slice(0, 2 * livSlot(L)).join(", ")}.`]];
        if (L >= 6) f.push(["Fortuna dell'Oscuro", "Aggiungi 1d10 a una prova di caratteristica o a un tiro salvezza: lo decidi dopo aver visto il dado, prima degli effetti. Una volta per riposo breve o lungo."]);
        if (L >= 10) f.push(["Resistenza immonda", "Alla fine di un riposo breve o lungo scegli un tipo di danno: gli resisti finché non ne scegli un altro. Le armi magiche e quelle d'argento ignorano questa resistenza."]);
        if (L >= 14) f.push(["Scagliare all'inferno", "Quando colpisci una creatura con un attacco puoi farla sparire nei piani inferiori: torna alla fine del tuo prossimo turno dov'era, o nello spazio libero più vicino, e se non è un immondo subisce 10d10 danni psichici. Una volta per riposo lungo."]);
        return f;
      },
    },
  },
};
