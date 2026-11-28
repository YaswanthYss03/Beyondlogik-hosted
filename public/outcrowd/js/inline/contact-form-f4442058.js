/* outcrowd replica: the original sends this form to Outcrowd's CRM (a Netlify function) behind Cloudflare
   Turnstile. Submission is disabled here so no visitor data leaves the site — connect your own endpoint instead. */
function __ocFormDisabled() {
  console.info('[outcrowd replica] form submission is disabled - nothing was sent');
  return Promise.reject(new Error('form submission disabled in the replica'));
}
  let captchaToken = "";

  function onTurnstileCallback(token) {
    captchaToken = token;
    console.log("Captcha Token:", token);
  }

  function onTurnstileLoad() {
    const container = document.getElementById("turnstile-container");
    if (!container) {
      console.error("Container Turnstile not found!");
      return;
    }

    turnstile.render(container, {
      sitekey: "0x4AAAAAABFkOkes0GAymTea",
      callback: onTurnstileCallback
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("contactForm");
    const submitBtn = form.querySelector(".submit-form");

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      let hasError = false;
      const wrappers = form.querySelectorAll(".required-input-wrapper");

      wrappers.forEach(wrapper => {
        const input = wrapper.querySelector("input");
        const errorBlock = wrapper.querySelector("[input-error]");

        if (!input.value.trim()) {
          errorBlock.style.display = "block";
          hasError = true;
        } else {
          errorBlock.style.display = "none";
        }
      });

      if (hasError) return;

      /* replica: Turnstile check removed */

      const Name = document.getElementById("nameInput").value.trim();
      const Email = document.getElementById("emailInput").value.trim();
      const Budget = document.getElementById("budgetInput").value.trim();
      const Comment = document.getElementById("commentInput").value.trim();

      const utm_source = document.getElementById("utm_source")?.value || "";
      const utm_medium = document.getElementById("utm_medium")?.value || "";
      const utm_campaign = document.getElementById("utm_campaign")?.value || "";
      const utm_term = document.getElementById("utm_term")?.value || "";
      const utm_content = document.getElementById("utm_content")?.value || "";

      submitBtn.textContent = "Please wait...";
      submitBtn.disabled = true;

      __ocFormDisabled( {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          Name,
          Email,
          Budget,
          Comment,
          captchaToken,
          utm_source,
          utm_medium,
          utm_campaign,
          utm_term,
          utm_content
        })
      })
        .then(data => {
          console.log("📨 Success Sending:", data);

          localStorage.setItem("formData", JSON.stringify({
            Name,
            Email,
            Budget,
            Comment
          }));

          window.location.href = "/success";
        })
        .catch(err => {
          console.warn("Send Fail:", err);
          alert("Sending error, try again.");
          submitBtn.textContent = "Submit";
          submitBtn.disabled = false;
        });
    });
  });
