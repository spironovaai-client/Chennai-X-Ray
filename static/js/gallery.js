(() => {
  const gallery = document.querySelector("[data-gallery]");
  if (!gallery) return;

  const dialog = gallery.querySelector("dialog");
  const photo = dialog.querySelector("img");
  const caption = dialog.querySelector("#lightbox-caption");
  const previous = dialog.querySelector(".lightbox-prev");
  const next = dialog.querySelector(".lightbox-next");
  const filters = [...gallery.querySelectorAll("[data-filter]")];
  const cards = [...gallery.querySelectorAll(".gallery-card")];
  let active = 0;
  let opener;
  let touchStart;

  const visibleLinks = () => cards.filter((card) => !card.hidden).map((card) => card.querySelector("a"));

  function render(index) {
    const photos = visibleLinks();
    active = (index + photos.length) % photos.length;
    const link = photos[active];
    photo.src = link.href;
    photo.alt = link.querySelector("img").alt;
    caption.textContent = link.dataset.caption;
    previous.hidden = next.hidden = photos.length < 2;
  }

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      for (const item of filters) item.setAttribute("aria-pressed", String(item === button));
      for (const card of cards) card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
  });
  if (location.hash === "#sample-x-rays") {
    gallery.querySelector('[data-filter="sample"]').click();
  }

  for (const card of cards) {
    const link = card.querySelector("a");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      render(visibleLinks().indexOf(link));
      dialog.showModal();
    });
  }

  previous.addEventListener("click", () => render(active - 1));
  next.addEventListener("click", () => render(active + 1));
  dialog.querySelector(".lightbox-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => opener?.focus());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    render(active + (event.key === "ArrowLeft" ? -1 : 1));
  });
  photo.addEventListener("touchstart", (event) => {
    touchStart = event.changedTouches[0]?.clientX;
  }, { passive: true });
  photo.addEventListener("touchend", (event) => {
    const movement = event.changedTouches[0]?.clientX - touchStart;
    if (Math.abs(movement) > 50) render(active + (movement > 0 ? -1 : 1));
    touchStart = undefined;
  }, { passive: true });
  gallery.querySelector(".gallery-filter").hidden = false;
})();
