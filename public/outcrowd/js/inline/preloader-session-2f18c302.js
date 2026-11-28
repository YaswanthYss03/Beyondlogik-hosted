document.addEventListener('DOMContentLoaded', () => {
    const preloader = document.getElementById('preloader');
    const startPreloader = document.getElementById('startPreloader');

    // Функция для скрытия прелодера
    function hidePreloader() {
        if (preloader) {
            preloader.style.display = 'none';
        }
    }

    // Обработчик события перед закрытием/перезагрузкой страницы
    window.addEventListener('beforeunload', (event) => {
        if (!event.target.activeElement.hasAttribute('internal-link')) {
            sessionStorage.setItem('preloaderClicked', 'false');
        }
    });

    // Проверяем, был ли уже выполнен автоклик по кнопке
    if (!sessionStorage.getItem('preloaderClicked') || sessionStorage.getItem('preloaderClicked') === 'false') {
        // Если нет, нажимаем кнопку
        if (startPreloader) {
            startPreloader.click();
        }
        // Устанавливаем флаг в сессионное хранилище
        sessionStorage.setItem('preloaderClicked', 'true');
    } else {
        // Если был клик, скрываем прелодер
        hidePreloader();
    }

    // Обрабатываем внутренние ссылки
    document.addEventListener('click', (event) => {
        if (event.target.matches('[internal-link]')) {
            hidePreloader();
        }
    });
});
