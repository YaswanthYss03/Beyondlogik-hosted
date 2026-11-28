  document.addEventListener('DOMContentLoaded', function () {
    const navNew = document.querySelector('.nav-new');
    const logoWhite = document.querySelector('.logo-white');
    const logoBlack = document.querySelector('.logo-black');
    const sections = document.querySelectorAll('[section-color]');
    const btn = document.querySelector('.nav_link-c.contact.grey');
    const btnTxt = document.querySelector('.nav_link-c.contact.grey .btn-text.opacity-90');
    const navTxt = document.querySelectorAll('.nav-new .footer-nav-link.hover');

    function updateNavStyles() {
      const navRect = navNew.getBoundingClientRect();
      let sectionColor = 'white'; // По умолчанию

      if (window.innerWidth > 767) {
        // Проверка цвета секции только для больших экранов
        sections.forEach(section => {
          const sectionRect = section.getBoundingClientRect();
          if (navRect.top >= sectionRect.top && navRect.bottom <= sectionRect.bottom) {
            sectionColor = section.getAttribute('section-color');
          }
        });

        if (sectionColor === 'black') {
          navNew.style.backgroundColor = 'rgba(25, 25, 25, 0.55)'; // Beyondlogik: translucent glass
        } else {
          navNew.style.backgroundColor = 'rgba(250, 250, 250, 0.62)';
        }
      }

      // Применение стилей в зависимости от ширины экрана
      if (window.innerWidth <= 767) {
        // Проверка цвета секции для мобильных устройств
        sections.forEach(section => {
          const sectionRect = section.getBoundingClientRect();
          if (navRect.top >= sectionRect.top && navRect.bottom <= sectionRect.bottom) {
            sectionColor = section.getAttribute('section-color');
          }
        });

        if (sectionColor === 'black') {
          logoWhite.style.opacity = '100';
          logoWhite.style.zIndex = '3';
          logoBlack.style.opacity = '0';
          logoBlack.style.zIndex = '2';
        } else {
          logoWhite.style.opacity = '0';
          logoWhite.style.zIndex = '2';
          logoBlack.style.opacity = '100';
          logoBlack.style.zIndex = '3';
        }
      } else {
        // Стили для больших экранов
        if (sectionColor === 'black') {
          logoWhite.style.opacity = '100';
          logoWhite.style.zIndex = '3';
          logoBlack.style.opacity = '0';
          logoBlack.style.zIndex = '2';
        } else {
          logoWhite.style.opacity = '0';
          logoWhite.style.zIndex = '2';
          logoBlack.style.opacity = '100';
          logoBlack.style.zIndex = '3';
        }
      }

      // Beyondlogik: phones colour the whole bar (beyondlogik.css) by the section underneath
      navNew.closest('.header-wrapper')?.classList.toggle('bl-light', sectionColor !== 'black');

      // Обновление стилей кнопок и текста
      if (sectionColor === 'black') {
        btn.style.backgroundColor = '#404040';
        btnTxt.style.color = '#fff';
        navTxt.forEach(element => {
          element.style.color = '#fff';
        });
      } else {
        btn.style.backgroundColor = '#E5E5E5';
        btnTxt.style.color = '#080808';
        navTxt.forEach(element => {
          element.style.color = '#080808';
        });
      }
    }

    // Запускаем проверку при загрузке страницы
    updateNavStyles();

    // Обновляем стили при прокрутке
    window.addEventListener('scroll', updateNavStyles);

    // Обновляем стили при изменении размера окна
    window.addEventListener('resize', updateNavStyles);
  });
