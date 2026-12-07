  function checkScaleAndSetOpacity() {
    document.querySelectorAll('.explode').forEach(explode => {
      // Получаем текущую трансформацию элемента
      const transform = window.getComputedStyle(explode).transform;

      if (transform !== 'none') {
        // Извлекаем значение scale из матрицы трансформации
        const matrixValues = transform.match(/matrix.*\((.+)\)/)[1].split(', ');
        const scaleX = parseFloat(matrixValues[0]);

        // Проверяем значение scale и устанавливаем opacity
        if (scaleX <= 0.1) {
          explode.style.opacity = '0';
        } else {
          explode.style.opacity = '1';
        }
      }
    });
  }

  // Beyondlogik: the original checked every 100 ms for the whole visit, forcing the browser to recalculate styles even on
  // phones. The scale only changes while a button is hovered, so check for a short while after the pointer moves.
  (function () {
    let until = 0, running = false;
    function watch() {
      until = performance.now() + 1500;
      if (running) return;
      running = true;
      (function tick() {
        checkScaleAndSetOpacity();
        if (performance.now() < until) setTimeout(tick, 100);
        else running = false;
      })();
    }
    window.addEventListener('load', watch);
    document.addEventListener('mouseover', watch, { passive: true });
    document.addEventListener('mouseout', watch, { passive: true });
  })();
