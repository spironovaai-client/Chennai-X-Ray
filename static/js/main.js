(() => {
  const header = document.querySelector(".site-header");
  const topButton = document.querySelector(".back-to-top");
  const ring = topButton.querySelector("circle");
  const homeNav = document.querySelector("[data-home-nav]");
  const homeSections = [...(homeNav?.querySelectorAll("a") ?? [])].map((link) => ({
    link, section: document.getElementById(link.hash.slice(1)),
  })).reverse();
  let activeHomeLink;
  let scrollFrame;

  function updateHomeNav() {
    if (!homeNav) return;
    const boundary = homeNav.getBoundingClientRect().bottom + 35;
    const current = homeSections.find(({ section }) => section?.getBoundingClientRect().top <= boundary)?.link;
    if (current === activeHomeLink) return;
    activeHomeLink?.removeAttribute("aria-current");
    current?.setAttribute("aria-current", "location");
    activeHomeLink = current;
  }

  function updateScrollControls() {
    const position = Math.max(window.scrollY, 0);
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    header.classList.toggle("is-scrolled", position > 43);
    topButton.hidden = position < 620;
    updateHomeNav();
    ring.style.strokeDasharray = `${scrollable ? (position / scrollable) * 100 : 0} 100`;
    scrollFrame = null;
  }

  window.addEventListener("scroll", () => {
    scrollFrame ??= requestAnimationFrame(updateScrollControls);
  }, { passive: true });
  window.addEventListener("resize", updateScrollControls);
  updateScrollControls();

  topButton.addEventListener("click", () => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
    document.querySelector(".skip-link").focus({ preventScroll: true });
  });

  const mobileNav = document.querySelector("#mobile-navigation");
  const menuTrigger = document.querySelector(".menu-trigger");
  mobileNav.addEventListener("show.bs.offcanvas", () => menuTrigger.setAttribute("aria-expanded", "true"));
  mobileNav.addEventListener("hidden.bs.offcanvas", () => menuTrigger.setAttribute("aria-expanded", "false"));
  matchMedia("(min-width: 1121px)").addEventListener("change", (event) => {
    if (event.matches) window.bootstrap?.Offcanvas.getInstance(mobileNav)?.hide();
  });

  document.querySelectorAll(".site-photo img").forEach((img) => {
    const reportMissing = () => img.closest(".site-photo").classList.add("is-missing");
    img.addEventListener("error", reportMissing, { once: true });
    if (img.complete && !img.naturalWidth) reportMissing();
  });
})();
