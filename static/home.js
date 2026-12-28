// Home page: quick picks under the fields, and the upload that shelves its book while it works.
// Without this script the form still posts normally and the picks simply all show.
(() => {
  const form = document.querySelector(".upload");
  if (!form) return;
  const LIMIT = 8;
  // case- and accent-insensitive, so "calculo" finds "Cálculo"
  const norm = (s) => (s || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();

  // ── Quick picks ───────────────────────────────────────────
  const syncs = [];
  const categoryPicks = () => [...form.querySelectorAll("#category ~ .picks .pick")].map((p) => norm(p.textContent));

  form.querySelectorAll(".picks").forEach((group) => {
    const input = group.closest(".field").querySelector("input");
    const picks = [...group.querySelectorAll(".pick")];
    const more = group.querySelector(".picks__more");
    const isNew = input.id === "category" ? "Nova categoria" : "Nova disciplina";

    // Subject picks follow the chosen category when it is one you already have;
    // a new or empty category shows them all.
    const inScope = (p) => {
      if (!p.dataset.categories) return true;
      const category = norm(form.category.value);
      if (!categoryPicks().includes(category)) return true;
      return JSON.parse(p.dataset.categories).some((c) => norm(c) === category);
    };

    const sync = () => {
      const value = norm(input.value);
      const exact = picks.some((p) => norm(p.textContent) === value);
      const query = exact ? "" : value;
      let shown = 0, matching = 0;
      picks.forEach((p) => {
        const text = norm(p.textContent);
        const selected = text === value;
        const match = text.includes(query) && inScope(p);
        matching += match;
        p.setAttribute("aria-pressed", selected);
        p.hidden = !(selected || (match && shown < LIMIT));
        if (!p.hidden) shown++;
      });
      const hidden = picks.filter((p) => p.hidden && inScope(p) && norm(p.textContent).includes(query)).length;
      more.textContent = hidden ? `+${hidden}, digite para encontrar` : (query && !matching ? isNew : "");
    };

    group.addEventListener("click", (e) => {
      const pick = e.target.closest(".pick");
      if (!pick) return;
      input.value = pick.getAttribute("aria-pressed") === "true" ? "" : pick.textContent;
      input.focus();
      syncs.forEach((s) => s());
    });
    input.addEventListener("input", () => syncs.forEach((s) => s()));
    // typed "física ii" becomes "Física II", so it lands on the existing shelf, not a twin
    input.addEventListener("change", () => {
      const twin = picks.find((p) => norm(p.textContent) === norm(input.value));
      if (twin) input.value = twin.textContent;
    });
    syncs.push(sync);
  });
  syncs.forEach((s) => s());

  // ── Upload with a book on the shelf ───────────────────────
  const button = form.querySelector("button[type=submit]");
  const note = form.querySelector(".upload__note");
  const bar = form.querySelector(".upload__progress");
  const dialog = document.querySelector("#upload-error");
  const toasts = document.querySelector(".toasts");
  const library = document.querySelector(".library");
  const noteText = note.textContent;
  const EXPECTED = 90; // seconds a summary usually takes (explanations, notes, formulas and figures included)

  const { el, leave, clock, serverText } = window.feedback;
  const widthClass = (title) => `book--w${title.length <= 20 ? 1 : title.length <= 44 ? 2 : 3}`;

  // Finds (or builds) the bookcase and the shelf the new lesson belongs on, and stands a pending book there.
  const shelveBook = (category, subject, title) => {
    library.querySelector(".shelf--empty")?.remove();
    const cases = [...library.querySelectorAll(".bookcase")];
    let bookcase = cases.find((b) => norm(b.dataset.category) === norm(category));
    if (!bookcase) {
      bookcase = el("section", "bookcase is-new");
      bookcase.dataset.category = category;
      if (category || cases.length) {
        const head = el("header", "bookcase__head");
        head.append(el("h2", null, category || "Sem categoria"));
        bookcase.append(head);
      }
      bookcase.append(el("div", "bookcase__shelves"));
      // categories come before the uncategorized bookcase
      const loose = cases.find((b) => !b.dataset.category);
      category && loose ? library.insertBefore(bookcase, loose) : library.append(bookcase);
    }
    let shelf = [...bookcase.querySelectorAll(".shelf")].find((s) => norm(s.dataset.subject) === norm(subject));
    if (!shelf) {
      shelf = el("section", "shelf is-new");
      shelf.dataset.subject = subject;
      const head = el("header", "shelf__head");
      head.append(el(bookcase.querySelector(".bookcase__head") ? "h3" : "h2", null, subject));
      shelf.append(head, el("ul", "shelf__books"));
      bookcase.querySelector(".bookcase__shelves").prepend(shelf);
    }
    const li = el("li", "is-pending");
    const book = el("span", `book book--pending ${widthClass(title)}`);
    book.setAttribute("role", "img");
    book.setAttribute("aria-label", `${title}, sendo adicionada`);
    book.append(el("span", "book__fill"), el("span", "book__title", title));
    li.append(book);
    shelf.querySelector(".shelf__books").append(li);
    if (matchMedia("(min-width: 60rem)").matches) {
      const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      shelf.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
    }
    // a failed lesson's book drops back off the shelf, and a shelf or bookcase made just for it goes with it
    return { li, book, shelf, bookcase, cleanup: () => leave(li, () => {
      li.remove();
      if (shelf.classList.contains("is-new") && !shelf.querySelector("li")) leave(shelf);
      if (bookcase.classList.contains("is-new") && !bookcase.querySelector(".shelf li")) leave(bookcase);
    }) };
  };

  // the upload is the first 10% of the bar, the summary the rest
  const workProgress = (t) => window.feedback.progress(t, EXPECTED, 0.1);

  const setProgress = (book, p) => {
    book.style.setProperty("--p", p.toFixed(3));
    bar.value = Math.round(p * 100);
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault(); // the inline onsubmit already set the button to "Resumindo…"
    const file = form.file.files[0];
    const category = form.category.value.trim();
    const subject = form.subject.value.trim();
    const title = form.title.value.trim() || file.name.replace(/\.pdf$/i, "");
    const { book, shelf, bookcase, cleanup } = shelveBook(category, subject, title);
    bar.hidden = false;
    setProgress(book, 0);
    let timer;

    const finish = () => {
      clearInterval(timer);
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.textContent = "Enviar e resumir";
    };

    const fail = (title, body) => {
      finish();
      cleanup();
      leave(bar, () => (bar.hidden = true));
      note.textContent = noteText;
      window.feedback.showError(dialog, title, body);
    };

    const xhr = new XMLHttpRequest();
    xhr.open("POST", form.action);
    xhr.upload.addEventListener("progress", (ev) => {
      if (!ev.lengthComputable) return;
      const p = ev.loaded / ev.total;
      setProgress(book, 0.1 * p);
      note.textContent = `Enviando o PDF, ${Math.round(p * 100)}%`;
    });
    xhr.upload.addEventListener("load", () => {
      book.classList.add("is-working");
      const start = Date.now();
      let last = "";
      const tick = () => {
        const t = (Date.now() - start) / 1000;
        setProgress(book, workProgress(t));
        const left = Math.ceil(EXPECTED - t);
        const text = left > 0
          ? `Escrevendo o resumo, faltam cerca de ${clock(left)}`
          : "Escrevendo o resumo, está levando mais que o normal";
        if (text !== last) note.textContent = last = text;
      };
      tick();
      timer = setInterval(tick, 250);
    });
    xhr.addEventListener("load", () => {
      const path = new URL(xhr.responseURL || location.href).pathname;
      if (xhr.status < 400 && /^\/documents\/\d+$/.test(path)) {
        finish();
        setProgress(book, 1);
        // the pending spine becomes a real book, coloured like the server will colour it on the next load
        const id = Number(path.split("/").pop());
        const done = el("a", `book ${widthClass(title)} book--c${id % 5} is-done`);
        done.href = path;
        done.title = title;
        const cover = el("span", "book__cover");
        cover.setAttribute("aria-hidden", "true");
        cover.append(el("span", "book__cover-title", title));
        done.append(el("span", null, title), cover);
        setTimeout(() => {
          book.replaceWith(done);
          leave(bar, () => (bar.hidden = true));
          note.textContent = noteText;
          refreshHeads(bookcase, shelf);
        }, 400);
        form.reset();
        form.querySelector(".drop__name").textContent = "PDF de até 20 MB";
        syncs.forEach((s) => s());
        window.feedback.toast(toasts, `“${title}” foi para a estante de ${subject}.`, path, "Abrir resumo");
      } else if (xhr.status >= 500) {
        const text = serverText(xhr.responseText);
        fail("O serviço de resumo falhou", xhr.status === 503 && text
          ? text
          : `O servidor teve um erro inesperado (erro ${xhr.status}). Tente de novo em instantes.`);
      } else {
        fail("Não foi possível enviar", serverText(xhr.responseText) || `O envio falhou (erro ${xhr.status}).`);
      }
    });
    xhr.addEventListener("error", () => fail("Sem conexão com o servidor", "O servidor não respondeu. Ele está rodando?"));
    xhr.send(new FormData(form));
  });

  // ── Renaming a category ───────────────────────────────────
  // The heading, its count and "Renomear" leave, and the form rises in their place; Save and Cancel play it back.
  const renameError = document.querySelector("#rename-error");
  const swap = (out, into, then) => {
    let left = out.length;
    out.forEach((n) => leave(n, () => {
      n.hidden = true;
      if (--left) return;
      into.forEach((m) => {
        m.hidden = false;
        m.classList.add("is-entering");
        m.addEventListener("animationend", () => m.classList.remove("is-entering"), { once: true });
      });
      then?.();
    }));
  };
  // the upload form's picks and suggestions carry category names too
  const renamePicks = (old, name) => {
    form.querySelectorAll("#category ~ .picks .pick").forEach((p) => { if (p.textContent === old) p.textContent = name; });
    form.querySelectorAll("#categories option").forEach((o) => { if (o.value === old) o.value = name; });
    form.querySelectorAll(".pick[data-categories]").forEach((p) => {
      p.dataset.categories = JSON.stringify(JSON.parse(p.dataset.categories).map((c) => (c === old ? name : c)));
    });
    syncs.forEach((s) => s());
  };

  // After a change that moves shelves (a merge, a subject given a category) the shelf is rebuilt from the
  // server's page: the moved shelf (or its new bookcase) rises in where it now stands.
  const replaceLibrary = (body, subject, category) => {
    const fresh = new DOMParser().parseFromString(body, "text/html").querySelector(".library");
    if (!fresh) return location.reload();
    const caseOf = () => [...library.querySelectorAll(".bookcase")].find((b) => b.dataset.category === category);
    const shelfOf = (bookcase) => subject && [...(bookcase?.querySelectorAll(".shelf") || [])].find((s) => s.dataset.subject === subject);
    const before = caseOf();
    const hadShelf = Boolean(shelfOf(before));
    const known = new Set([...(before?.querySelectorAll("a.book") || [])].map((b) => b.getAttribute("href")));
    library.replaceChildren(...fresh.childNodes);
    library.querySelectorAll(".retitle").forEach(bindRetitle);
    const bookcase = caseOf();
    const shelf = shelfOf(bookcase);
    // the books that were not in this bookcase before drop onto their board, one after another
    [...(bookcase?.querySelectorAll("a.book") || [])]
      .filter((b) => !known.has(b.getAttribute("href")))
      .forEach((b, i) => { b.classList.add("is-arriving"); b.style.setProperty("--i", i); });
    // a shelf or bookcase made for them rises in first; an existing shelf only receives the books
    const moved = !before ? bookcase : (subject && !hadShelf ? shelf : null);
    const target = moved || shelf || bookcase;
    if (!target) return;
    moved?.classList.add("is-new");
    const r = target.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) target.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
  };

  // After an upload: the shelf and bookcase it landed on take their headings from the server's page, so a new
  // shelf gains its count and "Definir categoria", and every count is right. The new parts rise in.
  async function refreshHeads(bookcase, shelf) {
    let page;
    try {
      page = new DOMParser().parseFromString(await (await fetch("/", { cache: "no-store" })).text(), "text/html");
    } catch { return; } // offline: the headings simply stay as they were until the next visit
    const freshCase = [...page.querySelectorAll(".bookcase")].find((b) => norm(b.dataset.category) === norm(bookcase.dataset.category));
    const freshShelf = [...(freshCase?.querySelectorAll(".shelf") || [])].find((s) => norm(s.dataset.subject) === norm(shelf.dataset.subject));
    const swap = (old, fresh, parent) => {
      if (!fresh) return;
      const node = document.importNode(fresh, true);
      if (old) old.replaceWith(node); else parent.prepend(node);
      // what the page did not show before rises in; the rest is replaced in place, unchanged to the eye
      node.querySelectorAll(":scope > .count, :scope > .shelf__meta, :scope > .retitle__open").forEach((n) => {
        if (!old?.querySelector(`.${n.className.split(" ")[0]}`)) {
          n.classList.add("is-entering");
          n.addEventListener("animationend", () => n.classList.remove("is-entering"), { once: true });
        }
      });
      node.querySelectorAll(".retitle").forEach(bindRetitle);
      if (freshCase.dataset.category !== undefined) bookcase.dataset.category = freshCase.dataset.category;
    };
    swap(bookcase.querySelector(":scope > .bookcase__head"), freshCase?.querySelector(":scope > .bookcase__head"), bookcase);
    swap(shelf.querySelector(":scope > .shelf__head"), freshShelf?.querySelector(":scope > .shelf__head"), shelf);
    if (freshShelf) shelf.dataset.subject = freshShelf.dataset.subject;
  }

  // One pattern for both: "Renomear" on a category, "Definir categoria" on an uncategorized subject.
  function bindRetitle(rf) {
    const head = rf.parentElement;
    const opener = head.querySelector(".retitle__open");
    const meta = head.querySelector(".shelf__meta"); // a shelf groups its count and action in one line
    const shown = [head.querySelector("h2, h3"), ...(meta ? [meta] : [head.querySelector(".count"), opener])];
    const assign = rf.classList.contains("retitle--assign");
    const input = assign ? rf.elements.category : rf.elements.new;
    let busy = false;
    const close = (then) => {
      if (rf.hidden || busy) return;
      busy = true;
      swap([rf], shown, () => { busy = false; then ? then() : opener.focus(); });
    };

    opener.addEventListener("click", () => {
      if (!rf.hidden || busy) return;
      busy = true;
      input.value = assign ? "" : rf.elements.old.value;
      swap(shown, [rf], () => { busy = false; input.focus(); input.select(); });
    });
    rf.querySelector(".retitle__cancel").addEventListener("click", () => close());
    rf.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } });
    rf.querySelector(".picks")?.addEventListener("click", (e) => {
      const pick = e.target.closest(".pick");
      if (pick) { input.value = pick.textContent; input.focus(); }
    });

    rf.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      const name = input.value.trim();
      const old = assign ? "" : rf.elements.old.value;
      if (!assign && name === old) return close();
      const buttons = rf.querySelectorAll("button");
      buttons.forEach((b) => (b.disabled = true));
      let res, body = "";
      try {
        res = await fetch(rf.action, { method: "POST", body: new FormData(rf) });
        body = await res.text();
      } catch { /* res stays undefined: offline */ }
      buttons.forEach((b) => (b.disabled = false));
      if (!res?.ok) {
        renameError.addEventListener("close", () => input.focus(), { once: true }); // the disabled Save lost it
        return window.feedback.showError(renameError, assign ? "Não foi possível mudar a categoria" : "Não foi possível renomear", res
          ? serverText(body) || `O servidor recusou o nome (erro ${res.status}).`
          : "O servidor não respondeu. Ele está rodando?");
      }

      const subject = assign ? rf.elements.subject.value : null;
      const merged = [...library.querySelectorAll(".bookcase")].some((b) => b.dataset.category === name);
      if (assign) {
        form.querySelectorAll(".pick[data-categories]").forEach((p) => {
          if (p.textContent === subject) p.dataset.categories = JSON.stringify([name]);
        });
        // the shelf leaves the uncategorized bookcase (the whole bookcase, when it was its last shelf)
        const shelf = rf.closest(".shelf"), bookcase = shelf.closest(".bookcase");
        const going = bookcase.querySelectorAll(".shelf").length === 1 ? bookcase : shelf;
        return close(() => leave(going, () => replaceLibrary(body, subject, name)));
      }
      renamePicks(old, name);
      // another bookcase already had that name, so the server merged the two
      if (merged) return close(() => leave(rf.closest(".bookcase"), () => replaceLibrary(body, null, name)));
      shown[0].textContent = name;
      rf.closest(".bookcase").dataset.category = name;
      rf.elements.old.value = name;
      close();
    });
  }
  library.querySelectorAll(".retitle").forEach(bindRetitle);

  // ── Opening a book ────────────────────────────────────────
  // A 3D copy of the clicked book leaves the shelf, turns its cover to the reader, opens,
  // and its first page fills the screen just before the summary page loads.
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // closing = the same flight played backwards: the page shrinks, the cover shuts and the book goes back to its slot
  const closeFlight = (flight) => {
    const anims = flight.getAnimations({ subtree: true });
    const note = flight.querySelector(".fb__note");
    if (note) note.textContent = "Voltando para a estante";
    const done = () => {
      flight.remove();
      document.querySelectorAll(".is-lifted").forEach((b) => b.classList.remove("is-lifted"));
    };
    anims.forEach((a) => a.reverse());
    // prerendered by the summary page: hold the open book still until the reader actually arrives
    if (document.prerendering) {
      anims.forEach((a) => a.pause());
      document.addEventListener("prerenderingchange", () => anims.forEach((a) => a.play()), { once: true });
    }
    Promise.all(anims.map((a) => a.finished)).then(done, done);
  };

  const flyBook = (book, closing = false) => {
    const href = book.href;
    // render the summary page in the background while the book opens, so it is ready the moment it is shown
    if (!closing && HTMLScriptElement.supports?.("speculationrules")) {
      const rules = el("script", null, JSON.stringify({ prerender: [{ urls: [href], eagerness: "immediate" }] }));
      rules.type = "speculationrules";
      document.head.append(rules);
    } else if (!closing) {
      const prefetch = el("link");
      prefetch.rel = "prefetch";
      prefetch.href = href;
      document.head.append(prefetch);
    }

    // where the book stands at rest: its own rect is skewed while it is held off the shelf (hover)
    const slot = book.parentElement.getBoundingClientRect();
    const r = new DOMRect(slot.left, slot.bottom - book.offsetHeight, book.offsetWidth, book.offsetHeight);
    // the mirror of .book:hover in home.css (perspective 700, out 24px, 30px right, 4px up, turned 38 degrees about its centre),
    // so a held book flies on from the very pose it is held in
    const held = !closing && (book.parentElement.matches(":hover") || book.matches(":focus-visible"));
    const look = getComputedStyle(book);
    const spineText = book.querySelector("span");
    const title = book.title || spineText.textContent;
    const subject = book.closest(".shelf")?.dataset.subject || "";
    // the open book (two covers wide) must fit the viewport
    let H = Math.min(innerHeight * 0.72, 560), W = H * 0.72;
    if (W * 2 > innerWidth * 0.9) { W = innerWidth * 0.45; H = W / 0.72; }
    const s0 = r.height / H; // the 3D book is built full size and starts scaled down to the spine on the shelf
    const D = r.width / s0;

    const flight = el("div", "flight");
    flight.setAttribute("aria-hidden", "true");
    const shade = el("div", "flight__shade");
    const veil = el("div", "flight__veil");
    const fb = el("div", "fb");
    fb.style.cssText = `--w:${W}px;--h:${H}px;--d:${D}px;--fs:${parseFloat(getComputedStyle(spineText).fontSize) / s0}px;--fb-bg:${look.backgroundColor};--fb-fg:${look.color}`;
    const cover = el("div", "fb__cover");
    const front = el("div", "fb__front");
    front.append(el("strong", "fb__title", title), el("span", "fb__subject", subject));
    cover.append(front, el("div", "fb__lining"));
    const page = el("div", "fb__page");
    page.append(el("strong", "fb__title", title), el("span", "fb__subject", subject), el("span", "fb__note", "Abrindo o resumo…"));
    const spine = el("div", "fb__spine");
    spine.append(el("span", null, title));
    fb.append(el("div", "fb__back"), el("div", "fb__edge"), el("div", "fb__top"), el("div", "fb__bottom"), page, cover, spine);
    flight.append(shade, veil, fb);

    const go = () => location.assign(href);

    book.classList.add("is-lifted");
    document.body.append(flight);

    // Every animation lasts the whole sequence (delay + duration + endDelay = TOTAL), so reverse() on all of them
    // plays the exact mirror: that is how the book closes on the way back.
    const P = 2000;
    // closing is not a plain rewind: the page recedes slowly from the screen (GROW, eased both ends),
    // rests a moment as the open book (HOLD), and only then the cover shuts
    const FLY = 1300, OPEN = 700, GROW = closing ? 700 : 550, HOLD = closing ? 250 : 0;
    const start = FLY - 450 + OPEN + HOLD; // the open page starts to grow
    const TOTAL = start + GROW;
    const play = (node, frames, { delay = 0, duration, easing = "linear" }) =>
      node.animate(frames, { delay, duration, easing, endDelay: TOTAL - delay - duration, fill: "both" });

    play(shade, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease-out" });
    // The perspective travels with the book (perspective() inside its own transform), so every book is seen
    // straight on, wherever it stood on the shelf. The translateZ keeps the face toward the reader at z = 0,
    // so the spine starts exactly the size it had on the shelf.
    const at = (x, y, s, turn, z = 0, p = P, dx = 0, dy = 0) =>
      `translate3d(${x}px, ${y}px, 0) perspective(${p}px) translate3d(${dx}px, ${dy}px, ${z}px) scale3d(${s}, ${s}, ${s}) rotateY(${turn}deg)`;
    const x0 = r.left + r.width / 2 - W / 2, y0 = r.top + r.height / 2 - H / 2;
    const yc = innerHeight / 2 - H / 2;
    const ease = "cubic-bezier(0.65, 0, 0.35, 1)";
    const back = (s) => -s * W / 2; // the spine face sits half a cover-width in front of the centre
    const open = at(innerWidth / 2, yc, 1, 0, -D / 2);
    const grow = Math.max(innerWidth / W, innerHeight / H) * (closing ? 1 : 1.1); // closing: edges show from the first frame
    // one keyframe list for the whole journey, so the two moves never fight over fb's transform
    play(fb, [
      held
        ? { transform: at(x0, y0, s0, 52, back(s0) + 24, 700, 30, -4), easing: "ease-out" }
        : { transform: at(x0, y0, s0, 90, back(s0)), easing: "ease-out" },
      held
        ? { transform: at(x0, y0 - r.height * 0.1, s0, 52, back(s0) + 24, 700, 30, -4), offset: 0.15 * FLY / TOTAL, easing: ease }
        : { transform: at(x0, y0 - r.height * 0.1, s0, 90, back(s0)), offset: 0.15 * FLY / TOTAL, easing: ease }, // lifted off the board
      { transform: at(innerWidth / 2 - W / 2, yc, 1, 0, -D / 2), offset: 0.7 * FLY / TOTAL, easing: ease }, // cover to the reader
      { transform: open, offset: FLY / TOTAL }, // spine to the centre, so the open spread is centred
      { transform: open, offset: start / TOTAL, easing: closing ? "cubic-bezier(0.5, 0, 0.75, 0.5)" /* played backwards: pulls away at once, settles gently */ : "cubic-bezier(0.7, 0, 0.84, 0)" },
      { transform: at(innerWidth / 2 - W / 2, yc, grow, 0, -grow * D / 2) }, // the open page fills the screen
    ], { duration: TOTAL });
    play(cover, [
      { transform: `translateZ(${D / 2}px) rotateY(0deg)` },
      { transform: `translateZ(${D / 2}px) rotateY(-176deg)` },
    ], { delay: FLY - 450, duration: OPEN, easing: ease });
    [...page.children].forEach((c) => play(c, [{ opacity: 1 }, { opacity: 0 }], { delay: start, duration: GROW * 0.5 }));
    const veilAt = closing ? 0.75 : 0.6; // closing: the paper lifts quickly, so the receding page is seen early
    const fade = play(veil, [{ opacity: 0 }, { opacity: 1 }], { delay: start + GROW * veilAt, duration: GROW * (1 - veilAt), easing: "ease-in" });

    if (closing) closeFlight(flight);
    else fade.finished.then(go);
  };

  // Every way of opening a book plays the animation in this tab: Ctrl/Cmd/Shift + click and the middle button
  // (auxclick) would otherwise open a new tab with no shelf to fly from. Alt + click (download) is left alone.
  const open = (e) => {
    const book = e.target.closest("a.book");
    if (!book || e.button > 1 || e.altKey) return;
    if (calm() || !book.animate) {
      if (e.button === 1 || e.ctrlKey || e.metaKey || e.shiftKey) { e.preventDefault(); location.assign(book.href); }
      return;
    }
    e.preventDefault();
    if (!document.querySelector(".flight")) flyBook(book);
  };
  library.addEventListener("click", open);
  library.addEventListener("auxclick", open);

  // Back from a summary (its button links to /?closing=<id>, which that page prerenders, the way the shelf prerenders
  // the summary): the book is built open, held still until the page is shown, then closes back into its slot.
  const closingId = new URLSearchParams(location.search).get("closing");
  const cleanUrl = () => history.replaceState(history.state, "", "/");
  if (closingId) document.prerendering ? document.addEventListener("prerenderingchange", cleanUrl, { once: true }) : cleanUrl();
  const returning = closingId && library.querySelector(`a.book[href="/documents/${CSS.escape(closingId)}"]`);
  if (returning && !calm() && returning.animate) {
    const r = returning.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) returning.scrollIntoView({ block: "center" });
    flyBook(returning, true);
  }
  document.documentElement.classList.remove("is-closing"); // set by index.html so the shelf never flashes before the book

  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    // the browser's Back from a summary: the open book is still on screen: swap it for a closing one, which has the closing timing
    const lifted = document.querySelector(".book.is-lifted");
    document.querySelector(".flight")?.remove();
    document.querySelectorAll(".is-lifted").forEach((b) => b.classList.remove("is-lifted"));
    if (lifted && !calm()) flyBook(lifted, true);
  });
})();
