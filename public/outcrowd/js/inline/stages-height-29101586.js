function checkHeight() {
    const element = document.querySelector('.cards-cases-left-wrap');

    if (window.innerHeight >= 800 && window.innerHeight <= 840) {
        element.classList.add('height');
    } else {
        element.classList.remove('height');
    }
}

window.addEventListener('load', checkHeight);

window.addEventListener('resize', checkHeight);
