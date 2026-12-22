// Email con il voucher regalo per un personal (tabella personal_voucher).
// La chiama il Database Webhook "voucher-regalo" (INSERT su personal_voucher): vedi README.md qui accanto.
// Il voucher è un'immagine PNG, in vista nell'email e allegata: dopo il pagamento si inoltra a chi l'ha comprato.
//
// Secret: gli stessi di avvisa-personal (RESEND_API_KEY, PERSONAL_FROM, WEBHOOK_SECRET), più, facoltativo:
//   VOUCHER_DESTINATARI   indirizzi separati da virgola; se manca, ifollowbv@gmail.com
//
// @ts-nocheck: il disegno del voucher è JavaScript senza tipi, l'editor segnalerebbe errori che non lo sono

import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { initWasm, Resvg } from 'npm:@resvg/resvg-wasm@2.6.2';

const SITO = 'https://ifollowbv.it';

const esc = (s: unknown) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

// Numero per il link WhatsApp: solo cifre, con prefisso italiano se manca
function numeroWa(tel: string) {
    let n = tel.replace(/\D/g, '');
    if (n.startsWith('00')) n = n.slice(2);
    if (n.length === 10 && n.startsWith('3')) n = '39' + n;
    return n;
}

// ─── Disegno del voucher: copiato da voucher-grafica.js con "npm run build:voucher", non modificare qui ───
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

