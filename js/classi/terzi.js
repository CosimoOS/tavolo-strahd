/* I guerrieri e i ladri che imparano la magia dei maghi (Cavaliere Mistico, Mistificatore Arcano): un terzo degli slot di un
   mago, pochi incantesimi conosciuti, quasi tutti di due scuole. Provato da test/sottoclassi.test.js.

   unTerzo(…) dà alla sottoclasse le stesse voci che ha una classe che lancia incantesimi (js/classi/mago.js): componi.js le
   legge da `lancia` quando la classe, da sola, non ne lancia. */
import { sg } from "../regole/base.js";
import { slotTerzo } from "./comune.js";
import { incantesimiDi, trucchettiDi } from "./incantesimi.js";

/** Gli incantesimi da mago fino al 4° livello (di più non arrivano), per le quattro scuole che servono qui. */
export const SCUOLE = {
  abiurazione: ["Allarme", "Armatura magica", "Protezione dal bene e dal male", "Scudo", "Serratura arcana", "Anti-individuazione", "Cerchio magico",
    "Controincantesimo", "Dissolvi magie", "Fortezza della mente", "Glifo di interdizione", "Protezione dall'energia", "Rimuovi maledizione", "Esilio", "Pelle di pietra", "Santuario privato"],
  ammaliamento: ["Charme su persone", "Risata incontenibile", "Sonno", "Blocca persone", "Corona di follia", "Scudiscio mentale", "Suggestione", "Confusione"],
  illusione: ["Camuffare se stesso", "Immagine silenziosa", "Scritto illusorio", "Spruzzo colorato", "Aura magica dell'arcanista", "Bocca magica", "Forza fantasmagorica",
    "Immagine speculare", "Invisibilità", "Sfocatura", "Destriero fantomatico", "Immagine maggiore", "Paura", "Trama ipnotica", "Allucinazione mortale", "Invisibilità superiore", "Terreno illusorio"],
  invocazione: ["Dardo incantato", "Dardo stregato", "Globo cromatico", "Mani brucianti", "Miscela caustica", "Onda tonante", "Fiamma perenne", "Folata di vento", "Frantumare",
    "Freccia acida", "Oscurità", "Raggio rovente", "Capanna", "Fulmine", "Inviare", "Palla di fuoco", "Muro di fuoco", "Scudo di fuoco", "Sfera elastica", "Tempesta di ghiaccio"],
};

const CONOSCIUTI = [0, 0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
/** Quanti incantesimi possono venire da qualunque scuola: uno dei primi tre, poi quelli dell'8°, 14° e 20° livello. */
const liberi = l => 1 + (l >= 8) + (l >= 14) + (l >= 20), LIBERI = l => ["", "uno", "due", "tre", "quattro"][liberi(l)];
const FUORI = "altra scuola";

/** Le novità che porta la magia, livello per livello, messe davanti a quelle della sottoclasse (per: come in compatta). suo: il
    trucchetto che conosce già di suo. */
export function conMagia(per, suo = "") {
  const tutte = { ...per };
  for (let l = 3; l <= 20; l++) {
    const f = [], slot = slotTerzo(l).length;
    if (l === 3) f.push(["Incantesimi", `Lanci incantesimi da mago con l'Intelligenza: ${suo ? `${suo} e altri due trucchetti` : "due trucchetti"}, e tre incantesimi quasi tutti di due sole scuole. Non si preparano: li conosci e basta.`, null]);
    else {
      if (slot > slotTerzo(l - 1).length) f.push([`Slot di ${slot}° livello`, "Puoi imparare incantesimi fino a questo livello.", null]);
      if (CONOSCIUTI[l] > CONOSCIUTI[l - 1]) f.push(["Un incantesimo conosciuto in più", `${[8, 14, 20].includes(l) ? "Questo può essere di qualunque scuola" : "Di una delle tue due scuole"}; puoi anche cambiarne uno che conosci già.`, null]);
      if (l === 10) f.push(["Un trucchetto in più", "Un altro trucchetto da mago.", null]);
    }
    if (f.length) tutte[l] = [...f, ...(per[l] || [])];
  }
  return tutte;
}

/** Cosa sa lanciare: le sue due scuole ({ abiurazione: "Abiurazione", … }) e quanti trucchetti da scegliere. */
export const unTerzo = scuole => {
  const suoi = new Set(Object.keys(scuole).flatMap(s => SCUOLE[s]));
  return {
    incantatore: "terzo", carMagia: "int", magia: l => l >= 3,
    magiaTesto: (L, X) => `CD ${8 + X.P + X.M.int} · ${sg(X.P + X.M.int)} per colpire · incantesimi da mago di ${Object.values(scuole).join(" e ")}, più ${LIBERI(L)} di un'altra scuola`,
    quantiConosciuti: l => CONOSCIUTI[Math.max(0, Math.min(20, l))],
    quantiTrucchetti: l => l >= 10 ? 3 : 2,
    maxLivelloIncantesimi: l => slotTerzo(l).length,
    incantesimiClasse: opz => incantesimiDi("mago", opz).filter(i => i.liv <= 4).map(i => suoi.has(i.n) ? i : { ...i, nota: FUORI }),
    trucchettiClasse: opz => trucchettiDi("mago", opz),
    /* la regola delle due scuole, nella finestra in cui si sceglie: avvisa, non vieta */
    regola: (L, scelti) => { const n = scelti.filter(i => i.nota === FUORI).length;
      return n > liberi(L) ? `Di «${FUORI}» ne hai presi ${n}: il massimo è ${LIBERI(L)}.` : `Vanno presi da ${Object.values(scuole).join(" e ").toLowerCase()}; di «${FUORI}» al massimo ${LIBERI(L)}.`; },
  };
};
