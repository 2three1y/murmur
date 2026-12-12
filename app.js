"use strict";

(() => {
  const status = document.getElementById("app-status");
  if (status) status.textContent = "Early development";

  const steps = Array.from(document.querySelectorAll("[data-onboarding-step]"));
  const progress = document.getElementById("onboarding-progress");
  const progressText = document.getElementById("step-announcement");
  const backButton = document.getElementById("step-back");
  const nextButton = document.getElementById("step-next");
  const restartButton = document.getElementById("step-restart");
  const feedback = document.getElementById("step-feedback");
  const summary = document.getElementById("onboarding-summary");
  let currentStep = 0;

  function renderStep(moveFocus) {
    steps.forEach((step, index) => {
      step.hidden = index !== currentStep;
    });
    if (progress) progress.setAttribute("aria-valuenow", String(currentStep + 1));
    if (progressText) progressText.textContent = `Step ${currentStep + 1} of ${steps.length}`;
    if (backButton) backButton.hidden = currentStep === 0 || currentStep === steps.length - 1;
    if (nextButton) nextButton.hidden = currentStep === steps.length - 1;
    if (feedback) feedback.textContent = "";
    const heading = steps[currentStep]?.querySelector("h1, h2");
    if (moveFocus && heading) {
      heading.focus();
      heading.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }

  function selectedAnswer(step) {
    return step.querySelector('input[type="radio"]:checked');
  }

  function finish() {
    const interest = document.querySelector('input[name="interest"]:checked');
    const topic = document.querySelector('input[name="topic"]:checked');
    const identity = document.querySelector('input[name="identity"]:checked');
    if (summary) {
      const interestText = interest ? interest.dataset.summary : "";
      const topicText = topic ? topic.dataset.summary : "";
      const identityText = identity ? identity.dataset.summary : "";
      summary.textContent = [interestText, topicText, identityText].filter(Boolean).join(" ");
    }
    currentStep = steps.length - 1;
    renderStep(true);
  }

  if (steps.length && progressText && nextButton) {
    nextButton.addEventListener("click", () => {
      const answer = selectedAnswer(steps[currentStep]);
      if (!answer) {
        if (feedback) feedback.textContent = "I’ll choose one answer before I continue.";
        const firstChoice = steps[currentStep].querySelector('input[type="radio"]');
        if (firstChoice) firstChoice.focus();
        return;
      }
      if (currentStep === steps.length - 2) {
        finish();
        return;
      }
      currentStep += 1;
      renderStep(true);
    });

    backButton?.addEventListener("click", () => {
      if (currentStep > 0 && currentStep < steps.length - 1) {
        currentStep -= 1;
        renderStep(true);
      }
    });

    restartButton?.addEventListener("click", () => {
      document.querySelectorAll('#onboarding input[type="radio"]').forEach((input) => {
        input.checked = false;
      });
      currentStep = 0;
      renderStep(true);
    });

    renderStep(false);
  }

  // News uses the IDs in index.html directly; keep it independent of onboarding and styling classes.
  const newsStatus = document.getElementById("news-status");
  const newsUpdated = document.getElementById("news-updated");
  const newsList = document.getElementById("news-list");
  const cacheKey = "murmur-news-last-good-v1";
  const apiUrl = "https://api.github.com/repos/2three1y/murmur/commits?per_page=8";
  const fallbackUrl = "./news.json";

  function formatTime(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "an earlier check"
      : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
  }

  function setCheckedTime(value) {
    if (newsUpdated) newsUpdated.textContent = `Last checked: ${formatTime(value)}`;
  }

  function cleanItems(items) {
    if (!Array.isArray(items)) return [];
    return items.map((item) => ({
      title: typeof item.title === "string" ? item.title.split("\n")[0].trim().slice(0, 140) : "",
      url: typeof item.url === "string" ? item.url : "",
      date: typeof item.date === "string" ? item.date : ""
    })).filter((item) => item.title && item.url.startsWith("https://github.com/2three1y/murmur/commit/") && Number.isFinite(Date.parse(item.date)));
  }

  function displayNews(items) {
    if (!newsList) return;
    newsList.replaceChildren();
    items.forEach((item) => {
      const row = document.createElement("li");
      const heading = document.createElement("h3");
      const link = document.createElement("a");
      link.href = item.url;
      link.textContent = item.title;
      const separator = document.createTextNode(" — ");
      const date = document.createElement("time");
      date.dateTime = item.date;
      date.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(item.date));
      heading.append(link, separator, date);
      row.append(heading);
      newsList.append(row);
    });
  }

// Browser-local identity and encrypted demo. Network delivery remains disabled until a relay is configured.
(() => {
  const slot = "murmur-identity-x25519-v1";
  function startIdentity() {
    const root = document.querySelector("main") || document.body;
    const section = document.createElement("section");
    section.setAttribute("aria-labelledby", "identity-heading");
    const heading = document.createElement("h2"); heading.id = "identity-heading"; heading.textContent = "My identity";
    const intro = document.createElement("p"); intro.textContent = "I use a browser-generated X25519 identity; no phone number is needed. If you lose this device before exporting your key, you lose this identity.";
    const status = document.createElement("p"); status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite"); status.textContent = "I have not created an identity on this device yet.";
    const fingerprint = document.createElement("p"); fingerprint.textContent = "Public identity fingerprint: not created yet.";
    const pub = document.createElement("textarea"); pub.readOnly = true; pub.rows = 3; pub.setAttribute("aria-label", "Shareable public X25519 identity key"); pub.placeholder = "Your public key will appear here.";
    const exportText = document.createElement("textarea"); exportText.rows = 4; exportText.setAttribute("aria-label", "Private identity key export or import text"); exportText.placeholder = "Export places a labeled key string here; paste one here to import.";
    const button = (label) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; return b; };
    const create = button("Create or restore identity");
    const exportButton = button("Export private identity key");
    const importButton = button("Import identity key");
    const warning = document.createElement("p"); warning.textContent = "Private-key export is plain text, not encrypted. Keep it private. There is no recovery service.";
    const messages = document.createElement("h2"); messages.textContent = "1:1 messages";
    const cryptoNote = document.createElement("p"); cryptoNote.textContent = "Local demo cryptography uses X25519 + AES-256-GCM via browser WebCrypto, not hand-rolled code. MLS (RFC 9420) groups are a future plan only.";
    const relay = document.createElement("p"); relay.id = "relay-status"; relay.setAttribute("role", "status"); relay.setAttribute("aria-live", "polite"); relay.textContent = "Relay NOT configured. I cannot send or receive over a network. This local demo never pretends to send.";
    const body = document.createElement("textarea"); body.rows = 3; body.setAttribute("aria-label", "Local demo message"); body.placeholder = "Write a message for the local-only demo.";
    const demoStatus = document.createElement("p"); demoStatus.setAttribute("role", "status"); demoStatus.setAttribute("aria-live", "polite"); demoStatus.textContent = "No local demo message saved.";
    const encryptButton = button("Encrypt and save local demo only");
    const decryptButton = button("Decrypt local demo");
    [heading,intro,status,fingerprint,pub,create,exportText,exportButton,importButton,warning,messages,cryptoNote,relay,body,encryptButton,decryptButton,demoStatus].forEach(x => section.appendChild(x)); root.appendChild(section);
    const load = () => JSON.parse(localStorage.getItem(slot) || "null");
    const show = async saved => { pub.value = JSON.stringify(saved.publicKey); const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pub.value))); fingerprint.textContent = "Public identity fingerprint: " + Array.from(digest.slice(0,8), b => b.toString(16).padStart(2,"0")).join("").match(/.{1,4}/g).join(" "); };
    const get = async () => { const saved = load(); if (!saved) throw new Error("Create or import an identity first."); const privateKey = await crypto.subtle.importKey("jwk",saved.privateKey,{name:"X25519"},true,["deriveKey"]); return {saved,privateKey}; };
    const enc = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
    const dec = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
    create.addEventListener("click", async () => { try { let saved = load(); if (!saved) { const pair = await crypto.subtle.generateKey({name:"X25519"},true,["deriveKey"]); saved = {privateKey:await crypto.subtle.exportKey("jwk",pair.privateKey),publicKey:await crypto.subtle.exportKey("jwk",pair.publicKey)}; localStorage.setItem(slot,JSON.stringify(saved)); } await show(saved); status.textContent = "I created or restored the identity on this device."; } catch(e) { status.textContent = "I could not create an identity: " + (e.message || "WebCrypto X25519 unavailable."); } });
    exportButton.addEventListener("click", () => { try { const saved = load(); if (!saved) throw new Error("Create an identity first."); exportText.value = "MURMUR X25519 IDENTITY v1\n" + JSON.stringify(saved); status.textContent = "I placed the private-key export in the text field. It is unencrypted; keep it private."; } catch(e) { status.textContent = e.message; } });
    importButton.addEventListener("click", async () => { try { const saved = JSON.parse(exportText.value.replace(/^MURMUR X25519 IDENTITY v1\s*/,"")); await crypto.subtle.importKey("jwk",saved.privateKey,{name:"X25519"},true,["deriveKey"]); await crypto.subtle.importKey("jwk",saved.publicKey,{name:"X25519"},true,[]); localStorage.setItem(slot,JSON.stringify(saved)); await show(saved); status.textContent = "I imported and saved this identity on this device."; } catch(e) { status.textContent = "I could not import that key: " + (e.message || "invalid export."); } });
    encryptButton.addEventListener("click", async () => { try { const {saved,privateKey} = await get(); if (!body.value) throw new Error("Write a message first."); const peer = await crypto.subtle.importKey("jwk",saved.publicKey,{name:"X25519"},false,[]); const key = await crypto.subtle.deriveKey({name:"X25519",public:peer},privateKey,{name:"AES-GCM",length:256},false,["encrypt"]); const iv = crypto.getRandomValues(new Uint8Array(12)); const ciphertext = await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(body.value)); localStorage.setItem("murmur-local-demo-v1",JSON.stringify({iv:enc(iv),ciphertext:enc(ciphertext)})); demoStatus.textContent = "I encrypted and saved this message locally only. It was not sent."; } catch(e) { demoStatus.textContent = "I could not encrypt the local demo: " + (e.message || "WebCrypto error."); } });
    decryptButton.addEventListener("click", async () => { try { const {saved,privateKey} = await get(); const packet = JSON.parse(localStorage.getItem("murmur-local-demo-v1") || "null"); if (!packet) throw new Error("No local demo message is saved."); const peer = await crypto.subtle.importKey("jwk",saved.publicKey,{name:"X25519"},false,[]); const key = await crypto.subtle.deriveKey({name:"X25519",public:peer},privateKey,{name:"AES-GCM",length:256},false,["decrypt"]); const clear = await crypto.subtle.decrypt({name:"AES-GCM",iv:dec(packet.iv)},key,dec(packet.ciphertext)); demoStatus.textContent = "Local demo decrypted (never sent): " + new TextDecoder().decode(clear); } catch(e) { demoStatus.textContent = "I could not decrypt the local demo: " + (e.message || "wrong key or damaged data."); } });
    try { const saved = load(); if (saved) show(saved).then(() => { status.textContent = "I found an identity saved on this device."; }); } catch (_) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",startIdentity,{once:true}); else startIdentity();
})();


  function readCache() {
    try {
      const saved = JSON.parse(localStorage.getItem(cacheKey) || "null");
      return saved && Array.isArray(saved.items) ? { ...saved, items: cleanItems(saved.items) } : null;
    } catch (_) {
      return null;
    }
  }

  function saveCache(items, checkedAt, source) {
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ items, updatedAt: checkedAt, source }));
    } catch (_) {
      // News still works when browser storage is unavailable.
    }
  }

  async function fetchJson(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}`);
        error.status = response.status;
        throw error;
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadNews() {
    if (!newsStatus || !newsUpdated || !newsList) return;
    newsStatus.setAttribute("role", "status");
    newsStatus.setAttribute("aria-live", "polite");
    newsStatus.setAttribute("aria-atomic", "true");
    newsList.setAttribute("aria-label", "Recent Murmur development updates");

    const now = new Date().toISOString();
    const cached = readCache();
    if (cached && cached.items.length) {
      displayNews(cached.items);
      newsStatus.textContent = "I’m showing saved updates while I check for recent activity.";
      setCheckedTime(cached.updatedAt || now);
    } else {
      newsStatus.textContent = "I’m checking GitHub for recent Murmur development updates.";
      setCheckedTime(now);
    }

    let apiProblem = "network";
    try {
      const commits = await fetchJson(apiUrl, 9000);
      if (!Array.isArray(commits)) throw new Error("invalid-response");
      const items = cleanItems(commits.map((commit) => {
        const date = commit.commit?.author?.date || commit.commit?.committer?.date;
        return {
          title: commit.commit?.message || "",
          url: commit.html_url || "",
          date: date || ""
        };
      }));
      if (items.length) {
        displayNews(items);
        saveCache(items, new Date().toISOString(), "GitHub API");
        newsStatus.textContent = `I found ${items.length} recent Murmur development updates.`;
        setCheckedTime(new Date().toISOString());
        return;
      }
      apiProblem = "empty";
    } catch (error) {
      apiProblem = error.status === 403 || error.status === 429 ? "rate-limit" : "network";
    }

    try {
      const data = await fetchJson(fallbackUrl, 7000);
      const items = cleanItems(data.items);
      if (items.length) {
        displayNews(items);
        const checkedAt = new Date().toISOString();
        saveCache(items, checkedAt, "repository news.json");
        newsStatus.textContent = apiProblem === "empty"
          ? "I couldn’t find recent API updates, so I’m showing the repository’s saved news."
          : "I couldn’t refresh GitHub, so I’m showing the repository’s saved news.";
        setCheckedTime(checkedAt);
        return;
      }
      if (apiProblem === "empty") {
        displayNews([]);
        const checkedAt = new Date().toISOString();
        saveCache([], checkedAt, "empty feed");
        newsStatus.textContent = "I couldn’t find recent updates; the API and saved news are both empty.";
        setCheckedTime(checkedAt);
        return;
      }
    } catch (_) {
      // Use the last successful saved response below.
    }

    if (cached) {
      displayNews(cached.items);
      newsStatus.textContent = apiProblem === "rate-limit"
        ? "GitHub is limiting requests; I’m showing the last updates I saved."
        : "I couldn’t reach GitHub or the saved feed; I’m showing the last updates I saved.";
      setCheckedTime(new Date().toISOString());
    } else {
      displayNews([]);
      newsStatus.textContent = apiProblem === "rate-limit"
        ? "GitHub is limiting requests, and I couldn’t load saved news."
        : "I couldn’t load recent updates or the saved news file.";
      setCheckedTime(new Date().toISOString());
    }
  }

  loadNews().catch(() => {
    if (newsStatus) newsStatus.textContent = "I couldn’t load recent updates; please try again later.";
    if (newsUpdated) setCheckedTime(new Date().toISOString());
  });

  // Preserve the existing PWA registration and update check.
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js")
        .then((registration) => registration.update())
        .catch(() => {});
    }, { once: true });
  }
})();
