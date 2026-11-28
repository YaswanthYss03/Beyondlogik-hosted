  function checkScaleAndSetOpacity() {
    document.querySelectorAll('.explode').forEach(explode => {
      const transform = window.getComputedStyle(explode).transform;

      if (transform !== 'none') {
        const matrixValues = transform.match(/matrix.*\((.+)\)/)[1].split(', ');
        const scaleX = parseFloat(matrixValues[0]);

        if (scaleX <= 0.1) {
          explode.style.opacity = '0';
        } else {
          explode.style.opacity = '1';
        }
      }
    });
  }

  window.addEventListener('load', checkScaleAndSetOpacity);
  setInterval(checkScaleAndSetOpacity, 100);
