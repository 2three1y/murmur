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

  const newsSection = document.getElementById("news");
  const newsStatus = newsSection?.querySelector(".lc-step-copy");
  const newsList = newsSection?.querySelector("ul");
  const newsCacheKey = "murmur-news-last-good-v1";
  const newsUrl = "https://api.github.com/repos/2three1y/murmur/commits?per_page=8";

  function displayNews(items) {
    if (!newsList) return;
    newsList.replaceChildren();
    items.forEach((item) => {
      const row = document.createElement("li");
      row.className = "security-note";
      const heading = document.createElement("h3");
      const link = document.createElement("a");
      link.href = item.url;
      link.textContent = item.title;
      heading.append(link);
      const date = document.createElement("time");
      date.dateTime = item.date;
      date.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(item.date));
      row.append(heading, date);
      newsList.append(row);
    });
  }

  function readableTime(value) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  }

  if (newsStatus && newsList) {
    newsStatus.id = "news-status";
    newsStatus.setAttribute("role", "status");
    newsStatus.setAttribute("aria-live", "polite");
    newsStatus.setAttribute("aria-atomic", "true");
    newsList.id = "news-list";
    newsList.setAttribute("aria-label", "Recent Murmur development updates");
    newsList.replaceChildren();

    (async () => {
      const checkedAt = new Date().toISOString();
      try {
        const response = await fetch(newsUrl, { cache: "no-store" });
        if (response.status === 403 || response.status === 429) throw new Error("rate-limit");
        if (!response.ok) throw new Error("unavailable");
        const commits = await response.json();
        if (!Array.isArray(commits)) throw new Error("invalid-response");
        const items = commits.map((commit) => {
          const date = commit.commit?.author?.date || commit.commit?.committer?.date;
          return {
            title: (commit.commit?.message || "Murmur development update").split("\n")[0].slice(0, 140),
            url: commit.html_url,
            date
          };
        }).filter((item) => item.title && item.date && item.url && item.url.startsWith("https://github.com/2three1y/murmur/commit/") && Number.isFinite(Date.parse(item.date)));
        displayNews(items);
        try { localStorage.setItem(newsCacheKey, JSON.stringify({ items, updatedAt: checkedAt })); } catch (_) {}
        newsStatus.textContent = items.length
          ? `I found ${items.length} recent Murmur development updates. Last updated ${readableTime(checkedAt)}.`
          : `I couldn’t find recent Murmur development activity. Last checked ${readableTime(checkedAt)}.`;
      } catch (error) {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(newsCacheKey) || "null"); } catch (_) {}
        if (saved && Array.isArray(saved.items) && saved.items.length) {
          displayNews(saved.items);
          const savedTime = saved.updatedAt ? readableTime(saved.updatedAt) : "an earlier visit";
          newsStatus.textContent = `I couldn’t refresh the project feed, so I’m showing saved updates from ${savedTime}. Last checked ${readableTime(checkedAt)}.`;
        } else if (saved && Array.isArray(saved.items) && saved.items.length === 0) {
          displayNews([]);
          newsStatus.textContent = `I couldn’t refresh the project feed. I found no updates on my last check. Last checked ${readableTime(checkedAt)}.`;
        } else {
          displayNews([]);
          newsStatus.textContent = error.message === "rate-limit"
            ? `GitHub is limiting requests. I have no saved updates to show. Last checked ${readableTime(checkedAt)}.`
            : `I couldn’t load the project feed and I have no saved updates yet. Last checked ${readableTime(checkedAt)}.`;
        }
      }
    })();
  }

  // The index loads this script; ask the registration to check for a fresh worker.
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js")
        .then((registration) => registration.update())
        .catch(() => {});
    }, { once: true });
  }
})();
