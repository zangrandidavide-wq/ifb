// Disegno del voucher regalo per un personal: un biglietto in SVG, 1200 × 600.
// È usato in tre posti, così il voucher è sempre lo stesso:
//  - personal-regalo.js: anteprima dal vivo nella pagina e nella finestra di creazione;
//  - tornei/gestione-voucher.js: biglietto da scaricare nella pagina Gestione voucher;
//  - supabase/functions/voucher-regalo/index.ts: PDF allegato all'email e immagine in vista
//    (ne contiene una copia: se cambi il disegno lancia "npm run build:voucher" e ripubblica la funzione).
// Il disegno è solo testo e forme, niente DOM né font da misurare: deve funzionare anche fuori dal browser.

const VIOLA = '#7f13ec', VIOLA_SCURO = '#5e0eb3', ORO = '#FFD700', NOTTE = '#191022', ROSA = '#ff4fa3', SABBIA = '#ffe9b8';
const pulisci = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Corpo del testo perché stia nella larghezza data (k = larghezza media di una lettera rispetto al corpo)
const corpo = (testo, larghezza, massimo, k) => Math.min(massimo, Math.floor(larghezza / (Math.max(1, testo.length) * k)));

// Va a capo per parole, al massimo in "righe" righe
function aCapo(testo, perRiga, righe) {
    const out = [''];
    for (let parola of testo.split(/\s+/).filter(Boolean)) {
        while (parola.length > perRiga) {   // parola più lunga della riga: si spezza
            if (out[out.length - 1]) out.push('');
            out[out.length - 1] = parola.slice(0, perRiga);
            parola = parola.slice(perRiga);
            out.push('');
        }
        const prova = out[out.length - 1] ? `${out[out.length - 1]} ${parola}` : parola;
        if (prova.length > perRiga) out.push(parola); else out[out.length - 1] = prova;
    }
    const piene = out.filter(Boolean);
    if (piene.length <= righe) return piene;
    const tagliate = piene.slice(0, righe);
    tagliate[righe - 1] = tagliate[righe - 1].slice(0, perRiga - 1) + '…';
    return tagliate;
}

// Volto del coach. Le immagini restano in cache un anno: se cambi una foto, cambia la versione qui
export function voltoCoach(id) {
    return `staff-mini/volti/${encodeURIComponent(id)}.jpg?v=2026-12-23`;
}

// Minuti in ore, come si dicono: 60 → "1 ora", 90 → "1,5 ore"
export function durataTesto(minuti) {
    const ore = Math.round(minuti / 6) / 10;
    return `${String(ore).replace('.', ',')} ${ore === 1 ? 'ora' : 'ore'}`;
}

// "2027-01-16" → ["Sabato", "16 gennaio"]
export function giornoTesto(data) {
    const [a, m, g] = data.split('-').map(Number);
    return [['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'][new Date(Date.UTC(a, m - 1, g)).getUTCDay()],
        `${g} ${['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'][m - 1]}`];
}

// Parte destra del biglietto: la durata e, quando sono stati fissati, gli appuntamenti. Il prezzo non compare mai.
function tagliando(v, poster, testo) {
    const riga = (y, stile, size, colore, t) => `<text x="1025" y="${y}" ${stile} font-size="${size}" fill="${colore}" text-anchor="middle">${pulisci(t)}</text>`;
    const durata = durataTesto(v.minuti);
    const persone = v.atleti === 1 ? '1 atleta' : `${v.atleti} atleti`;
    const chi = v.sessioni > 1 ? `${v.sessioni} sessioni, ${persone}` : `per ${persone}`;
    const app = Array.from({ length: v.sessioni }, (_, i) => v.appuntamenti?.[i] || null);
    if (!app.some(Boolean)) {
        return riga(110, testo, 30, NOTTE, 'Vale') + riga(256, poster, corpo(durata, 290, 142, 0.44), NOTTE, durata)
            + riga(336, testo, 28, NOTTE, chi) + riga(376, testo, 24, NOTTE, 'campo incluso');
    }
    const testa = riga(66, testo, 24, NOTTE, 'Vale') + riga(142, poster, corpo(durata, 270, 72, 0.44), NOTTE, durata) + riga(180, testo, 22, NOTTE, chi);
    if (v.sessioni === 1) {
        const [giorno, data] = giornoTesto(app[0].data);
        return testa + riga(258, poster, 46, VIOLA, giorno) + riga(316, poster, corpo(data, 290, 50, 0.47), VIOLA, data)
            + riga(374, poster, 46, NOTTE, `ore ${app[0].ora}`) + (app[0].sede ? riga(424, testo, 28, NOTTE, `a ${app[0].sede}`) : '');
    }
    const passo = v.sessioni === 2 ? 104 : 78;
    return testa + app.map((a, i) => {
        const y = (v.sessioni === 2 ? 256 : 238) + i * passo;
        if (!a) return riga(y + 14, testo, 22, NOTTE, `Sessione ${i + 1}: da fissare`);
        const [giorno, data] = giornoTesto(a.data);
        const quando = `${giorno.slice(0, 3)} ${data}`;
        return riga(y, poster, corpo(quando, 290, 36, 0.47), VIOLA, quando) + riga(y + 30, testo, 22, NOTTE, `ore ${a.ora}${a.sede ? `, ${a.sede}` : ''}`);
    }).join('');
}

