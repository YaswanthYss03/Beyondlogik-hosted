let lastScrollTop = 0;

document.addEventListener("scroll", () => {
  const screenWidth = window.innerWidth;
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

  if (screenWidth > 767) {
    if (scrollTop > lastScrollTop) {
      // Скролл вниз
      document.querySelector('.header-btn-wrap').style.transition = 'width 0.7s ease';
      document.querySelector('.header-btn-wrap').style.width = '16rem';

      document.querySelector('.nav-link-wrap').style.transition = 'transform 0.7s ease, width 0.7s ease, opacity 0.7s ease';
      document.querySelector('.nav-link-wrap').style.transform = 'scale(0.6)';
      document.querySelector('.nav-link-wrap').style.width = '0rem';
      document.querySelector('.nav-link-wrap').style.opacity = '0';

      document.querySelector('.nav-new').style.transition = 'width 0.7s ease';
      document.querySelector('.nav-new').style.width = '24rem';

      document.querySelector('.nav_link-c.contact.grey').style.transition = 'transform 0.7s ease, opacity 0.7s ease';
      document.querySelector('.nav_link-c.contact.grey').style.transform = 'scale(1)';
      document.querySelector('.nav_link-c.contact.grey').style.opacity = '1';
    } else {
      // Скролл вверх
      document.querySelector('.header-btn-wrap').style.transition = 'width 0.7s ease';
      document.querySelector('.header-btn-wrap').style.width = '7rem';

      document.querySelector('.nav-link-wrap').style.transition = 'transform 0.7s ease, width 0.7s ease, opacity 0.7s ease';
      document.querySelector('.nav-link-wrap').style.transform = 'scale(1)';
      document.querySelector('.nav-link-wrap').style.width = '28rem'; // Beyondlogik: fits Products · Services · Insights · About us · Sirpi
      document.querySelector('.nav-link-wrap').style.opacity = '1';

      document.querySelector('.nav-new').style.transition = 'width 0.7s ease';
      document.querySelector('.nav-new').style.width = 'calc(41.25rem + var(--bl-nav-extra))';

      document.querySelector('.nav_link-c.contact.grey').style.transition = 'transform 0.7s ease, opacity 0.7s ease';
      document.querySelector('.nav_link-c.contact.grey').style.transform = 'scale(0.6)';
      document.querySelector('.nav_link-c.contact.grey').style.opacity = '0';
    }

    // Обновляем последнюю позицию скролла
    lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
  }
});
