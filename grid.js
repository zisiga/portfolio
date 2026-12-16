// Press G to show or hide the 12-column grid.

const gridOverlay = document.createElement("div");
gridOverlay.className = "grid-overlay";
gridOverlay.setAttribute("aria-hidden", "true");
gridOverlay.innerHTML = "<span></span>".repeat(12);
document.body.append(gridOverlay);

document.addEventListener("keydown", (event) => {
  const isTyping = event.target.closest("input, textarea, [contenteditable]");
  const isShortcut = event.metaKey || event.ctrlKey;

  if (event.key.toLowerCase() === "g" && !isTyping && !isShortcut) {
    gridOverlay.classList.toggle("is-visible");
  }
});
