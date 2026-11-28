  const magnets2 = document.querySelectorAll('.social-footer-wrap');
  const strength2 = 10; // Сила магнитного эффекта

  magnets2.forEach(magnet => {
    magnet.addEventListener('mousemove', (e) => {
      const magnetRect = magnet.getBoundingClientRect();
      const magnetX = magnetRect.left + magnetRect.width / 2;
      const magnetY = magnetRect.top + magnetRect.height / 2;

      const mouseX = e.clientX;
      const mouseY = e.clientY;

      const distX = (mouseX - magnetX) / magnetRect.width * strength2;
      const distY = (mouseY - magnetY) / magnetRect.height * strength2;

      magnet.style.transform = `translate(${distX}px, ${distY}px)`;
    });

    magnet.addEventListener('mouseleave', () => {
      magnet.style.transform = 'translate(0, 0)';
    });
  });
