const reveals = Array.from(document.querySelectorAll(".reveal"));
const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.18 },
);

reveals.forEach((element) => revealObserver.observe(element));

const closingHeader = document.querySelector(".closing-page .layer-header");
if (closingHeader) {
  const setClosingHeaderHeight = () => {
    document.documentElement.style.setProperty(
      "--closing-header-height",
      `${closingHeader.offsetHeight}px`,
    );
  };

  setClosingHeaderHeight();
  window.addEventListener("resize", setClosingHeaderHeight, { passive: true });
}

const journeyProgress = document.querySelector(".layer-progress span");
const pageIndex = Number(document.body.dataset.pageIndex || 0);

const updateJourneyProgress = () => {
  if (!journeyProgress) return;

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const pageScroll = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  const totalProgress = Math.min(1, (pageIndex + pageScroll) / 5);

  document.documentElement.style.setProperty("--journey-progress", `${totalProgress * 100}%`);
};

window.addEventListener("scroll", updateJourneyProgress, { passive: true });
window.addEventListener("resize", updateJourneyProgress);
updateJourneyProgress();

const nextLayerLink =
  document.querySelector(".layer-next") ||
  (document.body.classList.contains("overview-page")
    ? document.querySelector('.layer-sequence a[href="identity.html"]')
    : null);
const previousPage = document.body.dataset.previousPage;
let horizontalNavigationStarted = false;
const scrollPageTurnKey = "jptrScrollPageTurn";
const minimumPageTurnPause = 650;
const wheelQuietPause = 200;
const wheelTurnThreshold = 90;
let wheelTurnDirection = null;
let wheelTurnDistance = 0;
let wheelResetTimer;

const getScrollPageTurnLock = () => {
  try {
    const lock = JSON.parse(sessionStorage.getItem(scrollPageTurnKey) || "null");
    if (!lock) return null;

    const now = Date.now();
    if (now - lock.startedAt < minimumPageTurnPause || now - lock.lastInputAt < wheelQuietPause) {
      return lock;
    }

    sessionStorage.removeItem(scrollPageTurnKey);
  } catch {
    return null;
  }

  return null;
};

const noteScrollInputDuringLock = (lock) => {
  try {
    sessionStorage.setItem(
      scrollPageTurnKey,
      JSON.stringify({ ...lock, lastInputAt: Date.now() }),
    );
  } catch {
    // Continue with the in-page navigation guard if session storage is unavailable.
  }
};

const resetWheelTurn = () => {
  wheelTurnDirection = null;
  wheelTurnDistance = 0;
  window.clearTimeout(wheelResetTimer);
};

const setPageTransitionDirection = (direction) => {
  document.documentElement.classList.remove("transition-forward", "transition-backward");
  document.documentElement.classList.add(`transition-${direction}`);
  try {
    sessionStorage.setItem("jptrPageTransitionDirection", direction);
  } catch {
    // Keep the outgoing-page animation if session storage is unavailable.
  }
  try {
    const now = Date.now();
    sessionStorage.setItem(
      scrollPageTurnKey,
      JSON.stringify({ direction, startedAt: now, lastInputAt: now }),
    );
  } catch {
    // Same-page navigation remains protected by horizontalNavigationStarted.
  }
};

const isAtPageEnd = () =>
  window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
const isAtPageStart = () => window.scrollY <= 2;

const goToNextLayer = () => {
  if (!nextLayerLink || horizontalNavigationStarted) return;
  horizontalNavigationStarted = true;
  setPageTransitionDirection("forward");
  window.location.assign(nextLayerLink.href);
};

const goToPreviousPage = () => {
  if (!previousPage || horizontalNavigationStarted) return;
  horizontalNavigationStarted = true;
  setPageTransitionDirection("backward");
  window.location.assign(previousPage);
};

window.addEventListener("wheel", (event) => {
  if (event.deltaY === 0) return;

  const direction = event.deltaY > 0 ? "forward" : "backward";
  const canTurnPage =
    (direction === "forward" && nextLayerLink && isAtPageEnd()) ||
    (direction === "backward" && previousPage && isAtPageStart());
  const lock = getScrollPageTurnLock();

  if (!canTurnPage) {
    resetWheelTurn();
    if (lock) noteScrollInputDuringLock(lock);
    return;
  }

  event.preventDefault();
  if (lock || horizontalNavigationStarted) {
    resetWheelTurn();
    if (lock) noteScrollInputDuringLock(lock);
    return;
  }

  if (wheelTurnDirection !== direction) {
    wheelTurnDirection = direction;
    wheelTurnDistance = 0;
  }

  const deltaScale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
  wheelTurnDistance += Math.abs(event.deltaY) * deltaScale;
  window.clearTimeout(wheelResetTimer);
  wheelResetTimer = window.setTimeout(resetWheelTurn, wheelQuietPause);

  if (wheelTurnDistance >= wheelTurnThreshold) {
    resetWheelTurn();
    if (direction === "forward") goToNextLayer();
    else goToPreviousPage();
  }
}, { passive: false });

let touchStartY = 0;
let touchStartedInHeader = false;
window.addEventListener("touchstart", (event) => {
  touchStartY = event.changedTouches[0].clientY;
  touchStartedInHeader = Boolean(event.target.closest(".layer-header"));
}, { passive: true });

window.addEventListener("touchend", (event) => {
  if (touchStartedInHeader) return;
  const swipeUp = touchStartY - event.changedTouches[0].clientY > 50;
  const swipeDown = event.changedTouches[0].clientY - touchStartY > 50;
  if (!swipeUp && !swipeDown) return;

  const lock = getScrollPageTurnLock();
  if (lock) {
    noteScrollInputDuringLock(lock);
    return;
  }

  if (swipeUp && isAtPageEnd()) goToNextLayer();
  else if (swipeDown && isAtPageStart()) goToPreviousPage();
}, { passive: true });
