/* Toccando una cosa della scheda si apre la sua pagina. Ogni pulsante dice quale con data-apri="tipo:nome":
     num:ca · num:ab:Furtività · num:cd|druido   un numero (di una classe, dopo la |)
     ris:re · slot                 una risorsa con gli usi, gli slot degli incantesimi
     atk:w1 · mun:m1               un attacco, una scorta di munizioni
     priv:2.0                      un privilegio (gruppo e posto)
     inc:paladino:Benedizione      un incantesimo e la sua classe (vuota se non viene da una classe)
     ogg:4 · oin:4.0               un oggetto, dal suo posto nello zaino; un incantesimo che fa lanciare lui
     kv:3 · res                    una riga di «Competenze», le resistenze
     eff:e1 · mano                 un effetto in corso, i numeri corretti a mano
     gru:guerriero.campione        una classe, un archetipo, la razza: il titolo di un gruppo di privilegi
     scelte                        le scelte fatte salendo di livello
     chi                           «Modifica scheda»: nome, classi, numeri di base
     agg · agg:ris                 il menu «Aggiungi», o direttamente una cosa nuova
     pf · pf:cura · temp           i punti ferita (js/cose/pf.js): dal cuore, o da un comando preciso
     io · cond · conc · indeb · sint · stemma · sezioni · riposo:lungo    chi è e come sta (js/cose/stato.js)
     via:ris                       ciò che si è tolto da un elenco, da rimettere */
import { apriAggiungi, apriTolti } from "./aggiungi.js";
import { apriArma, apriScorta } from "./attacco.js";
import { apriChi } from "./chi.js";
import { apriCompetenza, apriResistenze } from "./competenza.js";
import { apriCorrezioni, apriEffetto } from "./effetto.js";
import { apriIncantesimo } from "./incantesimo.js";
import { apriNumero } from "./numero.js";
import { apriIncantesimoOggetto, apriOggetto } from "./oggetto.js";
import { apriOrigine, apriScelte } from "./origine.js";
import { apriPf } from "./pf.js";
import { apriPrivilegio } from "./privilegio.js";
import { apriRisorsa, apriSlot } from "./risorsa.js";
import { apriStato, eStato } from "./stato.js";

export function apriCosa(ctx, che) {
  const p = che.indexOf(":"), tipo = p < 0 ? che : che.slice(0, p), id = p < 0 ? "" : che.slice(p + 1);
  if (tipo === "num") { const [cosa, classe] = id.split("|"); return apriNumero(ctx, cosa, { classe }); }
  if (tipo === "ris") return apriRisorsa(ctx, id);
  if (tipo === "slot") return apriSlot(ctx);
  if (tipo === "atk") return apriArma(ctx, id);
  if (tipo === "mun") return apriScorta(ctx, id);
  if (tipo === "priv") return apriPrivilegio(ctx, id);
  if (tipo === "inc") { const q = id.indexOf(":"); return apriIncantesimo(ctx, id.slice(q + 1), { classe: id.slice(0, q) }); }
  if (tipo === "ogg") return apriOggetto(ctx, +id);
  if (tipo === "oin") { const [posto, quale] = id.split("."); return apriIncantesimoOggetto(ctx, +posto, +quale); }
  if (tipo === "kv") return apriCompetenza(ctx, +id);
  if (tipo === "res") return apriResistenze(ctx);
  if (tipo === "eff") return apriEffetto(ctx, id);
  if (tipo === "mano") return apriCorrezioni(ctx, apriNumero);
  if (tipo === "gru") return apriOrigine(ctx, id);
  if (tipo === "scelte") return apriScelte(ctx, { aggiungi: indietro => apriAggiungi(ctx, { quale: "scelte", indietro }) });
  if (tipo === "pf") return apriPf(ctx, id);
  if (tipo === "temp") return apriPf(ctx, "temp");
  if (tipo === "chi") return apriChi(ctx);
  if (tipo === "agg") return apriAggiungi(ctx, { quale: id });
  if (tipo === "via") return apriTolti(ctx, id);
  if (eStato(tipo)) return apriStato(ctx, tipo, id);
  return null;
}
