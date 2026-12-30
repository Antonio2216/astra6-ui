# ASTRA 6 UI

Ricostruzione del progetto web ASTRA 6 UI, originariamente sviluppato in Termux.

## Requisiti
- Node.js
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

Per accedere da un altro dispositivo sulla stessa rete Wi-Fi, usa l'indirizzo IP locale del telefono e la porta 3000, ad esempio:
`http://192.168.1.3:3000`

L'indirizzo IP può cambiare: verifica quello attuale nelle impostazioni Wi-Fi o con `ip addr`.

## Contenuto
- `server.js`: server Express e API dimostrative.
- `public/index.html`: interfaccia grafica cosmica.
- `package.json`: dipendenza Express e comando di avvio.

## Nota importante
Questa versione funziona come sito web locale dimostrativo. Non è un'app Android pronta per Google Play Console e non contiene un Android App Bundle (`.aab`). Per pubblicarla sul Play Store servono un progetto Android dedicato, test, configurazione della scheda e requisiti dell'account sviluppatore. Non inserire chiavi API segrete nel codice pubblico.
