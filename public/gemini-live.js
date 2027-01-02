"use strict";

/* Gemini Live reale in ASTRA.
   La chiave Gemini resta sul server: il browser riceve solo un token
   temporaneo, valido per una sessione Live, dopo lo sblocco con password. */
(() => {
  const startButton = document.getElementById("gemini-live-start");
  const stopButton = document.getElementById("gemini-live-stop");
  const audioButton = document.getElementById("gemini-live-audio");
  const volumeInput = document.getElementById("gemini-live-volume");
  const volumeValue = document.getElementById("gemini-live-volume-value");
  const statusEl = document.getElementById("gemini-live-status");
  const transcriptEl = document.getElementById("gemini-live-transcript");
  if (!startButton || !stopButton || !audioButton || !volumeInput || !statusEl) return;

  let socket = null;
  let mediaStream = null;
  let captureContext = null;
  let captureSource = null;
  let captureProcessor = null;
  let captureSink = null;
  let playbackContext = null;
  let playbackGain = null;
  let nextPlaybackTime = 0;
  const playbackSources = new Set();
  let setupReady = false;
  let connecting = false;
  let stopping = false;
  let audioEnabled = true;
  let volumePercent = 100;
  let pendingAudio = [];
  let pcmBuffer = [];
  let inputTranscript = "";
  let outputTranscript = "";
  let sessionTimer = null;
  let passwordProtected = true;

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function setButtons() {
    const active = connecting || Boolean(socket);
    startButton.disabled = active;
    stopButton.disabled = !active;
    startButton.textContent = connecting ? "🎙️ Collegamento…" : "🎙️ Avvia Gemini Live";
    audioButton.setAttribute("aria-pressed", String(audioEnabled));
    audioButton.textContent = audioEnabled ? "🔊 Audio attivo" : "🔇 Attiva audio";
  }

  function applyVolume() {
    volumePercent = Math.max(0, Math.min(100, Number(volumeInput.value) || 0));
    volumeInput.value = String(volumePercent);
    volumeValue.textContent = volumePercent + "%";
    if (playbackGain && playbackContext) {
      const value = audioEnabled ? volumePercent / 100 : 0;
      playbackGain.gain.setTargetAtTime(value, playbackContext.currentTime, 0.02);
    }
  }

  function mergeTranscript(current, incoming) {
    const text = String(incoming || "");
    if (!text) return current;
    if (!current || text.startsWith(current)) return text;
    if (current.endsWith(text)) return current;
    return current + text;
  }

  function showTranscript() {
    const lines = [];
    if (inputTranscript.trim()) lines.push("Tu: " + inputTranscript.trim());
    if (outputTranscript.trim()) lines.push("Gemini: " + outputTranscript.trim());
    transcriptEl.textContent = lines.join("\n");
    transcriptEl.hidden = lines.length === 0;
  }

  function bytesToBase64(bytes) {
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function sendAudioChunk(base64) {
    if (!setupReady || !socket || socket.readyState !== WebSocket.OPEN) {
      pendingAudio.push(base64);
      if (pendingAudio.length > 50) pendingAudio.shift(); // massimo circa 5 secondi
      return;
    }
    socket.send(JSON.stringify({
      realtimeInput: {
        audio: { data: base64, mimeType: "audio/pcm;rate=16000" },
      },
    }));
  }

  function flushPcmBuffer(force = false) {
    const samplesPerChunk = 1600; // 100 ms a 16 kHz
    while (pcmBuffer.length >= samplesPerChunk || (force && pcmBuffer.length)) {
      const chunk = pcmBuffer.splice(0, Math.min(samplesPerChunk, pcmBuffer.length));
      const pcm = new Int16Array(chunk.length);
      for (let i = 0; i < chunk.length; i += 1) {
        const sample = Math.max(-1, Math.min(1, chunk[i]));
        pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      }
      sendAudioChunk(bytesToBase64(new Uint8Array(pcm.buffer)));
    }
  }

  function resampleTo16k(input, inputRate) {
    if (inputRate === 16000) return Array.from(input);
    const ratio = inputRate / 16000;
    const outputLength = Math.floor(input.length / ratio);
    const output = new Array(outputLength);
    for (let i = 0; i < outputLength; i += 1) {
      const position = i * ratio;
      const index = Math.floor(position);
      const fraction = position - index;
      const first = input[index] || 0;
      const second = input[index + 1] || first;
      output[i] = first + (second - first) * fraction;
    }
    return output;
  }

  async function startCapture() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Questo browser non consente l'uso del microfono. Apri ASTRA con Chrome.");
    }
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Audio non supportato da questo browser.");
    captureContext = new AudioContextClass({ sampleRate: 16000 });
    await captureContext.resume();
    captureSource = captureContext.createMediaStreamSource(mediaStream);
    captureProcessor = captureContext.createScriptProcessor(4096, 1, 1);
    captureSink = captureContext.createGain();
    captureSink.gain.value = 0;
    captureProcessor.onaudioprocess = (event) => {
      if (stopping) return;
      const input = event.inputBuffer.getChannelData(0);
      pcmBuffer.push(...resampleTo16k(input, captureContext.sampleRate));
      flushPcmBuffer(false);
    };
    captureSource.connect(captureProcessor);
    captureProcessor.connect(captureSink);
    captureSink.connect(captureContext.destination);
  }

  async function ensurePlayback() {
    if (!playbackContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error("Audio non supportato da questo browser.");
      playbackContext = new AudioContextClass({ sampleRate: 24000 });
      playbackGain = playbackContext.createGain();
      playbackGain.connect(playbackContext.destination);
    }
    await playbackContext.resume();
    applyVolume();
  }

  function stopPlayback() {
    for (const source of playbackSources) {
      try { source.stop(); } catch {}
    }
    playbackSources.clear();
    nextPlaybackTime = playbackContext ? playbackContext.currentTime : 0;
  }

  function playPcm(base64) {
    if (!playbackContext || !playbackGain || !base64) return;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const usableLength = bytes.length - (bytes.length % 2);
    const pcm = new Int16Array(bytes.buffer, 0, usableLength / 2);
    const buffer = playbackContext.createBuffer(1, pcm.length, 24000);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i += 1) channel[i] = pcm[i] / 32768;
    const source = playbackContext.createBufferSource();
    source.buffer = buffer;
    source.connect(playbackGain);
    const startAt = Math.max(playbackContext.currentTime + 0.03, nextPlaybackTime);
    source.start(startAt);
    nextPlaybackTime = startAt + buffer.duration;
    playbackSources.add(source);
    source.onended = () => playbackSources.delete(source);
  }

  function cleanupCapture() {
    if (captureProcessor) captureProcessor.onaudioprocess = null;
    try { captureSource?.disconnect(); } catch {}
    try { captureProcessor?.disconnect(); } catch {}
    try { captureSink?.disconnect(); } catch {}
    if (mediaStream) mediaStream.getTracks().forEach((track) => track.stop());
    if (captureContext) captureContext.close().catch(() => {});
    mediaStream = null;
    captureContext = null;
    captureSource = null;
    captureProcessor = null;
    captureSink = null;
    pcmBuffer = [];
    pendingAudio = [];
  }

  function stopLive(message) {
    stopping = true;
    setupReady = false;
    connecting = false;
    if (sessionTimer) clearTimeout(sessionTimer);
    sessionTimer = null;
    cleanupCapture();
    stopPlayback();
    if (socket) {
      const current = socket;
      socket = null;
      try { current.close(1000, "Sessione terminata"); } catch {}
    }
    setButtons();
    if (message) setStatus(message);
    stopping = false;
  }

  async function refreshStatus() {
    try {
      const response = await fetch("/api/status");
      const data = await response.json();
      passwordProtected = Boolean(data.passwordProtected);
      if (data.geminiLiveConfigured) {
        setStatus("Gemini Live pronta" + (data.geminiLiveModel ? " · " + data.geminiLiveModel : "") + ". Sblocca ASTRA, poi tocca Avvia e parla in italiano.");
      } else {
        setStatus("Gemini Live non configurata sul server.");
      }
    } catch {
      setStatus("Server non raggiungibile: ricarica la pagina tra poco.");
    }
  }

  async function startLive() {
    if (connecting || socket) return;
    const password = sessionStorage.getItem("astra-password") || "";
    if (passwordProtected && !password) {
      setStatus("Prima sblocca ASTRA con la password, poi avvia Gemini Live.");
      document.getElementById("lock-password")?.focus();
      return;
    }

    connecting = true;
    stopping = false;
    setupReady = false;
    inputTranscript = "";
    outputTranscript = "";
    showTranscript();
    setButtons();
    setStatus("Chiedo il permesso del microfono…");

    try {
      await ensurePlayback();
      await startCapture();
      setStatus("Collego Gemini Live in modo sicuro…");
      const response = await fetch("/api/live-token", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-astra-password": password },
        body: "{}",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.token || !data.setup) {
        if (data.passwordRequired) {
          sessionStorage.removeItem("astra-password");
          document.getElementById("lock-form").hidden = false;
        }
        throw new Error(data.error || "Gemini Live non disponibile in questo momento.");
      }

      const url = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=" + encodeURIComponent(data.token);
      socket = new WebSocket(url);
      setButtons();

      socket.onopen = () => {
        socket.send(JSON.stringify({ setup: data.setup }));
        setStatus("Connessione aperta: preparo la voce di Gemini…");
      };

      socket.onmessage = async (event) => {
        let raw = event.data;
        if (raw instanceof Blob) raw = await raw.text();
        else if (raw instanceof ArrayBuffer) raw = new TextDecoder().decode(raw);
        let message;
        try { message = JSON.parse(raw); } catch { return; }

        if (message.setupComplete) {
          setupReady = true;
          connecting = false;
          setButtons();
          const queued = pendingAudio;
          pendingAudio = [];
          queued.forEach(sendAudioChunk);
          setStatus("🎙️ Gemini Live attiva: parla in italiano. Tocca Termina Live per chiudere.");
          sessionTimer = setTimeout(() => {
            stopLive("Gemini Live chiusa dopo 10 minuti per proteggere la quota. Puoi riavviarla quando vuoi.");
          }, 10 * 60 * 1000);
          return;
        }

        if (message.goAway) {
          stopLive("Gemini Live ha chiuso la sessione. Tocca Avvia per ricominciare.");
          return;
        }

        const content = message.serverContent || {};
        if (content.inputTranscription?.text) {
          inputTranscript = mergeTranscript(inputTranscript, content.inputTranscription.text);
          showTranscript();
        }
        if (content.outputTranscription?.text) {
          outputTranscript = mergeTranscript(outputTranscript, content.outputTranscription.text);
          showTranscript();
        }
        const parts = content.modelTurn?.parts || [];
        for (const part of parts) {
          if (part.inlineData?.data) playPcm(part.inlineData.data);
        }
        if (content.interrupted) stopPlayback();
        if (content.turnComplete) {
          setStatus("🎙️ Gemini Live attiva: puoi continuare a parlare.");
          inputTranscript = "";
          outputTranscript = "";
        }
      };

      socket.onerror = () => {
        if (!stopping) setStatus("Errore di collegamento a Gemini Live. Controlla internet, quota e modello, poi riprova.");
      };
      socket.onclose = (event) => {
        const wasReady = setupReady;
        socket = null;
        setupReady = false;
        connecting = false;
        cleanupCapture();
        stopPlayback();
        setButtons();
        if (!stopping) {
          setStatus(wasReady
            ? "Gemini Live terminata. Tocca Avvia per una nuova conversazione."
            : "Gemini Live non si è collegata" + (event.code ? " (codice " + event.code + ")" : "") + ". Controlla quota/modello e riprova.");
        }
      };
    } catch (error) {
      const denied = error?.name === "NotAllowedError" || error?.name === "SecurityError";
      stopLive(denied
        ? "Microfono non autorizzato. Tocca il lucchetto nella barra di Chrome, consenti il microfono e riprova."
        : (error?.message || "Gemini Live non disponibile in questo momento."));
    }
  }

  startButton.addEventListener("click", startLive);
  stopButton.addEventListener("click", () => stopLive("Gemini Live terminata."));
  audioButton.addEventListener("click", async () => {
    audioEnabled = !audioEnabled;
    if (audioEnabled) {
      try { await ensurePlayback(); } catch {}
    }
    applyVolume();
    setButtons();
    setStatus(audioEnabled
      ? "🔊 Audio Gemini attivo al " + volumePercent + "%."
      : "🔇 Audio Gemini spento. La trascrizione resta visibile.");
  });
  volumeInput.addEventListener("input", applyVolume);
  window.addEventListener("beforeunload", () => stopLive(""));

  applyVolume();
  setButtons();
  refreshStatus();
})();
