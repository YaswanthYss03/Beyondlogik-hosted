  const swiperSlides = document.querySelectorAll('.swiper-slide');

  swiperSlides.forEach(slide => {
    slide.style.width = '600px';
  });

  swiperSlides.forEach(slide => {
    const hoverIcon = slide.querySelector('.hover-icon');

    slide.addEventListener('mouseenter', () => {


      slide.style.transition = 'background-color 0.7s ease, color 0.3s ease';
      slide.style.backgroundColor = '#080808';
      slide.style.color = '#FFFFFF';
    });

    slide.addEventListener('mouseleave', () => {



      slide.style.transition = 'background-color 0.7s ease, color 0.3s ease';
      slide.style.backgroundColor = '#F5F5F5';
      slide.style.color = '#080808';
    });
  });
  // Swiper
  let swiper = new Swiper('.swiper', {
    speed: 2100,
    slidesPerView: 1,
    spaceBetween: 14,
    allowTouchMove: true,
    loop: true,
    autoplay: false, 
    mousewheel: {
      forceToAxis: true, // Позволяет вертикальной прокрутке не влиять на горизонтальный слайдер
      sensitivity: 1, // Настройка чувствительности прокрутки
    }, 
    keyboard: true, 
    simulateTouch: true, // Включает симуляцию касаний для десктопов
    touchRatio: 1, // Коэффициент чувствительности тачпада
    touchAngle: 45,

    breakpoints: {
      767: {
        slidesPerView: 2.25,
        spaceBetween: 10,
      },
    }
  });
