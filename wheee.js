// Click "About" in the top bar and you slide down the page going "wheeeeeee".

// Change these to adjust the ride
const WORD = "wheeeeeee";
const RIDE_TIME = 2200;         // milliseconds from top to bottom
const WAVE_HEIGHT = 0.16;       // how far letters bob up and down, relative to their size
const LETTERS_FALL_AT = 0.95;   // how far down the page the letters start to fall (0 to 1)
const TIME_BETWEEN_FALLS = 45;  // milliseconds between one letter falling and the next

const aboutLink = document.querySelector('.top-bar a[href="#about"]');
const aboutSection = document.querySelector("#about");
let isRiding = false;

// Starts slowly, speeds up, then slows down again
function getDistance(progress) {
  return (1 - Math.cos(Math.PI * progress)) / 2;
}

// 0 at the start and end of the ride, 1 in the middle
function getSpeed(progress) {
  return Math.sin(Math.PI * progress);
}

function getAboutPosition() {
  const aboutPosition = aboutSection.getBoundingClientRect().top + window.scrollY;
  const bottomOfPage = document.documentElement.scrollHeight - window.innerHeight;
  return Math.min(aboutPosition, bottomOfPage);
}

function createWord() {
  const word = document.createElement("div");
  word.className = "wheee";
  word.setAttribute("aria-hidden", "true");

  for (const character of WORD) {
    const letter = document.createElement("span");
    letter.textContent = character;
    word.append(letter);
  }

  document.body.append(word);
  return word;
}

function startRide() {
  const word = createWord();
  const letters = [...word.children];
  const startPosition = window.scrollY;
  const startTime = performance.now();
  let lettersAreFalling = false;

  function stopRide() {
    isRiding = false;
  }

  function moveLetters(progress, distance) {
    letters.forEach((letter, index) => {
      // "wh" shows right away. The e's arrive as you travel down the page.
      const isFirstTwo = index < 2;
      const appearsAt = ((index - 1) / (letters.length - 2)) * (LETTERS_FALL_AT - 0.1);
      letter.classList.toggle("is-visible", isFirstTwo || distance >= appearsAt);

      const wave = Math.sin(progress * 16 - index * 0.75);
      const height = wave * WAVE_HEIGHT * getSpeed(progress);
      letter.style.transform = `translateY(${height}em)`;
    });
  }

  function dropLetters() {
    lettersAreFalling = true;

    letters.forEach((letter, index) => {
      const delay = index * TIME_BETWEEN_FALLS;
      letter.classList.add("is-visible");
      letter.style.transition = `transform 0.6s cubic-bezier(0.5, -0.3, 0.9, 0.6) ${delay}ms`;
      letter.style.transform = "translateY(100vh)";
    });

    setTimeout(() => word.remove(), 650 + letters.length * TIME_BETWEEN_FALLS);
  }

  function fadeWord() {
    word.classList.add("is-fading");
    setTimeout(() => word.remove(), 600);
  }

  function animate(now) {
    const progress = Math.min(1, Math.max(0, (now - startTime) / RIDE_TIME));

    if (isRiding) {
      const distance = getDistance(progress);
      const position = startPosition + (getAboutPosition() - startPosition) * distance;
      window.scrollTo({ top: position, behavior: "instant" });

      if (!lettersAreFalling) {
        if (distance >= LETTERS_FALL_AT) {
          dropLetters();
        } else {
          moveLetters(progress, distance);
        }
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
        return;
      }
    }

    // The ride is over, or the visitor interrupted it
    isRiding = false;
    window.removeEventListener("wheel", stopRide);
    window.removeEventListener("touchstart", stopRide);
    window.removeEventListener("keydown", stopRide);

    if (!lettersAreFalling) {
      fadeWord();
    }
  }

  // Scrolling, tapping or pressing a key gives control back to the visitor
  window.addEventListener("wheel", stopRide, { passive: true });
  window.addEventListener("touchstart", stopRide, { passive: true });
  window.addEventListener("keydown", stopRide);

  isRiding = true;
  requestAnimationFrame(animate);
}

aboutLink.addEventListener("click", (event) => {
  const opensNewTab = event.metaKey || event.ctrlKey || event.shiftKey;
  const prefersLessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isAlreadyClose = getAboutPosition() - window.scrollY < window.innerHeight;

  if (isRiding) {
    event.preventDefault();
    return;
  }

  // In these cases the link just works like a normal link
  if (opensNewTab || prefersLessMotion || isAlreadyClose) return;

  event.preventDefault();
  history.pushState(null, "", "#about");
  startRide();
});
