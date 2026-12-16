// Fades the whole page to a bright color as the About section comes into
// view, and back again when you scroll away. The colors are in site.css.

const CHANGES_COLOR_AT = 0.6;  // how far down the screen About is when the color changes (0 is the top, 1 is the bottom)

const colorfulSection = document.querySelector("#about");

function updatePageColor() {
  const topOfSection = colorfulSection.getBoundingClientRect().top;
  const changingPoint = window.innerHeight * CHANGES_COLOR_AT;

  document.body.classList.toggle("is-colorful", topOfSection < changingPoint);
}

window.addEventListener("scroll", updatePageColor, { passive: true });
window.addEventListener("resize", updatePageColor);
window.addEventListener("load", updatePageColor);
updatePageColor();
