// Topic page: generating questions without leaving the page. While the model writes, a placeholder
// exercise fills up at the end of the list (like the pending book on the shelf); the new questions then
// take its place. Without this script the form still posts and the page reloads with them.
(() => {
  const form = document.querySelector(".upload");
  if (!form) return;
  const { el, leave, progress, clock, serverText, showError, toast } = window.feedback;
  const button = form.querySelector("button[type=submit]");
  const bar = form.querySelector(".upload__progress");
  const note = form.querySelector(".upload__note");
  const dialog = document.querySelector("#generate-error");
  const toasts = document.querySelector(".toasts");
  const section = document.querySelector(".exercises");
  const noteText = note.textContent;
  const EXPECTED = 45; // seconds a question set usually takes
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const setProgress = (fill, p) => {
    fill.style.setProperty("--p", p.toFixed(3));
    bar.value = Math.round(p * 100);
  };

  const list = () => {
    let ol = section.querySelector(".questions");
    if (!ol) {
      ol = el("ol", "questions");
      const empty = section.querySelector(".exercises__empty");
      if (empty) leave(empty, () => (empty.hidden = true));
      section.append(ol);
    }
    return ol;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault(); // the inline onsubmit already set the button to "Gerando…"
    const mc = Number(form.n_multiple_choice.value), open = Number(form.n_open_ended.value);
    const reset = () => {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.textContent = "Gerar questões";
    };
    if (mc + open === 0) {
      reset();
      return showError(dialog, "Nenhuma questão pedida", "Escolha pelo menos uma questão de múltipla escolha ou discursiva.");
    }

    // the placeholder: an outline that fills from the left as the expected time passes
    const level = form.querySelector("[name=difficulty]:checked")?.parentElement.textContent.trim().toLowerCase() || "";
    const pending = el("li", "question question--pending");
    pending.setAttribute("role", "img");
    const label = `Escrevendo ${mc + open} ${mc + open === 1 ? "questão nova" : "questões novas"}${level ? `, dificuldade ${level}` : ""}`;
    pending.setAttribute("aria-label", label);
    const fill = el("span", "pending__fill");
    pending.append(fill, el("span", "pending__text", label));
    list().append(pending);
    if (matchMedia("(min-width: 60rem)").matches) pending.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });

    bar.hidden = false;
    const start = Date.now();
    let last = "";
    const tick = () => {
      const t = (Date.now() - start) / 1000;
      setProgress(fill, progress(t, EXPECTED));
      const left = Math.ceil(EXPECTED - t);
      const text = left > 0 ? `Escrevendo as questões, faltam cerca de ${clock(left)}` : "Escrevendo as questões, está levando mais que o normal";
      if (text !== last) note.textContent = last = text;
    };
    tick();
    const timer = setInterval(tick, 250);

    const end = () => {
      clearInterval(timer);
      reset();
      leave(bar, () => (bar.hidden = true));
      note.textContent = noteText;
    };
    const fail = (title, body) => {
      end();
      leave(pending, () => {
        pending.remove();
        const ol = section.querySelector(".questions"), empty = section.querySelector(".exercises__empty");
        if (ol && !ol.children.length && empty) { ol.remove(); empty.hidden = false; } // back to "no questions yet"
      });
      showError(dialog, title, body);
    };

    let res, body;
    try {
      res = await fetch(form.action, { method: "POST", body: new FormData(form) });
      body = await res.text();
    } catch {
      return fail("Sem conexão com o servidor", "O servidor não respondeu. Ele está rodando?");
    }
    if (!res.ok) {
      const text = serverText(body);
      return res.status >= 500
        ? fail("O serviço de questões falhou", res.status === 503 && text ? text : `O servidor teve um erro inesperado (erro ${res.status}). Tente de novo em instantes.`)
        : fail("Não foi possível gerar", text || `O pedido falhou (erro ${res.status}).`);
    }

    // the redirect lands on this page again: take the questions it has that this one does not
    const page = new DOMParser().parseFromString(body, "text/html");
    const added = [...page.querySelectorAll(".questions > .question")].filter((q) => !document.getElementById(q.id));
    end();
    setProgress(fill, 1);
    const count = page.querySelector(".exercises__head .count");
    if (count) section.querySelector(".exercises__head .count").textContent = count.textContent;
    await new Promise((r) => setTimeout(r, calm() ? 0 : 400)); // let the fill reach the end
    const nodes = added.map((q) => document.importNode(q, true));
    nodes.forEach((q, i) => {
      q.classList.add("is-new");
      q.style.setProperty("--i", i);
    });
    pending.replaceWith(...nodes);
    nodes.forEach((q) => window.htmx?.process(q)); // their answer forms post through htmx
    if (!nodes.length) return showError(dialog, "Nenhuma questão nova", "O modelo não devolveu questões novas. Tente de novo.");
    const n = nodes.length;
    toast(toasts, `${n} ${n === 1 ? "questão nova entrou" : "questões novas entraram"} no fim da lista.`, `#${nodes[0].id}`, "Ir para a primeira");
  });
})();
