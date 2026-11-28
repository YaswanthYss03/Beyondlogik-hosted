  if (window.innerWidth >= 767) {
    let typeSplit = new SplitType('[animate]', {
      types: 'lines, words, chars',
      tagName: 'span'
    })

    gsap.from('[animate] .char', {
      opacity: 0,
      duration: 2,
      ease: 'power2.out',
      stagger: 0.05,

      scrollTrigger: {
        trigger: '[animate]',
        start: 'top 90%',
        end: 'bottom 20%',
        scrub: true
      }
    })
  }
