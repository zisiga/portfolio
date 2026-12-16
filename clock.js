// Shows the time in New York in the top bar, and keeps it up to date.
// If JavaScript is off, the bar just says "New York".

const clock = document.querySelector("[data-clock]");

const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

function showTime() {
  clock.textContent = "New York, " + timeFormat.format(new Date());
}

if (clock) {
  showTime();
  setInterval(showTime, 15000);
}
