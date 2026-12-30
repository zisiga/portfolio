// As you scroll through "Designed and made", each project's title sticks to
// the top. It slides up and closes as its own project scrolls away, so it
// never sits above someone else's. Hover over the heading or the current title
// to see the full list.
//
// This only runs on wider screens. Phones show a plain list.

const CLOSING_DISTANCE = 140;  // pixels of scrolling it takes for a title to close
const HOVER_DELAY = 120;       // milliseconds before the list closes after you move away

const projectGrid = document.querySelector(".project-grid");
const projectTitles = [...document.querySelectorAll(".project-title")];
const sectionHeading = document.querySelector("#projects .section-heading");
const pageTopBar = document.querySelector(".top-bar");

const wideScreen = window.matchMedia("(min-width: 721px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let titleHeights = [];
let projectHeights = [];    // from the top of each project's text to the end of its text or images
let topOfList = 0;          // where the first title sticks, just below the heading
let listOpenness = 0;       // 0 is closed, 1 is fully open
let listShouldOpen = false;
let updateIsScheduled = false;

// Not offsetHeight, because it rounds and leaves thin gaps between titles
function getHeight(element) {
  return element.getBoundingClientRect().height;
}

function keepBetween0And1(number) {
  return Math.min(1, Math.max(0, number));
}

// Makes each project's text as tall as its images plus the space below them,
// so there's the same gap under every project.
function matchTextToImages() {
  const allDetails = projectTitles.map((title) => title.nextElementSibling);

  allDetails.forEach((details) => {
    details.style.minHeight = "";
  });

  if (!wideScreen.matches) return;

  projectHeights = [];

  // Measure everything first, then change it
  const neededHeights = projectTitles.map((title, index) => {
    let tallestImage = 0;
    let imageWithoutSpace = 0;
    let image = allDetails[index].nextElementSibling;

    while (image && image.matches(".project-image, .project-gallery")) {
      const spaceBelow = parseFloat(getComputedStyle(image).marginBottom);
      tallestImage = Math.max(tallestImage, getHeight(image) + spaceBelow);
      imageWithoutSpace = Math.max(imageWithoutSpace, getHeight(image));
      image = image.nextElementSibling;
    }

    projectHeights[index] = Math.max(
      getHeight(allDetails[index]),
      imageWithoutSpace - getHeight(title)
    );

    return tallestImage - getHeight(title);
  });

  allDetails.forEach((details, index) => {
    details.style.minHeight = `${neededHeights[index]}px`;
  });
}

function updateTitles() {
  updateIsScheduled = false;
  if (!wideScreen.matches) return;

  const bottomOfSection = projectGrid.getBoundingClientRect().bottom;

  // Where each title would be if it didn't stick
  const normalPositions = projectTitles.map((title, index) => {
    return title.nextElementSibling.getBoundingClientRect().top - titleHeights[index];
  });

  // How close each title is to joining the list: 0 is far away, 1 has arrived
  const arrivals = normalPositions.map((position, index) => {
    const heightOfTitleAbove = index === 0 ? 0 : titleHeights[index - 1];
    const distanceToList = position - topOfList - heightOfTitleAbove;
    return keepBetween0And1(1 - distanceToList / CLOSING_DISTANCE);
  });

  // How far each project has scrolled away: 0 is still here, 1 is gone
  const departures = normalPositions.map((position, index) => {
    const distanceLeft = position + projectHeights[index] - topOfList;
    return keepBetween0And1(1 - distanceLeft / CLOSING_DISTANCE);
  });

  // Ease the list open or closed when someone hovers
  const targetOpenness = listShouldOpen ? 1 : 0;
  const remaining = targetOpenness - listOpenness;
  listOpenness = Math.abs(remaining) < 0.01 ? targetOpenness : listOpenness + remaining * 0.22;

  // How much of each title shows: 1 is all of it, 0 is none
  const visibleAmounts = projectTitles.map((title, index) => {
    const departure = departures[index];
    const amountWhenClosed = reducedMotion.matches
      ? Number(departure < 1)
      : 1 - departure;
    return amountWhenClosed + (1 - amountWhenClosed) * listOpenness;
  });

  // Close the whole list as the section ends
  const listHeight = projectTitles.reduce((total, title, index) => {
    return total + visibleAmounts[index] * titleHeights[index] * arrivals[index];
  }, 0);
  const roomLeft = keepBetween0And1((bottomOfSection - topOfList) / (listHeight + 96));

  let nextTop = topOfList;

  projectTitles.forEach((title, index) => {
    const height = titleHeights[index];
    const visibleAmount = visibleAmounts[index] * roomLeft;
    const hiddenHeight = height * (1 - visibleAmount);

    title.style.top = `${nextTop}px`;

    if (visibleAmount > 0.999) {
      title.style.transform = "";
      title.style.clipPath = "";
    } else {
      // Slide the title up, and hide the part that goes past the top
      const wantedPosition = Math.max(normalPositions[index], nextTop);
      const actualPosition = Math.min(wantedPosition, bottomOfSection - height);
      const moveBy = wantedPosition - actualPosition - hiddenHeight;
      const bottomEdge = visibleAmount < 0.001 ? 0 : -1;

      title.style.transform = `translateY(${moveBy}px)`;
      title.style.clipPath = `inset(${hiddenHeight}px 0 ${bottomEdge}px -100vmax)`;
    }

    nextTop += height * visibleAmount;
  });

  if (listOpenness !== targetOpenness) {
    scheduleUpdate();
  }
}

// Update at most once per frame, however often the page scrolls
function scheduleUpdate() {
  if (updateIsScheduled) return;
  updateIsScheduled = true;
  requestAnimationFrame(updateTitles);
}

function measurePage() {
  projectTitles.forEach((title) => {
    title.style.top = "";
    title.style.transform = "";
    title.style.clipPath = "";
  });

  matchTextToImages();
  titleHeights = projectTitles.map(getHeight);
  topOfList = getHeight(pageTopBar) + getHeight(sectionHeading);
  updateTitles();
}

function openList() {
  listShouldOpen = true;
  scheduleUpdate();
}

function closeList() {
  listShouldOpen = false;
  scheduleUpdate();
}

let closeTimer;

[sectionHeading, ...projectTitles].forEach((element) => {
  element.addEventListener("pointerenter", () => {
    // Ignore titles that are still on their way up
    const isStuck = element.getBoundingClientRect().top <= topOfList + 4;
    if (!listShouldOpen && !isStuck) return;

    clearTimeout(closeTimer);
    openList();
  });

  element.addEventListener("pointerleave", () => {
    closeTimer = setTimeout(closeList, HOVER_DELAY);
  });

  // The list also opens when someone tabs to it with the keyboard
  element.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) openList();
  });
  element.addEventListener("focusout", closeList);
});

measurePage();
window.addEventListener("scroll", scheduleUpdate, { passive: true });
window.addEventListener("resize", measurePage);
document.fonts.ready.then(measurePage);
