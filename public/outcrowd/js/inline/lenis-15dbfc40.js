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
//    window.addEventListener('load', () => {
    //  if (window.innerWidth > 767) {
    //    setTimeout(() => {
      //    lenis.scrollTo(0, {
      //      immediate: true
       //   });
      //  }, 0);
    //  }
  //  });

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
