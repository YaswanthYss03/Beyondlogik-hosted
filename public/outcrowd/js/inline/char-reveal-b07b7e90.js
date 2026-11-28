  if (window.innerWidth >= 767) {
    document.addEventListener('DOMContentLoaded', function () {
      let typeSplit2 = new SplitType('[animate-2]', {
        types: 'lines, words, chars',
        tagName: 'span'
      });

      gsap.from('[animate-2] .char', {
        opacity: 0,
        duration: 2,
        ease: 'power2.out',
        stagger: 0.05,

        scrollTrigger: {
          trigger: '[animate-2]',
          start: 'top 90%',
          end: 'bottom 20%',
          scrub: true
        }
      });
    });
  }
