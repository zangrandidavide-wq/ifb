// Email con il voucher regalo "Personal con James" (tabella personal_voucher).
// La chiama il Database Webhook "voucher-regalo" (INSERT su personal_voucher): vedi README.md qui accanto.
// Il voucher è un'immagine PNG, in vista nell'email e allegata: dopo il pagamento si inoltra a chi l'ha comprato.
//
// Secret: gli stessi di avvisa-personal (RESEND_API_KEY, PERSONAL_FROM, WEBHOOK_SECRET), più, facoltativo:
//   VOUCHER_DESTINATARI   indirizzi separati da virgola; se manca, ifollowbv@gmail.com

import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { initWasm, Resvg } from 'npm:@resvg/resvg-wasm@2.6.2';
// Stesso disegno della pagina: il sito va pubblicato prima di questa funzione
import { voucherSvg } from 'https://ifollowbv.it/voucher-grafica.js';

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

async function immagine(r: Record<string, unknown>) {
    const fontBuffers = await prepara();
    return new Resvg(voucherSvg(r), {
        fitTo: { mode: 'width', value: 1600 },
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
    const wa = `https://wa.me/${numeroWa(r.telefono)}?text=${encodeURIComponent(`Ciao ${r.nome}, siamo IFB: abbiamo ricevuto il tuo voucher ${r.codice} per un personal con James (${r.valore} €). Ti scriviamo per il pagamento.`)}`;

    const righe: [string, string][] = [
        ['Codice', r.codice],
        ['Valore', `${r.valore} €`],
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
  <h1 style="margin:0 0 6px;font-size:24px">Nuovo voucher: ${esc(r.valore)} €, per ${esc(r.per)}</h1>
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
        `Nuovo voucher da attivare: ${r.valore} €, per ${r.per}`,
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
