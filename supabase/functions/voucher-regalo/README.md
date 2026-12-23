# Voucher regalo per un personal: messa in funzione su Supabase

Progetto Supabase: `gwqtkuwfipgvegeipygh`. Da fare una volta sola, **in quest'ordine**.
Servono i secret già impostati per `avvisa-personal` (vedi il README in quella cartella).

Se il voucher funziona già e stai solo aggiornando alla versione con data, ora e sede: crea l'account del punto 1,
riesegui `voucher.sql`, pubblica il sito e ripubblica la funzione (`voucher-regalo` → **Code**, incolla il nuovo
`index.ts` → **Deploy updates**). Secret e webhook restano come sono.

## 1. Account e database
Per far entrare `ifollowbv@gmail.com` nella gestione serve il suo account: Supabase → **Authentication** → **Users**.
Se non c'è, **Add user** → **Create new user**, email, una password e **Auto Confirm User** attivo.

Supabase → **SQL Editor** → incolla ed esegui `supabase/voucher.sql`.
In fondo deve comparire "Tutto pronto: ifollowbv@gmail.com ha accesso". L'account può entrare in Gestione voucher
**e** in Gestione tornei.

## 2. Sito
Il sito dev'essere pubblicato: la funzione scarica da lì i font del voucher (`fonts/voucher-anton.ttf` e
`fonts/voucher-lexend.ttf`) e le foto dei coach (`staff-mini/volti/*.jpg`). Se mancano i font, l'email parte lo stesso
ma senza voucher; se manca una foto, il voucher esce senza foto.

## 3. Edge Function `voucher-regalo`

È il programma che disegna il voucher e manda l'email. Si crea dal sito di Supabase, senza installare nulla.

**Cosa incollare:** tutto il contenuto del file `index.ts` di questa cartella, dalla prima riga
(`// Email con il voucher regalo…`) all'ultima (`});`). Solo quello: né questo README, né `voucher.sql`,
né `voucher-grafica.js` (il disegno del voucher è già dentro `index.ts`).

