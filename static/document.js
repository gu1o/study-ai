// Contents: highlight the chapter at the middle of the screen; a click pins its chapter until the smooth scroll ends
(() => {
  const links = [...document.querySelectorAll(".toc a")];
  const chapters = links.map((a) => document.getElementById(a.hash.slice(1)));
  if (!links.length || chapters.includes(null)) return;
  let pinned = null;
  let queued = false;

  // one marker slides between items (an <ol> may only hold <li>, so it sits in the nav)
  const toc = document.querySelector(".toc");
  const marker = document.createElement("span");
  marker.className = "toc__marker";
  marker.setAttribute("aria-hidden", "true");
  toc.append(marker);
  let active = -1;
  const place = () => {
    if (active < 0) return;
    const box = links[active].getBoundingClientRect();
    const top = box.top - toc.getBoundingClientRect().top;
    marker.style.transform = `translateY(${top}px) scaleY(${box.height / 100})`; // the marker is 100px tall
    if (!marker.classList.contains("is-on")) requestAnimationFrame(() => marker.classList.add("is-on")); // first placement: no slide from the top
  };
  const mark = (i) => {
    if (i === active) return;
    active = i;
    links.forEach((a, j) => (i === j ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    place();
  };

  // the last chapter whose top has passed the middle; at the very bottom the last one, since it may never reach the middle
  const current = () => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return chapters.length - 1;
    const middle = innerHeight / 2;
    let i = 0;
    chapters.forEach((c, j) => { if (c.getBoundingClientRect().top <= middle) i = j; });
    return i;
  };
  const update = () => { queued = false; if (pinned == null) mark(current()); };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", () => { place(); update(); });
  document.fonts.ready.then(place); // the web font rewraps the titles

  // release the pin once the clicked chapter has arrived; an earlier scroll ending (still coasting) must not release it
  let release = null;
  const unpin = () => { removeEventListener("scrollend", release); pinned = null; update(); };
  toc.addEventListener("click", (e) => {
    const i = links.indexOf(e.target.closest("a"));
    if (i < 0) return;
    // jump without a history entry per click, so Back (ours and the browser's) still leads to the shelf
    e.preventDefault();
    history.replaceState(history.state, "", links[i].hash);
    chapters[i].scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    chapters[i].focus({ preventScroll: true }); // keyboard reading carries on from the chapter, as with a plain anchor
    removeEventListener("scrollend", release);
    pinned = i;
    mark(i);
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    release = () => {
      if (pinned !== i) return;
      const arrived = Math.abs(chapters[i].getBoundingClientRect().top - pad) < 4 || current() === chapters.length - 1;
      if (arrived) unpin();
    };
    addEventListener("scrollend", release);
    setTimeout(() => { if (pinned === i) unpin(); }, 2000); // backstop: no scroll at all, or the reader scrolled elsewhere mid-way
  });

  const start = links.findIndex((a) => a.hash === location.hash);
  start >= 0 ? mark(start) : update();
})();

// Renaming the class: the title and its link step aside for a field in the title's type, with Salvar and Cancelar
(() => {
  const form = document.querySelector(".retitle--doc");
  if (!form) return;
  const line = document.querySelector(".title-line");
  const [title, opener] = [line.querySelector("h1"), line.querySelector(".retitle__open")];
  const input = form.elements.title;
  const error = document.querySelector("#rename-error");
  const { leave, serverText, showError } = window.feedback;
  let busy = false;

  const enter = (node) => {
    node.hidden = false;
    node.classList.add("is-entering");
    node.addEventListener("animationend", () => node.classList.remove("is-entering"), { once: true });
  };
  const swap = (out, into, then) => {
    busy = true;
    leave(out, () => {
      out.hidden = true;
      enter(into);
      busy = false;
      then?.();
    });
  };
  const close = () => {
    if (busy) return;
    swap(form, line, () => opener.focus());
  };

  opener.addEventListener("click", () => {
    if (busy) return;
    input.value = title.textContent;
    swap(line, form, () => input.select());
  });
  form.querySelector(".retitle__cancel").addEventListener("click", close);
  form.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const name = input.value.trim();
    if (name === title.textContent) return close();
    const buttons = form.querySelectorAll("button");
    buttons.forEach((b) => (b.disabled = true));
    let res, body = "";
    try {
      res = await fetch(form.action, { method: "POST", body: new FormData(form) });
      body = await res.text();
    } catch { /* res stays undefined: offline */ }
    buttons.forEach((b) => (b.disabled = false));
    if (!res?.ok) {
      error.addEventListener("close", () => input.focus(), { once: true }); // the disabled Save lost it
      return showError(error, "Não foi possível renomear", res
        ? serverText(body) || `O servidor recusou o nome (erro ${res.status}).`
        : "O servidor não respondeu. Ele está rodando?");
    }
    // the title, the cover and the tab all take the new name
    title.textContent = name;
    document.querySelector(".cover__title").textContent = name;
    document.title = document.title.replace(/^.*?( · study-ai)$/, `${name}$1`);
    close();
  });
})();
