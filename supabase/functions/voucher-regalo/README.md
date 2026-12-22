# Voucher regalo "Personal con James": messa in funzione su Supabase

Progetto Supabase: `gwqtkuwfipgvegeipygh`. Da fare una volta sola, **in quest'ordine**.
Servono i secret già impostati per `avvisa-personal` (vedi il README in quella cartella).

## 1. Database
Supabase → **SQL Editor** → incolla ed esegui `supabase/voucher.sql`.

## 2. Sito
Pubblica il sito e controlla che si apra <https://ifollowbv.it/voucher-grafica.js>:
la funzione prende da lì il disegno del voucher (e i font da `fonts/voucher-*.ttf`).

## 3. Edge Function `voucher-regalo`

```bash
npx supabase login
npx supabase functions deploy voucher-regalo --project-ref gwqtkuwfipgvegeipygh
```

In alternativa: Supabase → **Edge Functions** → *Deploy a new function* → *Via Editor*,
nome `voucher-regalo`, incolla `index.ts`.

L'email arriva a `ifollowbv@gmail.com`. Per altri indirizzi aggiungi il secret `VOUCHER_DESTINATARI`
(separati da virgola).

## 4. Database Webhook
Supabase → **Database** → **Webhooks** → *Create a new hook*:

- Nome: `voucher-regalo`
- Tabella: `personal_voucher`, evento **Insert**
- Tipo: **Supabase Edge Functions** → `voucher-regalo`, metodo POST, timeout 5000 ms
- Header HTTP: lascia quello di autorizzazione proposto e aggiungi `x-webhook-secret` = il valore di `WEBHOOK_SECRET`

## 5. Prova
Crea un voucher da `personal.html` e controlla l'email (anche nello spam) e la riga in
**Table Editor → personal_voucher**. Se qualcosa non va: **Edge Functions → voucher-regalo → Logs**.

## Uso di tutti i giorni
1. Arriva l'email con il voucher, stato `da_attivare`: si contatta chi lo regala per il pagamento.
2. Pagato: si inoltra l'immagine e si cambia lo stato in `attivo`.
3. Quando il voucher viene usato si cerca il codice nella tabella e si mette `usato`.

## Se cambi qualcosa
- Prezzi, durata o sessioni di James: `personal-data.js` **e** `supabase/voucher.sql` (da rieseguire).
- Disegno (`voucher-grafica.js`): pubblica il sito, poi ripubblica la funzione.