// v: { per, da, dedica, sessioni, minuti, atleti, codice, coach_nome, foto, appuntamenti }
// appuntamenti: uno per sessione, { data: "AAAA-MM-GG", ora: "HH:MM", sede } oppure null se da fissare
// foto: indirizzo (o data URI) del volto quadrato del coach; senza foto resta il sole   id: prefisso unico se ce n'è più d'uno nella pagina
export function voucherSvg(v, id = 'voucher') {
    const per = (v.per || '').trim() || 'chi vuoi tu';
    const da = (v.da || '').trim();
    const coach = `con ${v.coach_nome || 'James Martins'}`;
    const dedica = aCapo((v.dedica || '').trim(), 24, 4);
    const poster = `font-family="Anton"`;
    const testo = `font-family="Lexend" font-weight="700"`;
    const raggi = Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30) * Math.PI / 180, b = (i * 30 + 15) * Math.PI / 180;
        const p = (t) => `${(1025 + 520 * Math.cos(t)).toFixed(1)} ${(215 + 520 * Math.sin(t)).toFixed(1)}`;
        return `<path d="M1025 215L${p(a)}L${p(b)}Z"/>`;
    }).join('');
    const maglie = [...Array.from({ length: 9 }, (_, i) => `M${600 + i * 27} ${352 - i * 3}V${440 - i * 3}`),
        ...Array.from({ length: 3 }, (_, i) => `M580 ${376 + i * 22}L850 ${346 + i * 22}`)].join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600" role="img" aria-label="${pulisci(`Voucher per ${per}: personal ${coach}, ${durataTesto(v.minuti)}`)}">
