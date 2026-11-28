  document.addEventListener('DOMContentLoaded', function() {
    if (window.innerWidth >= 767) {
      gsap.registerPlugin(ScrollTrigger);

      let typeSplit = new SplitType('[animate-3]', {
        types: 'lines, words, chars',
        tagName: 'span'
      });

      gsap.from('[animate-3] .char', {
        opacity: 0,
        duration: 2,
        ease: 'power1.in',
        stagger: 0.2,

        scrollTrigger: {
          trigger: '[animate-3]',
          start: 'top 90%',
          end: 'bottom 80%',
          scrub: true
        }
      });
    }
  });
