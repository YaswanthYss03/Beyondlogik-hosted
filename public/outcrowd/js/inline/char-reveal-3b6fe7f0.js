  if (window.innerWidth >= 767) {
    document.addEventListener('DOMContentLoaded', function () {
      let typeSplit2 = new SplitType('[animate-5]', {
        types: 'lines, words, chars',
        tagName: 'span'
      });

      gsap.from('[animate-5] .char', {
        opacity: 0,
        duration: 2,
        ease: 'power2.out',
        stagger: 0.05,

        scrollTrigger: {
          trigger: '[animate-5]',
          start: 'top 90%',
          end: 'bottom 20%',
          scrub: true
        }
      });
    });
  }
