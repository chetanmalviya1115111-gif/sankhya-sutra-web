/* ==========================================================================
   SANKHYA SUTRA - Interactive Script
   Lightweight vanilla JavaScript for navigation, scroll reveal, and slider
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Dynamic Footer Year ---------- */
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------- Mobile Navigation ---------- */
  const siteHeader = document.querySelector(".site-header");
  const navToggle = document.querySelector(".nav-toggle");
  const navMenu = document.getElementById("nav-menu");

  function setMenuState(isOpen) {
    if (!navToggle || !navMenu) return;
    navToggle.classList.toggle("is-open", isOpen);
    navMenu.classList.toggle("is-open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation menu" : "Open navigation menu"
    );
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", function () {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      setMenuState(!isOpen);
    });

    navMenu.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setMenuState(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
        setMenuState(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (
        navToggle.getAttribute("aria-expanded") === "true" &&
        siteHeader &&
        !siteHeader.contains(event.target)
      ) {
        setMenuState(false);
      }
    });

    window.addEventListener(
      "resize",
      function () {
        if (window.innerWidth >= 768 && navToggle.getAttribute("aria-expanded") === "true") {
          setMenuState(false);
        }
      },
      { passive: true }
    );
  }

  /* ---------- Subtle Scroll Reveal (IntersectionObserver) ---------- */
  const revealElements = document.querySelectorAll(".reveal");

  if (revealElements.length > 0) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealElements.forEach(function (el) {
        el.classList.add("is-visible");
      });
    } else {
      document.documentElement.classList.add("js-ready");

      const revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.12,
          rootMargin: "0px 0px -24px 0px"
        }
      );

      revealElements.forEach(function (el) {
        revealObserver.observe(el);
      });
    }
  }

  /* ---------- Why Sankhya Sutra Horizontal Card Slider ---------- */
  const sliderTrack = document.getElementById("benefits-slider");
  const prevBtn = document.querySelector(".slider-prev");
  const nextBtn = document.querySelector(".slider-next");
  const dotsContainer = document.getElementById("slider-dots");

  if (sliderTrack) {
    const cards = Array.from(sliderTrack.querySelectorAll(".benefit-card"));
    const dots = [];
    let rafPending = false;

    function getStepSize() {
      if (cards.length === 0) return 300;
      const styles = window.getComputedStyle(sliderTrack);
      const gap = parseFloat(styles.columnGap || styles.gap || "20") || 20;
      return cards[0].offsetWidth + gap;
    }

    function scrollToOffset(leftPos) {
      sliderTrack.scrollTo({
        left: leftPos,
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    }

    function updateSliderUI() {
      const scrollLeft = sliderTrack.scrollLeft;
      const maxScroll = Math.max(0, sliderTrack.scrollWidth - sliderTrack.clientWidth);

      if (prevBtn) {
        prevBtn.disabled = scrollLeft <= 4;
      }
      if (nextBtn) {
        nextBtn.disabled = scrollLeft >= maxScroll - 4;
      }

      if (dots.length > 0 && cards.length > 0) {
        let activeIndex = 0;
        let smallestDistance = Infinity;

        cards.forEach(function (card, index) {
          const distance = Math.abs(card.offsetLeft - scrollLeft);
          if (distance < smallestDistance) {
            smallestDistance = distance;
            activeIndex = index;
          }
        });

        dots.forEach(function (dot, index) {
          const isActive = index === activeIndex;
          dot.classList.toggle("is-active", isActive);
          dot.setAttribute("aria-current", isActive ? "true" : "false");
          cards[index].classList.toggle("is-current", isActive);
        });
      }
    }

    if (dotsContainer && cards.length > 1) {
      cards.forEach(function (card, index) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "slider-dot" + (index === 0 ? " is-active" : "");
        dot.setAttribute("aria-label", "Go to benefit card " + (index + 1));
        dot.setAttribute("aria-current", index === 0 ? "true" : "false");
        dot.addEventListener("click", function () {
          scrollToOffset(card.offsetLeft);
        });
        dotsContainer.appendChild(dot);
        dots.push(dot);
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        scrollToOffset(Math.max(0, sliderTrack.scrollLeft - getStepSize()));
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        scrollToOffset(sliderTrack.scrollLeft + getStepSize());
      });
    }

    sliderTrack.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollToOffset(sliderTrack.scrollLeft + getStepSize());
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollToOffset(Math.max(0, sliderTrack.scrollLeft - getStepSize()));
      }
    });

    sliderTrack.addEventListener(
      "scroll",
      function () {
        if (!rafPending) {
          rafPending = true;
          window.requestAnimationFrame(function () {
            updateSliderUI();
            rafPending = false;
          });
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "resize",
      function () {
        updateSliderUI();
      },
      { passive: true }
    );

    updateSliderUI();
  }

  /* Load Three.js only as the geometry studio approaches the viewport. */
  const geometryStage = document.querySelector("#geometry-stage");
  if (geometryStage) {
    let geometryStarted = false;
    const studioControls = document.querySelectorAll(".shape-button, .rotation-controls button");
    const status = geometryStage.querySelector("#stage-message");
    studioControls.forEach(button => button.disabled = true);
    const startGeometry = () => {
      if (geometryStarted) return;
      geometryStarted = true;
      status.textContent = "Opening the geometry studio…";
      import("./geometry-scene.js").then(() => {
        if (!geometryStage.classList.contains("has-error")) {
          studioControls.forEach(button => button.disabled = false);
        }
      }).catch(() => {
        geometryStage.classList.add("has-error");
        const stageMessage = geometryStage.querySelector("#stage-message");
        if (stageMessage) stageMessage.textContent = "The interactive model could not start on this device. The rest of the site is ready to use.";
      });
    };

    if (location.protocol === "file:") {
      status.textContent = "For 3D, run start-site.bat and open the local preview. The maths games work here offline.";
    } else if (matchMedia("(max-width: 767px)").matches || navigator.connection?.saveData) {
      const launch = document.createElement("button");
      launch.type = "button";
      launch.className = "studio-launch";
      launch.textContent = "Open 3D studio";
      launch.addEventListener("click", startGeometry, {once: true});
      status.replaceChildren(launch);
    } else if ("IntersectionObserver" in window) {
      const geometryObserver = new IntersectionObserver((entries) => {
        if (entries.some(entry => entry.isIntersecting)) {
          geometryObserver.disconnect();
          startGeometry();
        }
      }, { rootMargin: "220px 0px" });
      geometryObserver.observe(geometryStage);
    } else {
      startGeometry();
    }
  }
})();
