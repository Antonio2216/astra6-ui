const express = require("express");
const fs = require("fs");
const crypto = require("crypto");
const path = require("path");

// Caricamento minimale di .env (solo lato server, nessuna dipendenza extra).
// Le variabili già presenti nell'ambiente hanno la precedenza.
(function loadDotEnv() {
  const envPath = path.join(__dirname, ".env");
  let raw;
  try {
    raw = fs.readFileSync(envPath, "utf8");
  } catch {
    return; // .env locale facoltativo: su Render le variabili arrivano dalla Dashboard.
  }
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || line.trimStart().startsWith("#")) continue;
    const [, key, rawValue] = match;
    if (process.env[key] !== undefined) continue;
    process.env[key] = rawValue.replace(/^(['"])(.*)\1$/, "$2");
  }
})();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const VERSION = "2.1.1";

// Integrazione Gemini reale e obbligatoria: la chiave resta SOLO sul server.
// Senza GEMINI_API_KEY e GEMINI_MODEL la chat risponde con errore 503:
// ASTRA non inventa mai risposte senza il modello.
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || "").trim();
const GEMINI_BASE_URL = (process.env.GEMINI_API_BASE_URL ||
  "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "");
const geminiConfigured = Boolean(GEMINI_API_KEY && GEMINI_MODEL);

// Collegamento facoltativo a Groq: chiave SOLO sul server (variabile
// GROQ_API_KEY su Render), mai nella pagina o su GitHub. Groq offre un
// piano gratuito con limiti giornalieri; il modello predefinito è GPT-OSS,
// chiamato con il suo vero nome e non presentato come ChatGPT.
const GROQ_API_KEY = (process.env.GROQ_API_KEY || "").trim();
const GROQ_MODEL = (process.env.GROQ_MODEL || "openai/gpt-oss-120b").trim();
const GROQ_BASE_URL = (process.env.GROQ_API_BASE_URL ||
  "https://api.groq.com/openai/v1").replace(/\/+$/, "");
const groqConfigured = Boolean(GROQ_API_KEY && GROQ_MODEL);
const SYSTEM_PROMPT = "Sei ASTRA, un assistente AI. Rispondi in italiano salvo diversa richiesta, in modo chiaro e utile. Puoi usare Markdown leggero (grassetto, elenchi, titoli e blocchi di codice). Se l'utente usa la sfera di cristallo o chiede di astrologia, oroscopo o chiaroveggenza, rispondi con stile magico e simbolico, con un messaggio chiaro, un simbolo e un consiglio pratico, dichiarando con gentilezza che è intrattenimento e riflessione, non una vera previsione del futuro e non una base per decisioni mediche, legali o finanziarie.";
const STYLE_PROMPTS = {
  normale: "Stile normale: risposta equilibrata, chiara e completa senza essere troppo lunga.",
  breve: "Stile breve: rispondi in modo molto semplice e corto, massimo 5 righe salvo richiesta diversa.",
  creativa: "Stile creativo: usa immagini cosmiche, idee originali e un tono ispirato, restando chiaro e utile.",
  astrologia: "Stile astrologia simbolica: includi un simbolo, un consiglio pratico e un piccolo esercizio di intuizione. Ricorda che è intrattenimento e riflessione, non una vera previsione."
};
const STYLE_SETTINGS = {
  normale: { temperature: 0.7, maxTokens: 1400 },
  breve: { temperature: 0.4, maxTokens: 500 },
  creativa: { temperature: 1.0, maxTokens: 1600 },
  astrologia: { temperature: 0.9, maxTokens: 1400 }
};
function cleanStyle(style) {
  return Object.prototype.hasOwnProperty.call(STYLE_PROMPTS, style) ? style : "normale";
}
function systemPromptFor(style) {
  return SYSTEM_PROMPT + " " + STYLE_PROMPTS[cleanStyle(style)];
}

// Protezione password della chat: la pagina resta pubblica (Google può
// indicizzarla), ma solo chi conosce ASTRA_PASSWORD può usare Gemini e
// consumare la quota. La password resta SOLO sul server (variabile
// d'ambiente su Render), mai nel codice o su GitHub.
const ASTRA_PASSWORD = process.env.ASTRA_PASSWORD || "";
const passwordProtected = Boolean(ASTRA_PASSWORD);
function passwordOk(candidate) {
  if (!passwordProtected) return true;
  if (typeof candidate !== "string" || !candidate) return false;
  const a = crypto.createHash("sha256").update(candidate).digest();
  const b = crypto.createHash("sha256").update(ASTRA_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
  });
  next();
});
app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.join(__dirname, "public"), { maxAge: "1h" }));

