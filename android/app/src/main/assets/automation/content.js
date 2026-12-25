// Carries out one automation step at a time, sent by the app. Runs isolated from the page's own scripts.
const port = browser.runtime.connectNative("aegis");

function selectorFor(el) {
  if (el.id) return "#" + CSS.escape(el.id);
  const parts = [];
  while (el && el !== document.documentElement) {
    const same = [...el.parentElement.children].filter((c) => c.tagName === el.tagName);
    parts.unshift(el.tagName.toLowerCase() + (same.length > 1 ? `:nth-of-type(${same.indexOf(el) + 1})` : ""));
    el = el.parentElement;
    if (el && el.id) { parts.unshift("#" + CSS.escape(el.id)); break; }
  }
  return parts.join(" > ");
}

function pick() {
  const listener = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    document.removeEventListener("click", listener, true);
    port.postMessage({ picked: selectorFor(event.target) });
  };
  document.addEventListener("click", listener, true);
}

function run(step) {
  if (step.command === "scroll") {
    window.scrollBy({ top: Number(step.arg), behavior: "smooth" });
    return "ok";
  }
  if (step.command === "has") {
    return document.body.innerText.toLowerCase().includes(step.arg.toLowerCase()) ? "ok" : "no";
  }
  const el = document.querySelector(step.arg);
  if (!el) return "element not found";
  if (step.command === "click") {
    el.scrollIntoView({ block: "center" });
    el.click();
  } else if (step.command === "type") {
    if (!("value" in el)) return "not a text field";
    el.focus();
    el.value = step.text;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  } else if (step.command === "read") {
    return "ok:" + (el.innerText || el.value || "").slice(0, 200);
  }
  return "ok";
}

port.onMessage.addListener((message) => {
  if (message.command === "pick") return pick();
  let result;
  try { result = run(message); } catch (error) { result = String(error.message); }
  port.postMessage({ id: message.id, result });
});
