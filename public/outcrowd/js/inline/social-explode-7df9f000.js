  document.querySelectorAll('.social-footer').forEach(button => {
    const explode = button.querySelector('.explode');
   

    button.addEventListener('mousemove', (e) => {
      const rect = button.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      explode.style.left = `${x}px`;
      explode.style.top = `${y}px`;
      explode.style.transform = 'scale(20)';
      
    });

    button.addEventListener('mouseleave', () => {
      explode.style.transform = 'scale(.1)';
      
    });
  });
