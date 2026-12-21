// Shared by the shelf and the topic page: the error dialog, the toasts, the clock-driven progress
// of a long LLM call, and leaving animations (CSS .is-leaving), so nothing just blinks out.
window.feedback = (() => {
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  // plays the element's .is-leaving animation, then runs `then` (removal by default)
  const leave = (node, then = () => node.remove()) => {
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      node.classList.remove("is-leaving");
      then();
    };
    node.classList.add("is-leaving");
    if (getComputedStyle(node).animationName === "none") return end(); // reduced motion
    node.addEventListener("animationend", (e) => e.target === node && end());
    setTimeout(end, 1000); // backstop: an animation that never ran
  };

  // An LLM call reports no progress, so progress follows the clock: `from` at the start,
  // 90% at the expected time, then it creeps towards 97% and waits.
  const progress = (t, expected, from = 0) => t <= expected
    ? from + (0.9 - from) * (t / expected)
    : 0.9 + 0.07 * (1 - Math.exp(-(t - expected) / 45));

  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  // FastAPI errors are JSON {detail}; the Gemini handler and crashes are HTML or text
  const serverText = (body) => {
    try {
      const detail = JSON.parse(body).detail;
      return typeof detail === "string" ? detail : "Confira os campos e tente de novo.";
    } catch {
      return new DOMParser().parseFromString(body, "text/html").body.textContent.trim();
    }
  };

  const showError = (dialog, title, body) => {
    dialog.querySelector("h2").textContent = title;
    dialog.querySelector(".modal__body").textContent = body;
    dialog.showModal();
  };

  const toast = (container, message, href, label) => {
    const t = el("div", "toast");
    const actions = el("div", "toast__actions");
    const link = el("a", "toast__link", label);
    link.href = href;
    const close = el("button", "toast__close", "Fechar");
    close.type = "button";
    const dismiss = () => { clearTimeout(timer); leave(t); };
    close.addEventListener("click", dismiss);
    link.addEventListener("click", dismiss);
    actions.append(link, close);
    t.append(el("p", null, message), actions);
    container.append(t);
    const timer = setTimeout(dismiss, 8000);
  };

  return { el, leave, progress, clock, serverText, showError, toast };
})();