// v: { per, da, dedica, sessioni, minuti, atleti, valore, codice, coach_nome, foto }
// foto: indirizzo (o data URI) del volto quadrato del coach; senza foto resta il sole   id: prefisso unico se ce n'è più d'uno nella pagina
function voucherSvg(v, id = 'voucher') {
    const per = (v.per || '').trim() || 'chi vuoi tu';
    const da = (v.da || '').trim();
    const coach = `con ${v.coach_nome || 'James Martins'}`;
    const dedica = aCapo((v.dedica || '').trim(), 24, 4);
    const valore = `${v.valore} €`;
    const persone = v.atleti === 1 ? '1 atleta' : `${v.atleti} atleti`;
    const poster = `font-family="Anton"`;
    const testo = `font-family="Lexend" font-weight="700"`;
    const raggi = Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30) * Math.PI / 180, b = (i * 30 + 15) * Math.PI / 180;
        const p = (t) => `${(1025 + 520 * Math.cos(t)).toFixed(1)} ${(215 + 520 * Math.sin(t)).toFixed(1)}`;
        return `<path d="M1025 215L${p(a)}L${p(b)}Z"/>`;
    }).join('');
    const maglie = [...Array.from({ length: 9 }, (_, i) => `M${600 + i * 27} ${352 - i * 3}V${440 - i * 3}`),
        ...Array.from({ length: 3 }, (_, i) => `M580 ${376 + i * 22}L850 ${346 + i * 22}`)].join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600" role="img" aria-label="${pulisci(`Voucher per ${per}: personal ${coach}, ${v.minuti} minuti, valore ${valore}`)}">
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
<text x="1025" y="82" ${testo} font-size="30" fill="${NOTTE}" text-anchor="middle">Vale</text>
<text x="1025" y="232" ${poster} font-size="${corpo(valore, 290, 142, 0.44)}" fill="${NOTTE}" text-anchor="middle">${pulisci(valore)}</text>
<text x="1025" y="330" ${poster} font-size="58" fill="${VIOLA}" text-anchor="middle">${pulisci(v.minuti)} minuti</text>
<text x="1025" y="382" ${testo} font-size="28" fill="${NOTTE}" text-anchor="middle">${v.sessioni > 1 ? `${v.sessioni} sessioni, ${persone}` : `per ${persone}`}</text>
<text x="1025" y="418" ${testo} font-size="24" fill="${NOTTE}" text-anchor="middle">campo incluso</text>
<rect x="888" y="474" width="274" height="72" rx="36" fill="${NOTTE}"/>
<text x="1025" y="523" ${poster} font-size="36" letter-spacing="2" fill="#fff" text-anchor="middle">${pulisci(v.codice || 'IL TUO CODICE')}</text>
<path d="M850 44V560" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 20"/>
</g></svg>`;
}
// ─── Fine del disegno ───

async function scarica(url: string) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
}

// Motore e font si caricano una volta sola; se il caricamento fallisce, si riprova alla chiamata dopo
let pronto: Promise<Uint8Array[]> | null = null;
let motore = false;
function prepara() {
    pronto ??= (async () => {
        if (!motore) {
            await initWasm(await scarica('https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm'));
            motore = true;
        }
        return await Promise.all([scarica(`${SITO}/fonts/voucher-anton.ttf`), scarica(`${SITO}/fonts/voucher-lexend.ttf`)]);
    })().catch((e) => { pronto = null; throw e; });
    return pronto;
}

// Volto del coach dal sito; se manca il voucher si disegna senza foto
async function volto(coach: unknown) {
    try {
        return `data:image/jpeg;base64,${encodeBase64(await scarica(`${SITO}/staff-mini/volti/${encodeURIComponent(String(coach))}.jpg`))}`;
    } catch (e) {
        console.error('Foto del coach', e);
        return '';
    }
}

async function immagine(r: Record<string, unknown>) {
    const [fontBuffers, foto] = await Promise.all([prepara(), volto(r.coach || 'james')]);
    return new Resvg(voucherSvg({ ...r, foto }), {
        fitTo: { mode: 'width', value: 1200 },   // più grande rischia di superare il tempo di calcolo concesso da Supabase
        font: { fontBuffers, defaultFontFamily: 'Lexend' },
    }).render().asPng();
}

Deno.serve(async (req) => {
    if (req.method !== 'POST') return new Response('Metodo non ammesso', { status: 405 });
    const segreto = Deno.env.get('WEBHOOK_SECRET');
    if (!segreto || req.headers.get('x-webhook-secret') !== segreto) return new Response('Non autorizzato', { status: 401 });

    const payload = await req.json().catch(() => null);
    const r = payload?.record;
    if (payload?.type !== 'INSERT' || payload?.table !== 'personal_voucher' || !r) {
        return new Response('Evento ignorato', { status: 200 });
    }

    // Se il disegno non riesce l'email parte lo stesso, con tutti i dati
    let png: Uint8Array | null = null;
    try {
        png = await immagine(r);
    } catch (e) {
        console.error('Immagine del voucher', e);
    }

    const destinatari = (Deno.env.get('VOUCHER_DESTINATARI') || 'ifollowbv@gmail.com').split(',').map((s) => s.trim()).filter(Boolean);
    const coach = r.coach_nome || 'James Martins';
    const wa = `https://wa.me/${numeroWa(r.telefono)}?text=${encodeURIComponent(`Ciao ${r.nome}, siamo IFB: abbiamo ricevuto il tuo voucher ${r.codice} per un personal con ${coach} (${r.valore} €). Ti scriviamo per il pagamento.`)}`;

    const righe: [string, string][] = [
        ['Codice', r.codice],
        ['Valore', `${r.valore} €`],
        ['Allenatore', coach],
        ['Durata', `${r.minuti} minuti (${r.sessioni === 1 ? '1 sessione' : `${r.sessioni} sessioni`})`],
        ['Atleti', String(r.atleti)],
        ['Per', r.per],
        ['Firma', r.da || '—'],
        ['Dedica', r.dedica || '—'],
        ['Lo regala', r.nome],
        ['Email', r.email],
        ['Telefono', r.telefono],
    ];

    const html = `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#191022">
  <h1 style="margin:0 0 6px;font-size:24px">Nuovo voucher: ${esc(r.valore)} €, ${esc(coach)}, per ${esc(r.per)}</h1>
  <p style="margin:0 0 18px;font-size:15px;line-height:1.5"><b>Da attivare:</b> ${esc(r.nome)} deve ancora pagare. Dopo il pagamento inoltra l'immagine allegata e, in Supabase, cambia lo stato del voucher in "attivo".</p>
  ${png ? `<img src="cid:voucher" alt="Voucher ${esc(r.codice)}" width="600" style="display:block;width:100%;height:auto;border:0" />` : '<p style="margin:0;padding:14px 16px;background:#fff3c4;border-radius:12px;font-size:14px">L\'immagine del voucher non è stata generata: i dati qui sotto sono completi.</p>'}
  <table style="width:100%;border-collapse:collapse;background:#f7f6f8;border-radius:16px;margin-top:18px">
    ${righe.map(([k, v]) => `<tr><td style="padding:9px 16px;font-size:14px;color:#6b7280;width:100px;vertical-align:top">${k}</td><td style="padding:9px 16px;font-size:15px;font-weight:bold">${esc(v)}</td></tr>`).join('')}
  </table>
  <p style="margin:20px 0 0">
    <a href="${esc(wa)}" style="display:inline-block;background:#25D366;color:#191022;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:999px">Scrivi su WhatsApp</a>
    <a href="mailto:${esc(r.email)}" style="display:inline-block;margin-left:8px;background:#191022;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:999px">Rispondi via email</a>
  </p>
</div>`;

    const text = [
        `Nuovo voucher da attivare: ${r.valore} €, ${coach}, per ${r.per}`,
        '',
        ...righe.map(([k, v]) => `${k}: ${v}`),
        '',
        `WhatsApp: ${wa}`,
    ].join('\n');

    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from: Deno.env.get('PERSONAL_FROM'),
            to: destinatari,
            reply_to: r.email,
            subject: `Voucher ${r.codice}: ${r.valore} €, da ${r.nome} per ${r.per}`,
            html,
            text,
            ...(png ? { attachments: [{ filename: `voucher-${r.codice}.png`, content: encodeBase64(png), content_id: 'voucher' }] } : {}),
        }),
    });

    if (!res.ok) {
        const errore = await res.text();
        console.error('Resend', res.status, errore);
        return new Response(`Invio non riuscito: ${errore}`, { status: 502 });
    }
    return new Response('ok', { status: 200 });
});
