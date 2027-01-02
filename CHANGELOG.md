# Changelog

## 2.3.0
- Gemini Live vocale reale nell'ASTRA attuale: Avvia Gemini Live, Termina Live, audio attivabile e volume regolabile da 0% a 100% (predefinito 100%).
- Collegamento sicuro con token temporaneo creato dal server dopo lo sblocco con password; la chiave Gemini non viene mai inviata al browser.
- Trascrizione in italiano di ciò che dici e della risposta di Gemini, chiusura automatica dopo 10 minuti per proteggere la quota e messaggi chiari per microfono, quota o modello non disponibile.
- Modello vocale predefinito `gemini-live-1`, modificabile su Render con `GEMINI_LIVE_MODEL`; voce modificabile con `GEMINI_LIVE_VOICE`.
- Conservati Gemini, Groq, Auto, stili, Sfera LIVE, Terra ↔ Saturno, Chi siamo, augurio Lyudmyla, password, Analytics con consenso e tag Search Console.

## 2.2.0
- Nuova sezione Chi siamo: Antonio, sviluppatore e ideatore di ASTRA 6 UI, e la missione del progetto.
- Augurio speciale dell'intelligenza artificiale per Lyudmyla, madre di Antonio, con voce dell'intelligenza artificiale, controllo del volume e pulsante per copiarlo.
- Interfaccia cosmica migliorata: Lyudmyla rappresentata da una stella luminosa e sezione Terra ↔ Saturno LIVE con orario in tempo reale e domanda pronta per Gemini/Groq.
- Chi siamo presenta Antonio come sviluppatore e idealista, curioso di filosofia esoterica e tecnologia avanzata.
- Conservati Gemini, Groq, pulsante Auto, stili, Sfera LIVE, password, Analytics con consenso e tag Search Console.

## 2.1.1
- Correzione del file delle dipendenze che impediva a Render di installare ASTRA 2.1.0.

## 2.1.0
- Gemini e Groq migliorate: pulsante Auto che sceglie l'AI e, se la prima non risponde, prova automaticamente l'altra.
- Nuovi stili di risposta: Normale, Breve, Creativa e Astrologia simbolica.
- Ogni risposta mostra quale AI ha risposto, il modello e lo stile usato; sfera LIVE impostata sullo stile Astrologia.
- Conservati password, pagine pubbliche, condivisione, Analytics con consenso e tag Search Console.

## 2.0.0
- Nuove pagine pubbliche originali per far crescere le visite: astrologia simbolica, sfera di cristallo LIVE, guida ad ASTRA e privacy.
- Pulsanti di condivisione WhatsApp, Facebook, copia link e condivisione del telefono.
- Sitemap aggiornata con le nuove pagine; conservati Gemini reale, Groq, password, Analytics con consenso e tag Search Console.

## 1.9.0
- Nuova interfaccia grafica con tasti di collegamento Gemini e Groq verificati dallo stato reale del server.
- Sfera di cristallo LIVE al centro: un tocco avvia il comando vocale in italiano, il secondo tocco ferma l'ascolto e Gemini risponde con simbolo, consiglio pratico ed esercizio di intuizione come intrattenimento/riflessione.
- Conservati Gemini reale, Groq, password, Analytics con consenso e tag Search Console.

## 1.8.0
- Rimossa ChatGPT/OpenAI: al suo posto Groq, alternativa gratuita entro i limiti del piano, con modello GPT-OSS chiamato con il suo vero nome.
- Pulsante e messaggi di astrologia e sfera di cristallo presentati come intrattenimento e riflessione.
- Conservate dettatura vocale in italiano, Gemini reale, password, Analytics con consenso e tag Search Console.

## 1.7.0
- Dettatura vocale in italiano: pulsante microfono nella chat, testo riconosciuto inserito nel messaggio prima dell'invio e messaggi chiari se microfono o browser non la consentono.

## 1.6.0
- Collegamento facoltativo a ChatGPT tramite API OpenAI: selettore Gemini/ChatGPT in pagina, chiave OPENAI_API_KEY e modello OPENAI_MODEL solo sul server.

## 1.5.0
- Sfera di cristallo magica di chiaroveggenza (intrattenimento e riflessione) con pulsante dedicato e risposte Gemini in stile magico.
- Augurio Buon 2027 per tutti gli spettatori che seguono il link.

## 1.4.0
- Interfaccia grafica migliorata: sfondo cosmico più ricco, sfera con anello luminoso, titolo con gradiente, pannello vetro e pulsanti di esempio per iniziare la chat.

## 1.3.2
- Pagina migliorata per Google: titolo e descrizione più chiari, indirizzo canonico, dati strutturati e sezione visibile che spiega cos'è ASTRA 6 UI.

## 1.3.1
- Aggiunto Google Analytics con banner di consenso: il tag Google viene caricato solo dopo Accetta; con Rifiuta non viene caricato.
- Aggiunto pulsante Cookie nel footer per rivedere la scelta.

## 1.3.0
- Protezione con password della chat (`ASTRA_PASSWORD` sul server): la pagina resta pubblica e indicizzabile da Google, ma solo chi conosce la password può usare Gemini e consumare la quota.
- Meta description/Open Graph, `robots.txt` e `sitemap.xml` per Google Search Console.

## 1.2.0
- Gemini reale permanente e obbligatoria: rimossa completamente la
  modalità senza modello. Senza `GEMINI_API_KEY` e/o `GEMINI_MODEL`
  la chat risponde 503 con errore chiaro; `/api/status` resta
  raggiungibile per Render/Better Stack e segnala la configurazione
  mancante. Interfaccia e testi aggiornati di conseguenza.

## 1.1.0
- Rendering Markdown sicuro nelle risposte: grassetto, corsivo, titoli,
  elenchi, citazioni, link e blocchi di codice con pulsante "Copia"
  (niente più asterischi visibili; l'HTML viene sempre escapato).
- Header e sfera compatti dopo il primo messaggio e su mobile,
  per dare più spazio alla chat.
- Composer migliorato: textarea auto-espandibile, Invio per inviare,
  Shift+Invio per andare a capo, pulsante disabilitato durante la risposta.
- Indicatore "ASTRA sta pensando…" con sfera pulsante.
- Bolle distinte utente/assistente e scorrimento automatico.
- Errori chiari con pulsante "Riprova" (timeout incluso).
- Stato di connessione reale da `/api/status`: Gemini collegata
  con nome del modello dalla configurazione, o configurazione incompleta.
- Integrazione Gemini lato server tramite `.env`
  (`GEMINI_API_KEY` + `GEMINI_MODEL`).
  Contesto della conversazione inviato al modello, limite anti-abuso,
  header di sicurezza di base.
- Accessibilità: focus visibile, contrasto migliorato, safe-area mobile,
  rispetto di `prefers-reduced-motion`.

## 1.0.0
- Ricostruzione dimostrativa: interfaccia cosmica e risposte demo.
