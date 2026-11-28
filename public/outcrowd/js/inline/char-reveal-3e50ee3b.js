  document.addEventListener('DOMContentLoaded', function() {
    if (window.innerWidth >= 767) {
      gsap.registerPlugin(ScrollTrigger);

      let typeSplit = new SplitType('[animate-5]', {
        types: 'lines, words, chars',
        tagName: 'span'
      });

      gsap.from('[animate-5] .char', {
        opacity: 0,
        duration: 2,
        ease: 'power1.in',
        stagger: 0.2,

        scrollTrigger: {
          trigger: '[animate-5]',
          start: 'top 90%',
          end: 'bottom 50%',
          scrub: true
        }
      });
    }
  });
