  document.querySelectorAll('.stat-left').forEach(button => {
    const explode = button.querySelector('.explode');
    const btnTxt = button.querySelector('.stat-number-block');

    button.addEventListener('mousemove', (e) => {
      const rect = button.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      explode.style.left = `${x}px`;
      explode.style.top = `${y}px`;
      explode.style.transform = 'scale(140)';
      btnTxt.style.color = 'white';
    });

    button.addEventListener('mouseleave', () => {
      explode.style.transform = 'scale(.1)';
      btnTxt.style.color = '#080808';

    });
  });