1. **Copia il codice.** Apri
   [index.ts su GitHub](https://github.com/zangrandidavide-wq/ifb/blob/main/supabase/functions/voucher-regalo/index.ts)
   e premi l'icona **Copy raw file** (i due fogli sovrapposti, in alto a destra sopra il codice).
2. **Apri l'editor.** Vai alle
   [Edge Functions del progetto](https://supabase.com/dashboard/project/gwqtkuwfipgvegeipygh/functions)
   e scegli **Deploy a new function** → **Via Editor**.
3. **Svuota l'editor.** Dentro c'è già un codice d'esempio: clicca nel riquadro, premi `Ctrl+A` e poi `Canc`.
   Il file aperto deve chiamarsi `index.ts`; se non è così, rinominalo.
4. **Incolla** con `Ctrl+V`. Non c'è niente da modificare: chiavi e password non vanno scritte nel codice.
5. **Dai il nome** alla funzione: `voucher-regalo`, tutto minuscolo e con il trattino. Il nome non si cambia dopo.
6. Premi **Deploy function** e aspetta la conferma (di solito meno di un minuto).

Se la pubblicazione dà l'errore "Cannot import from ifollowbv.it", hai incollato una versione vecchia del codice:
copia di nuovo `index.ts`.

### Secret
Le funzioni dello stesso progetto condividono i secret, quindi `RESEND_API_KEY`, `PERSONAL_FROM` e `WEBHOOK_SECRET`
ci sono già, se le email dei personal arrivano. Puoi controllarlo in **Edge Functions** → **Secrets**.

L'email arriva a `ifollowbv@gmail.com`. Solo se vuoi altri indirizzi aggiungi il secret `VOUCHER_DESTINATARI`,
con tutti gli indirizzi separati da virgola (compreso `ifollowbv@gmail.com`).

L'email con data, ora e sede arriva a chi ha preso il voucher e, in copia nascosta, agli indirizzi di
`PERSONAL_DESTINATARI`. Se per i voucher ne vuoi altri, aggiungi il secret `CONFERMA_DESTINATARI`.

## 4. Database Webhook

È il collegamento che avvisa la funzione ogni volta che nasce un voucher. Ne esiste già uno uguale per i personal,
`avvisa-personal`: conviene tenerlo aperto in un'altra scheda e copiare da lì.

1. Apri i [Database Webhooks](https://supabase.com/dashboard/project/gwqtkuwfipgvegeipygh/integrations/webhooks/overview).
2. Apri `avvisa-personal` e, tra gli **HTTP Headers**, copia il valore di `x-webhook-secret`.
   Esci senza salvare. (In **Secrets** quel valore non si può più leggere, qui sì.)
3. Crea un nuovo webhook e compila così:

| Campo | Valore |
| --- | --- |
| Name | `voucher-regalo` |
| Table | `personal_voucher` (schema `public`) |
| Events | solo **Insert** |
| Type of webhook | **Supabase Edge Functions** |
| Edge Function | `voucher-regalo` |
| Method | `POST` |
| Timeout | `5000` |

4. In **HTTP Headers** servono le stesse righe di `avvisa-personal`:
   - `Content-Type` = `application/json` (di solito c'è già);
   - la riga di autorizzazione, che si aggiunge con il pulsante proposto da Supabase (**Add secret key** o **Add auth header**);
   - `x-webhook-secret` = il valore copiato al punto 2, senza spazi prima o dopo.
5. Salva.

## 5. Prova
1. Apri <https://ifollowbv.it/personal.html#regala>, premi **Crea il voucher** e compila con i tuoi dati.
2. Entro un minuto deve arrivare a `ifollowbv@gmail.com` l'email "Voucher IFB-…" (o "JM-…" se è con James), con il voucher in PDF allegato.
   Guarda anche nello spam.
3. In **Table Editor** → `personal_voucher` trovi la riga di prova: puoi cancellarla.

### Se qualcosa non va

| Cosa succede | Cosa controllare |
| --- | --- |
| Il sito dà errore quando crei il voucher | `voucher.sql` non è stato eseguito (passo 1) |
| La riga c'è in `personal_voucher`, ma l'email non arriva e nei **Logs** della funzione non c'è nulla | Il webhook: tabella `personal_voucher`, evento Insert, funzione `voucher-regalo` |
| Risposta `401` con scritto "Non autorizzato" | `x-webhook-secret` è diverso dal secret `WEBHOOK_SECRET` |
| Risposta `401` con un altro messaggio (per esempio "Invalid JWT") | La riga di autorizzazione del webhook. Se è uguale a quella di `avvisa-personal`, nelle impostazioni della funzione controlla che **Verify JWT** sia come in `avvisa-personal` |
| Nei Logs c'è "Resend" con un numero | La chiave `RESEND_API_KEY` o il mittente `PERSONAL_FROM` |
| In Gestione voucher l'email non parte | La funzione non è stata ripubblicata, oppure **Verify JWT** rifiuta l'accesso: si può spegnere, perché la funzione controlla da sola chi chiama |
| L'email arriva senza PDF | Nei Logs cerca "Immagine del voucher": di solito i font sul sito non erano raggiungibili |

I **Logs** sono in **Edge Functions** → `voucher-regalo` → **Logs**.

### In alternativa, da terminale
Al posto dei passaggi del punto 3, dalla cartella del sito:

```bash
npx supabase login
npx supabase functions deploy voucher-regalo --project-ref gwqtkuwfipgvegeipygh
```

## Uso di tutti i giorni
Si fa tutto da <https://ifollowbv.it/gestione-voucher.html>, con gli stessi account di Gestione tornei.

1. Arriva l'email con il voucher: il pulsante **Gestisci voucher** apre la sua scheda.
2. Pagato: **Segna come pagato**, poi **Scarica il biglietto in PDF** (ancora senza data) e mandalo a chi l'ha preso.
3. Concordati giorno e ora: inserisci data, ora e sede, **Conferma appuntamento**, poi **Invia il biglietto per email**.
   Se cambiano, si correggono e si invia di nuovo.
4. Dopo l'allenamento: **Segna come usato**.

## Se cambi qualcosa
- Foto di un coach: `npm run build:volti`, poi la versione in `voltoCoach` (`voucher-grafica.js`) e i passaggi del disegno, qui sotto.
- Prezzi, durate o sessioni: `personal-data.js` **e** `supabase/voucher.sql` (da rieseguire).
- Allenatori: aggiungi o togli la riga in `allenatori` (`personal-data.js`) **e** in `supabase/voucher.sql` (da rieseguire).
  Per uno nuovo serve anche la foto: `staff-mini/<id>.webp`, la sua riga in `build/volti.js` e `npm run build:volti`.
- Sedi: `sedi` in `personal-data.js` **e** `supabase/voucher.sql` (da rieseguire).
- Disegno (`voucher-grafica.js`): lancia `npm run build:voucher`, che lo copia in `index.ts`, pubblica il sito e poi
  ripubblica la funzione (apri `voucher-regalo` → **Code**, incolla il nuovo `index.ts` → **Deploy updates**).
