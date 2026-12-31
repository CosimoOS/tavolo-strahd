/* È arrivata una versione nuova dell'app: si ricarica adesso, o si aspetta? Mai sotto le mani di chi sta giocando. */
const APPENA_APERTA = 8000;

/** aperta: da quanti millesimi l'app è aperta; tornata: l'app è appena tornata in primo piano; toccata: qualcuno ha già toccato lo schermo;
    occupata: c'è una finestra aperta o un campo in cui si scrive. */
export const ricaricaOra = ({ aperta, tornata = false, toccata, occupata }) => !occupata && (tornata || (!toccata && aperta < APPENA_APERTA));