<defs>
<clipPath id="${id}-b"><path d="M40 0H826A24 24 0 0 0 874 0H1160A40 40 0 0 1 1200 40V560A40 40 0 0 1 1160 600H874A24 24 0 0 0 826 600H40A40 40 0 0 1 0 560V40A40 40 0 0 1 40 0Z"/></clipPath>
<clipPath id="${id}-s"><rect x="850" width="350" height="600"/></clipPath>
<clipPath id="${id}-p"><circle r="66"/></clipPath>
<clipPath id="${id}-f"><circle cx="684" cy="280" r="152"/></clipPath>
</defs>
<g clip-path="url(#${id}-b)">
<rect width="1200" height="600" fill="${VIOLA}"/>
<circle cx="684" cy="280" r="222" fill="none" stroke="${VIOLA_SCURO}" stroke-width="26"/>
<circle cx="684" cy="280" r="168" fill="${ROSA}"/>
${v.foto ? `<image href="${pulisci(v.foto)}" x="532" y="128" width="304" height="304" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}-f)"/>` : ''}
<path d="M0 520Q140 462 320 492T640 478T900 486V600H0Z" fill="${SABBIA}"/>
<path d="M0 556Q180 510 400 540T900 524V600H0Z" fill="${ORO}" opacity=".55"/>
<path d="${maglie}" stroke="#fff" stroke-width="3" fill="none" opacity=".75"/>
<path d="M576 352L856 321M576 444L856 413" stroke="#fff" stroke-width="11" fill="none"/>
<path d="M580 330V530" stroke="${NOTTE}" stroke-width="13" stroke-linecap="round"/>
<path d="M566 118Q640 44 722 70" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 22"/>
<g transform="translate(788 100) rotate(-18) scale(.86)">
<circle r="72" fill="${NOTTE}"/>
<g clip-path="url(#${id}-p)">
<circle r="66" fill="${ORO}"/>
<path d="M-70 -34Q0 -6 70 -44V-80H-70Z" fill="#fff"/>
<path d="M-70 26Q-6 12 26 70H-70Z" fill="#fff"/>
<path d="M-70 -34Q0 -6 70 -44M-70 26Q-6 12 26 70M-14 -15Q-18 6 -20 23M34 -23Q22 20 60 40" fill="none" stroke="${NOTTE}" stroke-width="7"/>
</g></g>
<text x="56" y="82" ${testo} font-size="30" fill="${ORO}">Un regalo per</text>
<text x="54" y="212" ${poster} font-size="${corpo(per, 468, 124, 0.47)}" fill="#fff">${pulisci(per)}</text>
<text x="56" y="264" ${testo} font-size="33" fill="#fff">Un personal<tspan x="56" dy="40" font-size="${corpo(coach, 445, 33, 0.6)}">${pulisci(coach)}</tspan></text>
${dedica.map((r, i) => `<text x="56" y="${352 + i * 33}" ${testo} font-size="26" fill="${SABBIA}">${pulisci(r)}</text>`).join('')}
${da ? `<text x="56" y="566" ${poster} font-size="${corpo(`da ${da}`, 460, 44, 0.47)}" fill="${NOTTE}">da ${pulisci(da)}</text>` : ''}
<text x="834" y="574" ${testo} font-size="20" fill="${NOTTE}" text-anchor="end">I Follow Beach Volley</text>
<g clip-path="url(#${id}-s)">
<rect x="850" width="350" height="600" fill="${ORO}"/>
<g fill="#ffbf1f" opacity=".6">${raggi}</g>
</g>
${tagliando(v, poster, testo)}
<rect x="888" y="474" width="274" height="72" rx="36" fill="${NOTTE}"/>
<text x="1025" y="523" ${poster} font-size="36" letter-spacing="2" fill="#fff" text-anchor="middle">${pulisci(v.codice || 'IL TUO CODICE')}</text>
<path d="M850 44V560" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 20"/>
</g></svg>`;
}

// PDF di una pagina (larga come un A4) con il biglietto già disegnato.
// pixel: RGBA opachi, cioè disegnati con uno sfondo pieno
export async function voucherPdf(pixel, larghezza, altezza) {
    const rgb = new Uint8Array(larghezza * altezza * 3);
    for (let i = 0, j = 0; j < rgb.length; i += 4) {
        rgb[j++] = pixel[i];
        rgb[j++] = pixel[i + 1];
        rgb[j++] = pixel[i + 2];
    }
    const zip = new Uint8Array(await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    const w = 595.28, h = +(w * altezza / larghezza).toFixed(2);
    const disegna = `q ${w} 0 0 ${h} 0 0 cm /V Do Q`;
    const oggetti = [
        ['<</Type/Catalog/Pages 2 0 R>>'],
        ['<</Type/Pages/Kids[3 0 R]/Count 1>>'],
        [`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</V 4 0 R>>>>/Contents 5 0 R>>`],
        [`<</Type/XObject/Subtype/Image/Width ${larghezza}/Height ${altezza}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/FlateDecode/Length ${zip.length}>>\nstream\n`, zip, '\nendstream'],
        [`<</Length ${disegna.length}>>\nstream\n${disegna}\nendstream`],
    ];
    const pezzi = [], inizi = [];
    let lungo = 0;
    const scrivi = (x) => {
        const b = typeof x === 'string' ? new TextEncoder().encode(x) : x;
        pezzi.push(b);
        lungo += b.length;
    };
    scrivi('%PDF-1.4\n');
    oggetti.forEach((parti, i) => {
        inizi.push(lungo);
        scrivi(`${i + 1} 0 obj\n`);
        parti.forEach(scrivi);
        scrivi('\nendobj\n');
    });
    const xref = lungo;
    scrivi(`xref\n0 6\n0000000000 65535 f \n${inizi.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`);
    const pdf = new Uint8Array(lungo);
    let qui = 0;
    for (const b of pezzi) { pdf.set(b, qui); qui += b.length; }
    return pdf;
}
