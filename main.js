// Initialize all carousels
function initializeCarousels() {
  const carousels = document.querySelectorAll(".feature-carousel");

  carousels.forEach((carousel, carouselIndex) => {
    const track = carousel.querySelector(".feature-carousel__track");
    const indicators = carousel.querySelectorAll(".indicator");
    const slides = carousel.querySelectorAll(".gallery-item__image");
    let currentIndex = 0;
    let autoplayInterval;

    // Update carousel position
    function updateCarousel(index) {
      currentIndex = index;
      track.style.transform = `translateX(-${currentIndex * 100}%)`;

      // Update indicators
      indicators.forEach((indicator, i) => {
        indicator.classList.toggle("active", i === currentIndex);
      });
    }

    // Auto-advance carousel
    function startAutoplay() {
      autoplayInterval = setInterval(() => {
        const nextIndex = (currentIndex + 1) % slides.length;
        updateCarousel(nextIndex);
      }, 4000); // Change slide every 4 seconds
    }

    function stopAutoplay() {
      clearInterval(autoplayInterval);
    }

    // Indicator click handlers
    indicators.forEach((indicator) => {
      indicator.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const index = parseInt(indicator.dataset.index);
        updateCarousel(index);
        stopAutoplay();
        startAutoplay(); // Restart autoplay after manual interaction
      });
    });

    // Pause autoplay on hover
    carousel.addEventListener("mouseenter", stopAutoplay);
    carousel.addEventListener("mouseleave", startAutoplay);

    // Start autoplay
    if (slides.length > 1) {
      startAutoplay();
    }
  });
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", initializeCarousels);
