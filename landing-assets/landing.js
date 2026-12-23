// The countdown, the language switch, and the hand-over to the app once it is open.
// Nothing is stored and nothing is sent anywhere: the only request asks this same address
// whether it still serves this page.

const TEXT = {
  en: {
    title: "Svalbard Watch opens 5 January 2027",
    lead: "Live weather observations, forecasts and avalanche warnings for Svalbard, on one map.",
    days: ["day", "days"],
    hours: ["hour", "hours"],
    minutes: ["minute", "minutes"],
    seconds: ["second", "seconds"],
    date: "Opens Tuesday 5 January 2027 at 09:00, Svalbard time",
    opening: "Opening any minute now. This page will switch to the map by itself.",
    demo: "Need the map today?",
    demoLink: "Use the proof of concept version",
    credit:
      "Hosted by UNIS, the University Centre in Svalbard. Developed by a community of volunteers.",
    issues: "Report a problem",
  },
  nb: {
    title: "Svalbard Watch åpner 5. januar 2027",
    lead: "Værobservasjoner i sanntid, prognoser og skredvarsler for Svalbard, samlet på ett kart.",
    days: ["dag", "dager"],
    hours: ["time", "timer"],
    minutes: ["minutt", "minutter"],
    seconds: ["sekund", "sekunder"],
    date: "Åpner tirsdag 5. januar 2027 kl. 09.00, Svalbard-tid",
    opening: "Åpner hvert øyeblikk. Denne siden bytter til kartet av seg selv.",
    demo: "Trenger du kartet i dag?",
    demoLink: "Bruk proof of concept-versjonen",
    credit:
      "Driftes av UNIS, Universitetssenteret på Svalbard. Utviklet av et fellesskap av frivillige.",
    issues: "Meld fra om en feil",
  },
};

const CHECK_EVERY = 30_000;
const launch = Date.parse(document.querySelector("time").dateTime);
const countdown = document.querySelector(".countdown");
const opening = document.querySelector(".opening");
const buttons = document.querySelectorAll("[data-lang]");

let language = "en";
let open = false;

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function render() {
  const left = Math.max(0, Math.ceil((launch - Date.now()) / 1000));
  const values = {
    days: Math.floor(left / 86_400),
    hours: Math.floor(left / 3600) % 24,
    minutes: Math.floor(left / 60) % 60,
    seconds: left % 60,
  };
  for (const [unit, value] of Object.entries(values)) {
    setText(countdown.querySelector(`[data-unit=${unit}]`), String(value).padStart(2, "0"));
    const [one, many] = TEXT[language][unit];
    setText(countdown.querySelector(`[data-text=${unit}]`), value === 1 ? one : many);
  }

  countdown.hidden = left === 0;
  document.body.classList.toggle("is-opening", left === 0);
  setText(opening, left === 0 ? TEXT[language].opening : "");
  if (left === 0 && !open) {
    open = true;
    waitForApp();
  }
}

function tick() {
  render();
  // Just after the next full second, so no second is skipped or shown twice.
  if (!open) setTimeout(tick, ((launch - Date.now()) % 1000) + 5);
}

/** After the countdown: reload once this address serves the app instead of this page. */
async function waitForApp() {
  try {
    const response = await fetch(location.pathname, { cache: "no-store" });
    if (response.ok && !(await response.text()).includes('name="swi-landing"')) {
      location.reload();
      return;
    }
  } catch {
    // Offline, or the server is restarting: try again.
  }
  // Spread out, so that all the waiting visitors do not ask at the same moment.
  setTimeout(waitForApp, CHECK_EVERY * (0.75 + Math.random() / 2));
}

function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.title = TEXT[next].title;
  for (const element of document.querySelectorAll("[data-text]")) {
    const text = TEXT[next][element.dataset.text];
    if (typeof text === "string") setText(element, text);
  }
  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.dataset.lang === next));
  }
}

for (const button of buttons) {
  button.addEventListener("click", () => {
    setLanguage(button.dataset.lang);
    render();
  });
}

const preferred = navigator.languages.find((code) => /^(en|nb|nn|no)\b/i.test(code)) ?? "en";
setLanguage(/^en/i.test(preferred) ? "en" : "nb");
document.querySelector(".languages").hidden = false;
tick();
