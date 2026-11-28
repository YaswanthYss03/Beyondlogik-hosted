  document.addEventListener('DOMContentLoaded', function () {
    const burgerWrap = document.querySelector('.burger-wrap');
    const logoWhite = document.querySelector('.logo-white');
    const logoBlack = document.querySelector('.logo-black');

    // Функция для переключения стилей
    function toggleLogoStyles() {
      const isActive = logoWhite.style.opacity === '100';

      if (isActive) {
        // Сброс стилей при втором клике
        logoWhite.style.opacity = '';
        logoWhite.style.zIndex = '';
        logoBlack.style.opacity = '';
        logoBlack.style.zIndex = '';
      } else {
        // Установка стилей при первом клике
        logoWhite.style.opacity = '100';
        logoWhite.style.zIndex = '3';
        logoBlack.style.opacity = '0';
        logoBlack.style.zIndex = '2';
      }
    }

    // Привязка события клика к burgerWrap
    burgerWrap.addEventListener('click', toggleLogoStyles);
  });
