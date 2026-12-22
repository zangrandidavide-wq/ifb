// Copia il disegno del voucher (voucher-grafica.js) dentro la Edge Function voucher-regalo.
// Supabase non permette alle funzioni di importare codice dal sito, quindi il disegno sta in entrambi i posti:
// dopo aver modificato voucher-grafica.js lancia "npm run build:voucher" e ripubblica la funzione.
const fs = require('fs');
const path = require('path');

const radice = path.join(__dirname, '..');
const funzione = path.join(radice, 'supabase/functions/voucher-regalo/index.ts');
const INIZIO = '// ─── Disegno del voucher: copiato da voucher-grafica.js con "npm run build:voucher", non modificare qui ───';
const FINE = '// ─── Fine del disegno ───';

const leggi = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const disegno = leggi(path.join(radice, 'voucher-grafica.js'))
    .replace(/^(\/\/.*\n)+/, '')              // commento iniziale, che riguarda il sito
    .replace('export function voucherSvg', 'function voucherSvg')
    .trim();
const codice = leggi(funzione);
const a = codice.indexOf(INIZIO), b = codice.indexOf(FINE);
if (a < 0 || b < a) throw new Error('index.ts: mancano le righe che delimitano il disegno');
fs.writeFileSync(funzione, `${codice.slice(0, a)}${INIZIO}\n${disegno}\n${codice.slice(b)}`);
console.log('Disegno del voucher copiato in supabase/functions/voucher-regalo/index.ts');
