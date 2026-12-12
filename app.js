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