// Limite semplice per proteggere la quota API se il server è esposto in LAN.
const RATE_LIMIT = 30; // richieste al minuto per indirizzo IP
const rateBuckets = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const bucket = (rateBuckets.get(ip) || []).filter((t) => now - t < 60_000);
  bucket.push(now);
  rateBuckets.set(ip, bucket);
  return bucket.length > RATE_LIMIT;
}

app.get("/api/status", (_req, res) => {
  res.json({
    name: "ASTRA 6 UI",
    status: geminiConfigured ? "online" : "configuration_required",
    version: VERSION,
    mode: "gemini",
    // Il nome del modello viene dalla configurazione, mai inventato nel codice.
    model: geminiConfigured ? GEMINI_MODEL : null,
    geminiConfigured,
    // Segnala una configurazione a metà (chiave senza modello o viceversa)
    // senza esporre alcun valore segreto.
    geminiPartiallyConfigured: Boolean(GEMINI_API_KEY) !== Boolean(GEMINI_MODEL),
    passwordProtected,
    groqConfigured,
    groqModel: groqConfigured ? GROQ_MODEL : null,
  });
});

function cleanHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-20)
    .filter(
      (item) =>
        item &&
        (item.role === "user" || item.role === "model") &&
        typeof item.text === "string" &&
        item.text.trim()
    )
    .map((item) => ({ role: item.role, text: item.text.trim().slice(0, 8000) }));
}

