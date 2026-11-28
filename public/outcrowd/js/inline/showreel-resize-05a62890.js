  document.addEventListener('scroll', function() {
    if (window.innerWidth > 767) {
      const homeElement = document.querySelector('.showreal-home');
      const videoElement = document.querySelector('.show-real-video');
      const lap = document.querySelector('.lap-top-bg');
      const triggerSection = document.querySelector('.section.hero.home');
      const sectionHeight = triggerSection.offsetHeight;
      const scrollPosition = window.scrollY;

      const scrollFraction = scrollPosition / sectionHeight;

      let startSize = (window.innerWidth >= 1921) ? 60 : 48;
      let endSize = 100;

      if (scrollFraction <= 0.20) {
        homeElement.style.width = `${startSize}%`;
        homeElement.style.borderRadius = '1.7vw';
        videoElement.style.borderRadius = '1.2vw';
        lap.style.borderRadius = '1.7vw';
      } else if (scrollFraction > 0.20 && scrollFraction <= 0.33) {
        const newSize = startSize + ((endSize - startSize) * ((scrollFraction - 0.20) / 0.13));

        // Расчет нового значения для радиусов
        const newBorderRadiusHomeLap = 1.7 - (1.7 * ((scrollFraction - 0.20) / 0.13));
        const newBorderRadiusVideo = 1.2 - (1.2 * ((scrollFraction - 0.20) / 0.13));

        homeElement.style.width = `${newSize}%`;
        homeElement.style.borderRadius = `${newBorderRadiusHomeLap}vw`;
        videoElement.style.borderRadius = `${newBorderRadiusVideo}vw`;
        lap.style.borderRadius = `${newBorderRadiusHomeLap}vw`;
      } else {
        homeElement.style.width = `${endSize}%`;
        homeElement.style.borderRadius = '0vw';
        videoElement.style.borderRadius = '0vw';
        lap.style.borderRadius = '0vw';
      }
    }
  });
