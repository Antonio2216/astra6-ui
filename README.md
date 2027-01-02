# ASTRA 6 UI

Interfaccia cosmica per un assistente AI, originariamente sviluppata in Termux.
È collegata in modo permanente a **Gemini reale** tramite il server:
chiave e modello sono obbligatori e la chiave non finisce mai nella
pagina web. Senza configurazione ASTRA segnala un errore chiaro e
non risponde: non esiste nessuna risposta finta.

## Requisiti
- Node.js 18 o superiore
- npm

## Avvio in Termux
```bash
pkg update
pkg install nodejs
cd ~/astra6-ui
npm install
npm start
```

Apri nel browser del telefono:
`http://127.0.0.1:3000`

Prima imposta chiave e modello Gemini come spiegato sotto, altrimenti
la chat segnalerà che Gemini non è configurata.

## Collegare Gemini (obbligatorio)
1. Copia `.env.example` in un nuovo file chiamato `.env`, nella stessa
   cartella di `server.js`.
2. Nel `.env` inserisci la tua chiave e il nome esatto del modello:
   ```
   GEMINI_API_KEY=la-tua-chiave
   GEMINI_MODEL=nome-del-modello
   ```
3. Riavvia con `npm start`. In alto nella pagina vedrai
   "Gemini collegata · nome-del-modello".

⚠️ **Il file `.env` è segreto**: non condividerlo, non caricarlo su GitHub e
non inserirlo in ZIP da inviare ad altri. È già escluso da `.gitignore`.
Se mancano chiave o modello, la chat risponde con errore 503
("Gemini non è configurata sul server") finché non li imposti e riavvii.

In alternativa al `.env` puoi usare variabili d'ambiente:
```bash
GEMINI_API_KEY=... GEMINI_MODEL=... npm start
```

## Accesso da altri dispositivi (Wi-Fi)
Con l'avvio predefinito il server ascolta su tutta la rete locale, quindi da
un altro dispositivo sulla stessa Wi-Fi puoi usare l'IP del telefono, ad
esempio `http://192.168.1.3:3000` (l'IP può cambiare: controllalo nelle
impostazioni Wi-Fi o con `ip addr`).

Attenzione: chi raggiunge il server può usare la chat — e quindi la tua
quota Gemini. Se ti serve solo sul telefono, avvia in modo più sicuro:
```bash
HOST=127.0.0.1 npm start
```

## Contenuto
- `server.js`: server Express, API `/api/status`, `/api/chat` e
  `/api/live-token`, integrazione Gemini reale lato server e limiti di sicurezza.
- `public/gemini-live.js`: Gemini Live vocale con token temporaneo,
  microfono, audio attivabile, volume 0-100% e trascrizione.
- `public/index.html`: interfaccia grafica cosmica (Markdown sicuro,
  composer con Invio/Shift+Invio, indicatore "sta pensando", riprova
  in caso di errore, header compatto su mobile).
- `package.json`: dipendenza Express e comando di avvio.
- `.env.example`: esempio di configurazione senza segreti.
- `CHANGELOG.md`: elenco delle modifiche per versione.

## Nota importante
Questa è un'app web locale, non un'app Android pronta per Google Play
Console (non contiene un Android App Bundle `.aab`). Per pubblicarla sul
Play Store servono un progetto Android dedicato, test, configurazione
della scheda e requisiti dell'account sviluppatore.

## Pubblicare su Render (+ Better Stack)
Il progetto include `render.yaml` (Blueprint Render) ed è già pronto:
il server ascolta su `0.0.0.0` e sulla porta `PORT` assegnata da Render.

1. Crea un repository GitHub (anche privato) e carica **il contenuto**
   di questa cartella nella root del repository: `server.js`,
   `public/`, `package.json`, `package-lock.json`, `render.yaml`, ecc.
   Non caricare `.env` né `node_modules`.
2. Su Render: **New > Blueprint**, collega il repository.
3. Quando Render lo chiede, inserisci `GEMINI_API_KEY` e
   `GEMINI_MODEL` (nome esatto del modello). Restano solo su Render.
4. Clicca **Apply / Deploy** e aspetta la fine del build.
   Otterrai un indirizzo tipo `https://astra-6-ui.onrender.com`.
5. Verifica: apri `https://astra-6-ui.onrender.com/api/status`
   (deve rispondere con `"mode":"gemini"` e `"geminiConfigured":true`).
   Senza le due variabili la pagina si apre ma la chat risponde 503.

In alternativa al Blueprint, crea manualmente **New > Web Service**
con: Runtime `Node`, Build Command `npm ci`, Start Command
`npm start`, Health Check Path `/api/status`, e le due variabili
d'ambiente `GEMINI_API_KEY` e `GEMINI_MODEL` nella sezione Environment.

### Better Stack (monitoraggio)
1. Su Better Stack: **Uptime > Monitors > Create monitor**.
2. URL da controllare: `https://astra-6-ui.onrender.com/api/status`
3. Controllo ogni 3 minuti (piano gratuito), avvisi via email.

Nota sul piano gratuito Render: il servizio si "addormenta" dopo
15 minuti senza traffico e impiega circa un minuto a risvegliarsi.
I controlli frequenti di Better Stack lo tengono sveglio, ma consumano
le ore gratuite mensili (750 ore per workspace). Per un servizio
sempre attivo senza attese serve un piano Render a pagamento.

⚠️ **Attenzione alla quota Gemini**: un sito pubblico può essere usato
da chiunque abbia il link, consumando la tua quota. Non condividere
il link finché non aggiungi una protezione (ad esempio una password
di accesso).

## Protezione con password (consigliata)

Imposta `ASTRA_PASSWORD` nelle variabili d'ambiente di Render (mai su GitHub).
La pagina di ASTRA resta pubblica e trovabile su Google, ma per chattare
serve la password: così nessuno può consumare la tua quota Gemini.
`/api/status` resta pubblico per i controlli di Render e Better Stack.

## Gemini Live
Gemini Live usa la stessa `GEMINI_API_KEY` lato server e, per impostazione
predefinita, il modello `gemini-live-1`. Su Render puoi facoltativamente
impostare `GEMINI_LIVE_MODEL` e `GEMINI_LIVE_VOICE`. Il browser non riceve
mai la chiave: dopo lo sblocco con `ASTRA_PASSWORD`, il server crea un token
temporaneo valido per una sola sessione Live.
