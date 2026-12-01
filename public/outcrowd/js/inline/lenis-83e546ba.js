  document.addEventListener('DOMContentLoaded', () => {
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.7,
      gestureOrientation: 'vertical',
      normalizeWheel: false,
      smoothTouch: false
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    // Сброс прокрутки при загрузке страницы
    // Beyondlogik: a link to a section (e.g. /products#calcubill from the footer, /cookie-policy#cookie) opens at that
    // section, below the fixed header (its scroll-margin-top); any other page still starts at the top.
    window.addEventListener('load', () => {
      if (window.innerWidth > 767) {
        setTimeout(() => {
          let target = null;
          try { target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { target = null; }
          if (target) {
            lenis.scrollTo(target, { immediate: true, offset: -(parseFloat(getComputedStyle(target).scrollMarginTop) || 96) });
          } else {
            lenis.scrollTo(0, {
              immediate: true
            });
          }
        }, 0);
      }
    });

    // Управление Lenis с помощью кнопок
    document.querySelectorAll("[data-lenis-start]").forEach(el => {
      el.addEventListener("click", () => lenis.start());
    });

    document.querySelectorAll("[data-lenis-stop]").forEach(el => {
      el.addEventListener("click", () => lenis.stop());
    });

    document.querySelectorAll("[data-lenis-toggle]").forEach(el => {
      el.addEventListener("click", function() {
        this.classList.toggle("stop-scroll");
        if (this.classList.contains("stop-scroll")) {
          lenis.stop();
        } else {
          lenis.start();
        }
      });
    });
  });
