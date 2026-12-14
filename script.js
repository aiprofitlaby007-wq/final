(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const intro = document.querySelector('.intro-screen');

  // Play the Vaisula International entrance once per browser tab session, including direct story-page visits.
  try {
    const seen = sessionStorage.getItem('vaisulaIntroSeen');
    if (seen || reduceMotion) {
      intro?.remove();
      document.body.classList.add('page-ready');
    } else {
      sessionStorage.setItem('vaisulaIntroSeen', '1');
      window.setTimeout(() => document.body.classList.add('page-ready'), 1250);
      window.setTimeout(() => intro?.remove(), 2600);
    }
  } catch (_) {
    document.body.classList.add('page-ready');
    intro?.remove();
  }

  // Scroll reveals keep the editorial motion understated and accessible.
  const revealItems = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.13, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // Mobile navigation.
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open navigation');
        nav.classList.remove('is-open');
        document.body.classList.remove('menu-open');
      });
    });
  }

  // Current year in the footer.
  document.querySelectorAll('[data-year]').forEach((node) => {
    node.textContent = new Date().getFullYear();
  });

  // Ensure in-page links work smoothly even with a sticky header added later.
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
})();

/* ==========================================
   VAISULA PRODUCT SLIDER - COMPLETE AUTO PLAY
========================================== */

document.addEventListener("DOMContentLoaded", () => {

  const sliders = document.querySelectorAll("[data-use-slider]");

  sliders.forEach((slider) => {

    const track = slider.querySelector("[data-slider-track]");
    const slides = Array.from(track?.children || []);

    const prevBtn = slider.querySelector("[data-slider-prev]");
    const nextBtn = slider.querySelector("[data-slider-next]");
    const dotsContainer = slider.querySelector("[data-slider-dots]");
    const status = slider.querySelector("[data-slider-status]");

    if (!track || !slides.length || !prevBtn || !nextBtn || !dotsContainer) {
      console.error("Vaisula slider: Required HTML elements not found.");
      return;
    }

    let currentPage = 0;
    let visibleSlides = 3;
    let pageStarts = [];
    let autoPlay;

    const slideInterval = 4000;

    function getVisibleSlides() {
      if (window.innerWidth <= 760) return 1;
      if (window.innerWidth <= 1050) return 2;
      return 3;
    }

    function createPages() {
      const oldStart = pageStarts[currentPage] || 0;

      visibleSlides = getVisibleSlides();

      const maxStart = Math.max(0, slides.length - visibleSlides);

      pageStarts = [];

      for (let i = 0; i <= maxStart; i += visibleSlides) {
        pageStarts.push(i);
      }

      if (pageStarts[pageStarts.length - 1] !== maxStart) {
        pageStarts.push(maxStart);
      }

      pageStarts = [...new Set(pageStarts)];

      currentPage = pageStarts.reduce((closest, start, index) => {
        return Math.abs(start - oldStart) <
          Math.abs(pageStarts[closest] - oldStart)
          ? index
          : closest;
      }, 0);

      createDots();
      updateSlider();
    }

    function createDots() {
      dotsContainer.innerHTML = "";

      pageStarts.forEach((_, index) => {
        const dot = document.createElement("button");

        dot.type = "button";
        dot.className = "use-slider-dot";
        dot.setAttribute("aria-label", "Go to slide " + (index + 1));

        dot.addEventListener("click", () => {
          goToPage(index);
        });

        dotsContainer.appendChild(dot);
      });
    }

    function updateSlider() {
      const startIndex = pageStarts[currentPage] || 0;

      const slideWidth = slides[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;

      const moveDistance = startIndex * (slideWidth + gap);

      track.style.transform =
        `translate3d(-${moveDistance}px, 0, 0)`;

      const dots = dotsContainer.querySelectorAll(".use-slider-dot");

      dots.forEach((dot, index) => {
        dot.classList.toggle("is-active", index === currentPage);
        dot.setAttribute(
          "aria-current",
          index === currentPage ? "true" : "false"
        );
      });

      prevBtn.disabled = pageStarts.length <= 1;
      nextBtn.disabled = pageStarts.length <= 1;

      if (status) {
        status.textContent =
          String(currentPage + 1).padStart(2, "0") +
          " / " +
          String(pageStarts.length).padStart(2, "0");
      }
    }

    function goToPage(index) {
      currentPage = (index + pageStarts.length) % pageStarts.length;
      updateSlider();
      restartAutoPlay();
    }

    function nextPage() {
      if (pageStarts.length <= 1) return;

      currentPage = (currentPage + 1) % pageStarts.length;
      updateSlider();
    }

    function previousPage() {
      if (pageStarts.length <= 1) return;

      currentPage =
        (currentPage - 1 + pageStarts.length) % pageStarts.length;

      updateSlider();
      restartAutoPlay();
    }

    function startAutoPlay() {
      clearInterval(autoPlay);

      if (pageStarts.length <= 1) return;

      autoPlay = setInterval(() => {
        if (!document.hidden && !slider.contains(document.activeElement)) {
          nextPage();
        }
      }, slideInterval);
    }

    function stopAutoPlay() {
      clearInterval(autoPlay);
    }

    function restartAutoPlay() {
      startAutoPlay();
    }

    // Arrow buttons
    prevBtn.addEventListener("click", previousPage);

    nextBtn.addEventListener("click", () => {
      nextPage();
      restartAutoPlay();
    });

    // Pause while keyboard focus is inside the slider
    slider.addEventListener("focusin", stopAutoPlay);

    slider.addEventListener("focusout", () => {
      setTimeout(() => {
        if (!slider.contains(document.activeElement)) {
          startAutoPlay();
        }
      }, 0);
    });

    // Pause when browser tab is hidden
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopAutoPlay();
      } else {
        startAutoPlay();
      }
    });

    // Responsive slider
    let resizeTimer;

    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);

      resizeTimer = setTimeout(() => {
        createPages();
        startAutoPlay();
      }, 200);
    });

    // Initialize
    createPages();
    startAutoPlay();

    console.log("Vaisula product slider initialized successfully.");
  });

});
