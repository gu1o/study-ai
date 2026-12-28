// Formulas: blocks carry their LaTeX in data-tex; prose marks inline math with \( \). KaTeX is loaded (deferred,
// before this file) only on pages that have math. Bad LaTeX from the model shows as red source, never breaks the page.
(() => {
  if (!window.katex) return;
  document.querySelectorAll(".formula__tex").forEach((el) => katex.render(el.dataset.tex, el, { displayMode: true, throwOnError: false }));
  renderMathInElement(document.querySelector("main"), {
    delimiters: [{ left: "\\(", right: "\\)", display: false }, { left: "\\[", right: "\\]", display: true }],
    ignoredClasses: ["formula__tex"],
    throwOnError: false,
  });
})();
