// Gentle motion for the project images: each one fades up as it scrolls
// into view, and videos only play while you can see them.
// Skipped for anyone who asks for reduced motion.

const prefersLessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!prefersLessMotion.matches && "IntersectionObserver" in window) {
  const things = document.querySelectorAll(".project-image, .project-gallery");

  // Hidden only once we know the script is running, so nothing stays invisible without it
  things.forEach((thing) => thing.classList.add("reveal"));

  const revealer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          revealer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  things.forEach((thing) => revealer.observe(thing));

  // Videos play when on screen, pause when off
  const player = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const video = entry.target;
      if (entry.isIntersecting) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  });

  document.querySelectorAll(".project-image video").forEach((video) => player.observe(video));
}
