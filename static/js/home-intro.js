(() => {
  const intro = document.querySelector("[data-home-intro]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = navigator.connection;
  const url = new URL(location.href);
  const replay = url.searchParams.get("intro") === "1";
  const seenKey = "chennai-home-intro-seen";

  if (replay) {
    url.searchParams.delete("intro");
    history.replaceState(history.state, "", url);
  }

  if (!intro?.showModal || motion.matches || location.hash || document.hidden) return;
  if (!replay && (connection?.saveData || ["slow-2g", "2g"].includes(connection?.effectiveType))) return;
  if (!replay) {
    try {
      if (sessionStorage.getItem(seenKey)) return;
    } catch {
      // Storage can be unavailable in private or restricted browsing contexts.
    }
  }

  const video = intro.querySelector("video");
  const skip = intro.querySelector("button");
  const compact = matchMedia("(max-width: 767px), (max-height: 500px) and (pointer: coarse)").matches;
  const asset = intro.dataset.introBase + (compact ? "-mobile" : "");
  const revision = compact ? "?v=2" : "";
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let startup;
  let deadline;
  let closing = false;

  function dismiss({ fade = false, focusMain = false } = {}) {
    if (closing) return;
    closing = true;
    window.clearTimeout(startup);
    window.clearTimeout(deadline);
    listeners.abort();
    video.pause();

    function finish() {
      intro.close();
      video.removeAttribute("src");
      video.removeAttribute("poster");
      video.load();
      if (focusMain) document.getElementById("main").focus({ preventScroll: true });
    }

    if (fade && !motion.matches) {
      intro.classList.add("is-leaving");
      window.setTimeout(finish, 200);
    } else {
      finish();
    }
  }

  skip.addEventListener("click", () => dismiss({ focusMain: true }), options);
  intro.addEventListener("cancel", (event) => {
    event.preventDefault();
    dismiss({ focusMain: true });
  }, options);
  video.addEventListener("playing", () => window.clearTimeout(startup), options);
  video.addEventListener("ended", () => dismiss({ fade: true }), options);
  video.addEventListener("error", () => dismiss(), options);
  motion.addEventListener("change", () => { if (motion.matches) dismiss(); }, options);
  document.addEventListener("visibilitychange", () => { if (document.hidden) dismiss(); }, options);

  intro.showModal();
  try {
    sessionStorage.setItem(seenKey, "1");
  } catch {
    // The intro can still finish normally when session storage is unavailable.
  }

  startup = window.setTimeout(dismiss, 1150);
  deadline = window.setTimeout(dismiss, 4300);
  video.poster = `${asset}.webp${revision}`;
  video.src = `${asset}.mp4${revision}`;
  video.muted = true;
  video.play().catch(() => dismiss());
})();
