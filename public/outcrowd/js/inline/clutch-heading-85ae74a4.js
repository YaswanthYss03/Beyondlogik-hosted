  document.addEventListener('DOMContentLoaded', function() {
    if (window.innerWidth > 767) {
      // Устанавливаем начальные стили для элементов
      const heading2 = document.querySelector('.heading-2.text-align-center.size');
      const iconFullIcon = document.querySelector('.icon-clutch-full-icon');
      const firstLineTestimonial = document.querySelector('.first-line-testimoniall');
      const iconSmall = document.querySelector('.icon-clutch-small');
      const headingWrapTestimonial = document.querySelector('.heading-wrap-testimoniall');
      const iconFull = document.querySelector('.icon-clutch-full');

      function setInitialStyles() {
        heading2.style.width = '19.5rem';
        heading2.style.opacity = '1';

        iconFullIcon.style.opacity = '0';

        firstLineTestimonial.style.height = '4vw';
        firstLineTestimonial.style.transform = 'scale(1)';
        firstLineTestimonial.style.opacity = '1';

        iconSmall.style.opacity = '1';

        headingWrapTestimonial.style.width = '33rem';

        iconFull.style.width = '3.875vw';
        iconFull.style.opacity = '1';
      }

      function animateStyles() {
        heading2.style.width = '0rem';
        heading2.style.opacity = '0';
        heading2.style.transition = 'width 0.5s ease, opacity 0.4s ease';

        iconFullIcon.style.opacity = '1';
        iconFullIcon.style.transition = 'opacity 0.7s ease';

        firstLineTestimonial.style.height = '0vw';
        firstLineTestimonial.style.transform = 'scale(0.4)';
        firstLineTestimonial.style.opacity = '0';
        firstLineTestimonial.style.transition = 'height 0.7s ease, transform 0.7s ease, opacity 0.3s ease';

        iconSmall.style.opacity = '0';
        iconSmall.style.transition = 'opacity 0.5s ease';

        headingWrapTestimonial.style.width = '4rem';
        headingWrapTestimonial.style.transition = 'width 0.7s ease';

        iconFull.style.width = '16.6vw';
        iconFull.style.opacity = '1';
        iconFull.style.transition = 'width 0.7s ease, opacity 0.7s ease';
      }

      setInitialStyles();

      let lastScrollTop = 0;

      window.addEventListener('scroll', function() {
        const headerBlock = document.querySelector('.header-block');
        const rect = headerBlock.getBoundingClientRect();
        const windowHeight = window.innerHeight;
        const scrollTop = window.scrollY;

        if (rect.top <= windowHeight / 5 && rect.bottom >= windowHeight / 5) {
          if (scrollTop > lastScrollTop) {
            // Скролл вниз
            animateStyles();
          } else {
            // Скролл вверх
            setInitialStyles();
          }
        }

        lastScrollTop = scrollTop;
      });
    }
  });
