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

  // The index loads this script; ask the registration to check for a fresh worker.
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js")
        .then((registration) => registration.update())
        .catch(() => {});
    }, { once: true });
  }
})();
