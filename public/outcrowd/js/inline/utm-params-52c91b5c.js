  (function () {
    const utmFields = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

    function storeUTMParams() {
      const params = new URLSearchParams(window.location.search);
      utmFields.forEach(field => {
        const value = params.get(field);
        if (value) {
          localStorage.setItem(field, value);
        }
      });
    }

    function applyUTMParams() {
      utmFields.forEach(field => {
        const input = document.getElementById(field);
        const stored = localStorage.getItem(field);
        if (input && stored) {
          input.value = stored;
        }
      });
    }

    document.addEventListener("DOMContentLoaded", () => {
      storeUTMParams();
      applyUTMParams();
    });
  })();