async function askGemini(message, history, style = "normale") {
  const contents = [
    ...history.map((item) => ({ role: item.role, parts: [{ text: item.text }] })),
    { role: "user", parts: [{ text: message }] },
  ];
  const response = await fetch(
    `${GEMINI_BASE_URL}/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPromptFor(style) }],
        },
        contents,
        generationConfig: {
          temperature: STYLE_SETTINGS[cleanStyle(style)].temperature,
          maxOutputTokens: STYLE_SETTINGS[cleanStyle(style)].maxTokens,
        },
      }),
      signal: AbortSignal.timeout(55_000),
    }
  );

  if (!response.ok) {
    // Non inoltrare mai al browser il corpo dell'errore upstream.
    console.error(`Gemini ha risposto con stato HTTP ${response.status}`);
    const error = new Error("gemini_http_error");
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  const reply = (data?.candidates?.[0]?.content?.parts || [])
    .map((part) => part.text || "")
    .join("")
    .trim();
  if (!reply) throw new Error("gemini_empty_reply");
  return reply;
}

async function askGroq(message, history, style = "normale") {
  const messages = [
    { role: "system", content: systemPromptFor(style) },
    ...history.map((item) => ({
      role: item.role === "model" ? "assistant" : "user",
      content: item.text,
    })),
    { role: "user", content: message },
  ];
  const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      temperature: STYLE_SETTINGS[cleanStyle(style)].temperature,
      max_tokens: STYLE_SETTINGS[cleanStyle(style)].maxTokens,
    }),
    signal: AbortSignal.timeout(55_000),
  });
  if (!response.ok) {
    console.error(`Groq ha risposto con stato HTTP ${response.status}`);
    const error = new Error("groq_http_error");
    error.status = response.status;
    throw error;
  }
  const data = await response.json();
  const reply = (data?.choices?.[0]?.message?.content || "").trim();
  if (!reply) throw new Error("groq_empty_reply");
  return reply;
}

// Verifica password per sbloccare la chat nel browser (tentativi limitati).
const unlockBuckets = new Map();
app.post("/api/unlock", (req, res) => {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const bucket = (unlockBuckets.get(ip) || []).filter((t) => now - t < 60_000);
  bucket.push(now);
  unlockBuckets.set(ip, bucket);
  if (bucket.length > 10) {
    return res.status(429).json({ error: "Troppi tentativi. Aspetta un minuto e riprova." });
  }
  if (!passwordProtected) return res.json({ ok: true, passwordProtected: false });
  if (!passwordOk(req.body?.password)) {
    return res.status(401).json({ error: "Password non corretta." });
  }
  res.json({ ok: true, passwordProtected: true });
});

app.post("/api/chat", async (req, res) => {
  if (!passwordOk(req.get("x-astra-password"))) {
    return res.status(401).json({ error: "Password richiesta: sblocca ASTRA per chattare.", passwordRequired: true });
  }
  const message = String(req.body?.message || "").trim();
  if (!message) {
    return res.status(400).json({ error: "Scrivi prima un messaggio." });
  }
  if (message.length > 8000) {
    return res.status(400).json({ error: "Messaggio troppo lungo (massimo 8000 caratteri)." });
  }
  if (rateLimited(req.ip || "unknown")) {
    return res.status(429).json({ error: "Troppe richieste ravvicinate. Aspetta un minuto e riprova." });
  }

  const requestedProvider = ["gemini", "groq", "auto"].includes(req.body?.provider)
    ? req.body.provider
    : "gemini";
  const style = cleanStyle(req.body?.style);
  const providerOrder = requestedProvider === "auto"
    ? (style === "breve" ? ["groq", "gemini"] : ["gemini", "groq"])
    : [requestedProvider];
  const configured = { gemini: geminiConfigured, groq: groqConfigured };
  const availableProviders = providerOrder.filter((provider) => configured[provider]);
  if (!availableProviders.length) {
    return res.status(503).json({
      error: requestedProvider === "groq"
        ? "Groq non è ancora collegata: imposta GROQ_API_KEY nelle variabili d'ambiente di Render. Intanto puoi usare Gemini."
        : "Gemini non è configurata sul server: imposta GEMINI_API_KEY e GEMINI_MODEL nelle variabili d'ambiente di Render, poi riavvia il servizio.",
    });
  }

  const history = cleanHistory(req.body?.history);
  let lastError = null;
  for (const provider of availableProviders) {
    const providerName = provider === "groq" ? "Groq" : "Gemini";
    try {
      const reply = provider === "groq"
        ? await askGroq(message, history, style)
        : await askGemini(message, history, style);
      return res.json({
        mode: provider,
        requestedProvider,
        style,
        fallback: provider !== providerOrder[0],
        model: provider === "groq" ? GROQ_MODEL : GEMINI_MODEL,
        reply,
      });
    } catch (error) {
      lastError = error;
      console.error(`Errore chiamata ${providerName}:`, error.name || "errore sconosciuto");
      // In modalità Auto, se la prima AI non risponde, ASTRA prova l'altra.
      if (requestedProvider !== "auto") break;
    }
  }
  const providerName = availableProviders[0] === "groq" ? "Groq" : "Gemini";
  const timedOut = lastError && (lastError.name === "TimeoutError" || lastError.name === "AbortError");
  return res.status(timedOut ? 504 : 502).json({
    error: timedOut
      ? `${providerName} sta impiegando troppo tempo a rispondere.`
      : `${providerName} non ha risposto correttamente. Controlla chiave, modello, limite gratuito e connessione, poi riprova.`,
  });
});

// Errori JSON malformati ecc.: risposta pulita, niente stack trace al browser.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({ error: "Richiesta non valida." });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`ASTRA 6 UI ${VERSION} su http://${HOST}:${PORT} (${geminiConfigured ? `Gemini reale: ${GEMINI_MODEL}` : "ATTENZIONE: Gemini non configurata (mancano GEMINI_API_KEY e/o GEMINI_MODEL)"})`);
  });
}

module.exports = app;
