// Divise IFB (divise.html): articoli, prezzi e sconti.
// File modificabile a mano: la pagina si aggiorna da sola, non serve toccare l'HTML.
// Dopo una modifica cambia il "?v=..." con cui divise.html carica questo file.
//
// Fonte: catalogo WhatsApp di IFB (https://wa.me/c/393494633610), dicembre 2026.
//
//  whatsapp   → numero di Mulan, a cui arrivano le richieste (solo cifre, con prefisso 39).
//  categorie  → sezioni della pagina, nell'ordine in cui compaiono.
//  sconti     → frasi mostrate nella fascia gialla sopra il catalogo (vuoto = fascia nascosta).
//  articoli   → un oggetto per capo:
//      id           identificativo breve, senza spazi (resta nella richiesta salvata su Supabase)
//      nome         come compare nella pagina e nel messaggio a Mulan
//      categoria    una delle chiavi di "categorie"
//      descrizione  una o due frasi
//      prezzo       euro, numero intero o con decimali (null = "Prezzo su richiesta")
//      prezzoPieno  facoltativo: prezzo prima dello sconto, mostrato barrato
//      foto         numeri delle foto DIV_xx: la prima è la copertina
//                   (le versioni leggere sono in divise/div-xx-640.webp e div-xx-1100.webp).
//                   Si può mettere anche il nome di un file nella cartella divise/, es. 'personalizzazione.webp'.
//                   Lista vuota = scheda senza foto, solo testo (es. la personalizzazione).
//      unita        facoltativo: come si chiama una unità nel riepilogo (es. "scritta")
//      dettagli     facoltativo: cosa dire a Mulan in chat oltre alla taglia (es. "il nome da stampare")
//
// Le taglie non si scelgono sul sito: si concordano con Mulan su WhatsApp.

window.DIVISE = {
    whatsapp: '393494633610',

    categorie: {
        stripes: { nome: 'Stripes', testo: 'Nera con fasce viola e lilla, come una scia di luce.' },
        magma: { nome: 'Magma', testo: 'Nera con colate rosse e viola, dai riflessi di lava.' },
        leggings: { nome: 'Leggings', testo: 'Per allenarti sulla sabbia anche d\'inverno.' },
        personalizzazione: { nome: 'Personalizzazione', testo: 'Il tuo nome sul capo, o quello di chi lo riceverà in regalo.' },
    },

    sconti: [
        'Divisa completa Stripes o Magma: canotta e pantaloncini a 40 € invece di 45 €.',
        'Leggings Sculpt Scrunch a 30 € invece di 40 €.',
    ],

    articoli: [
        {
            id: 'completo-stripes',
            nome: 'Divisa completa Stripes',
            categoria: 'stripes',
            descrizione: 'Canotta e pantaloncini della stessa taglia, vestibilità unisex. Canotta con bordino nero per far risaltare i colori, pantaloncini con spacchetto laterale arrotondato che slancia la figura.',
            prezzo: 40,
            foto: [15, 1, 12],
        },
        {
            id: 'canotta-stripes',
            nome: 'Canotta Stripes',
            categoria: 'stripes',
            descrizione: 'Canotta con bordino nero per far risaltare i colori, vestibilità unisex.',
            prezzo: 20,
            foto: [1, 12],
        },
        {
            id: 'pantaloncini-stripes',
            nome: 'Pantaloncini Stripes',
            categoria: 'stripes',
            descrizione: 'Con spacchetto laterale arrotondato che slancia la figura, vestibilità unisex.',
            prezzo: 25,
            foto: [7, 9],
        },
        {
            id: 'completo-magma',
            nome: 'Divisa completa Magma',
            categoria: 'magma',
            descrizione: 'Canotta e pantaloncini della stessa taglia, vestibilità unisex. Canotta con bordino nero per far risaltare i colori, pantaloncini con spacchetto laterale arrotondato che slancia la figura.',
            prezzo: 40,
            foto: [13, 16, 2],
        },
        {
            id: 'canotta-magma',
            nome: 'Canotta Magma',
            categoria: 'magma',
            descrizione: 'Canotta con bordino nero per far risaltare i colori, vestibilità unisex.',
            prezzo: 20,
            foto: [16, 5],
        },
        {
            id: 'pantaloncini-magma',
            nome: 'Pantaloncini Magma',
            categoria: 'magma',
            descrizione: 'Con spacchetto laterale arrotondato che slancia la figura, taglia unisex.',
            prezzo: 25,
            foto: [14],
        },
        {
            id: 'leggings-sculpt',
            nome: 'Leggings Sculpt Scrunch',
            categoria: 'leggings',
            descrizione: 'Modello Calzedonia Sculpt Scrunch nero, personalizzato in viola e bianco con "Don\'t touch, just follow". Vestibilità molto piccola.',
            prezzo: 30,
            prezzoPieno: 40,
            foto: [6, 8, 11],
        },
        {
            id: 'personalizzazione',
            nome: 'Personalizzazione',
            categoria: 'personalizzazione',
            descrizione: 'Stampiamo sul capo il tuo nome o quello di chi lo riceverà: 1 € per ogni scritta. Aggiungi una scritta per ogni capo da personalizzare.',
            prezzo: 1,
            foto: ['personalizzazione.webp'],
            unita: 'scritta',
            dettagli: 'le scritte da stampare',
        },
    ],
};
