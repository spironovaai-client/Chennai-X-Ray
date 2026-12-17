(() => {
  const { gsap, ScrollTrigger, SplitText, Lenis } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add({
    motion: "(prefers-reduced-motion: no-preference)",
    desktop: "(min-width: 992px) and (pointer: fine)",
    horizontalSteps: "(min-width: 768px)",
  }, ({ conditions }) => {
    if (!conditions.motion) return;
    let lenis;
    let smoothFrame;
    let split;
    let resumeEntrance;

    if (conditions.desktop && Lenis) {
      lenis = new Lenis({ smoothWheel: true, syncTouch: false, lerp: 0.15, anchors: false });
      lenis.on("scroll", ScrollTrigger.update);
      smoothFrame = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(smoothFrame);
    }

    const intro = document.querySelector("[data-home-intro]");
    const hero = document.querySelector(".home-hero");
    if (hero) {
      const accent = hero.querySelector("[data-split]");
      if (SplitText && conditions.desktop) {
        gsap.registerPlugin(SplitText);
        split = SplitText.create(accent, { type: "words", wordsClass: "hero-word", aria: "none" });
      }
      const entrance = gsap.timeline({ paused: Boolean(intro?.open), defaults: { duration: 0.62, ease: "power3.out" } })
        .from(hero.querySelector(".hero-title-main"), { y: 11 }, 0)
        .from(split?.words ?? accent, { y: 14, stagger: 0.04 }, 0.08)
        .from(hero.querySelectorAll(".hero-reveal"), { y: 7, duration: 0.46, stagger: 0.045 }, 0.12)
        .from(hero.querySelector(".home-hero-link"), { y: 12 }, 0.24)
        .fromTo(hero.querySelector(".home-hero-frame__pulse"), { strokeDasharray: 100, strokeDashoffset: 100 }, {
          strokeDashoffset: 0, duration: 1.05, ease: "power2.inOut",
        }, 0.2);
      if (intro?.open) {
        resumeEntrance = () => entrance.play();
        intro.addEventListener("close", resumeEntrance, { once: true });
      }

      if (conditions.desktop) {
        gsap.fromTo(hero.querySelector(".hero-photo img"), { yPercent: -1.7, scale: 1.04 }, {
          yPercent: 1.7, scale: 1.04, ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.4 },
        });
      }
    }

    gsap.utils.toArray("[data-reveal]").forEach((element) => {
      gsap.from(element, { y: 13, duration: 0.53, ease: "power2.out",
        scrollTrigger: { trigger: element, start: "top 94%", once: true } });
    });

    gsap.utils.toArray("[data-home-stagger]").forEach((group) => {
      const items = [...group.children].filter((child) => !child.hasAttribute("aria-hidden"));
      gsap.from(items, { y: 14, duration: 0.52, stagger: 0.065, ease: "power2.out",
        scrollTrigger: { trigger: group, start: "top 94%", once: true } });
    });

    const homeTimeline = document.querySelector("[data-home-progress]");
    if (homeTimeline) {
      const axis = conditions.horizontalSteps ? "scaleX" : "scaleY";
      gsap.fromTo(homeTimeline.querySelector(".home-steps__track span"), { [axis]: 0 }, {
        [axis]: 1, ease: "none",
        scrollTrigger: { trigger: homeTimeline, start: "top 92%", end: "bottom 60%", scrub: 0.38 },
      });
    }

    const sweep = document.querySelector(".home-scan-sweep");
    if (sweep && conditions.desktop) {
      gsap.fromTo(sweep, { yPercent: 0, opacity: 0 }, {
        keyframes: { yPercent: [0, 160, 370], opacity: [0, 0.58, 0] },
        duration: 1.18, ease: "none",
        scrollTrigger: { trigger: sweep.parentElement, start: "top 81%", once: true },
      });
    }

    gsap.utils.toArray(".timeline-progress").forEach((line) => {
      gsap.fromTo(line, { strokeDasharray: 1, strokeDashoffset: 1 }, {
        strokeDashoffset: 0, ease: "none",
        scrollTrigger: { trigger: line.closest("[data-timeline]"), start: "top 95%", end: "bottom 67%", scrub: true },
      });
    });

    return () => {
      if (resumeEntrance) intro.removeEventListener("close", resumeEntrance);
      split?.revert();
      if (smoothFrame) gsap.ticker.remove(smoothFrame);
      lenis?.destroy();
    };
  });
})();
