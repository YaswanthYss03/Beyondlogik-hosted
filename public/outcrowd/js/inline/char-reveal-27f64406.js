  document.addEventListener('DOMContentLoaded', function() {
    if (window.innerWidth >= 766) {
      let typeSplit3 = new SplitType('[animate]', {
        types: 'lines, words, chars',
        tagName: 'span'
      });

      let observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            gsap.from(entry.target.querySelectorAll('.line'), {
              opacity: 0,
              duration: 2.1,
              ease: 'power2.inOut',
              stagger: 0.3,
            });
          }
        });
      }, {
        threshold: 0.05 // Срабатывание, когда 10% элемента видимо
      });

      document.querySelectorAll('[animate]').forEach(element => {
        observer.observe(element);
      });
    }
  });
