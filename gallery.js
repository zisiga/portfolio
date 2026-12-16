// Adds arrows and a count ("1/4") under each image gallery.
// The gallery itself already scrolls sideways without JavaScript.

const galleries = document.querySelectorAll(".gallery");

galleries.forEach((gallery) => {
  const imageCount = gallery.children.length;

  const controls = document.createElement("div");
  controls.className = "gallery-controls";
  controls.innerHTML = `
    <button type="button" aria-label="Previous image">←</button>
    <span aria-live="polite"></span>
    <button type="button" aria-label="Next image">→</button>`;
  gallery.after(controls);

  const [previousButton, nextButton] = controls.querySelectorAll("button");
  const counter = controls.querySelector("span");

  function getCurrentImage() {
    return Math.round(gallery.scrollLeft / gallery.clientWidth);
  }

  function goToImage(imageNumber) {
    const prefersLessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    gallery.scrollTo({
      left: imageNumber * gallery.clientWidth,
      behavior: prefersLessMotion ? "auto" : "smooth",
    });
  }

  function updateControls() {
    const currentImage = getCurrentImage();
    const countText = `${currentImage + 1}/${imageCount}`;

    // Only change the text when it's different, so screen readers don't repeat it
    if (counter.textContent !== countText) {
      counter.textContent = countText;
    }

    previousButton.disabled = currentImage === 0;
    nextButton.disabled = currentImage === imageCount - 1;
  }

  previousButton.addEventListener("click", () => goToImage(getCurrentImage() - 1));
  nextButton.addEventListener("click", () => goToImage(getCurrentImage() + 1));
  gallery.addEventListener("scroll", updateControls, { passive: true });

  updateControls();
});
