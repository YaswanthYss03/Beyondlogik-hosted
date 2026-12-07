/* eslint-disable */
// /contact-us
// Generated from the original outcrowd.io markup (tools/outcrowd-replica/generate.mjs): classes, data-w-id anchors used by the
// Webflow interaction engine and initial inline styles are kept exactly.
export default function Main() {
  return (
    <>
    <div className="main">
      <div section-color="white" className="contact-heaight">
        <section data-w-id="a7cd9684-7712-b1ab-07ca-88ee417690b6" className="section is-contact">
          <div className="container is-full">
            <div className="contact-wrap">
              <div className="contact-form-block">
                <div className="form-contact-heading-block">
                  <h1 className="conatact-heading">Let's talk!</h1>
                  <div className="b1 grey-2 max-w-349 set-form">
                    {"Want a demo, a pilot or just a good conversation? Fill in the form or send us a "}
                    <a href="mailto:info@beyondlogik.com" className="link">direct email</a>
                  </div>
                </div>
                <div className="contact-form-wrapper">
                  <form id="contactForm" className="contact-form" {...({ toolname: "contact_beyondlogik", tooldescription: "Send a message to Beyondlogik: ask for a product demo or a pilot, propose a partnership, or ask anything else. The visitor reviews it and presses Submit; Beyondlogik replies by email." } as Record<string, string>)}>
                    <div className="inputs-block">
                      <div className="required-input-wrapper">
                        <input type="text" id="nameInput" placeholder="Your Name" name="Name" className="input" {...({ toolparamdescription: "The visitor’s full name (required)" } as Record<string, string>)} />
                        <div input-error="" className="input-error-message">Please fill in this field.</div>
                      </div>
                      <div className="required-input-wrapper">
                        <input type="email" id="emailInput" placeholder="Email" name="Email" className="input" {...({ toolparamdescription: "The visitor’s email address, where Beyondlogik will reply (required)" } as Record<string, string>)} />
                        <div input-error="" className="input-error-message">Please fill in this field.</div>
                      </div>
                      <select id="budgetInput" name="Budget" className="input select" {...({ toolparamdescription: "What the message is about" } as Record<string, string>)}>
                        <option value="Not specified">What brings you here?</option>
                        <option value="Product demo">A product demo</option>
                        <option value="Pilot">A pilot</option>
                        <option value="Partnership">A partnership</option>
                        <option value="Other">Something else</option>
                      </select>
                      <textarea id="commentInput" placeholder="Message" name="Comment" className="input text-area" {...({ toolparamdescription: "The message: what the visitor needs, for which product, team or institution" } as Record<string, string>)} />
                      <div className="turnstile-embed w-embed" dangerouslySetInnerHTML={{ __html: "<div id=\"turnstile-container\"></div>" }} />
                    </div>
                    <div className="utm-inputs">
                      <input type="hidden" name="utm_source" id="utm_source" className="utm-input" />
                      <input type="hidden" name="utm_medium" id="utm_medium" className="utm-input" />
                      <input type="hidden" name="utm_campaign" id="utm_campaign" className="utm-input" />
                      <input type="hidden" name="utm_term" id="utm_term" className="utm-input" />
                      <input type="hidden" name="utm_content" id="utm_content" className="utm-input" />
                    </div>
                    <button type="submit" className="submit-form">Submit</button>
                    <p className="bl-form-privacy">We use your details only to reply to you. See our <a href="/privacy-policy">Privacy Policy</a>.</p>
                    <div id="contactFormStatus" role="status" aria-live="polite" className="b1" style={{ display: 'none', marginTop: 16 }} />
                  </form>
                  <div className="form-js w-embed w-script" dangerouslySetInnerHTML={{ __html: "\n\n<!-- Cloudflare Turnstile -->\n" }} />
                </div>
              </div>
              <div className="contact-book-a-call">
                <div className="book_a_call w-embed" dangerouslySetInnerHTML={{ __html: "<!-- Calendly link widget begin -->\n<a id=\"demoButton\" class=\"book_a_call\" href=\"#contactForm\" aria-label=\"Book a demo: fill in the form\" onclick=\"var n=document.getElementById('nameInput');if(n){event.stopPropagation();document.getElementById('budgetInput').value='Product demo';n.scrollIntoView({block:'center'});n.focus({preventScroll:true});return false;}\"></a>\n<!-- Calendly link widget end -->" }} />
                <div className="hide w-embed w-script" />
                <div className="btn-book-text-wrap">
                  <div className="btn-book-text">Book a demo</div>
                  <img src="/outcrowd/svg/667a7576_arrow-white.svg" loading="lazy" alt="" className="arrow" width="25" height="24" data-sized="" />
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="section location">
          <div className="container is-big contact">
            <div className="location-wrap">
              <div className="location-left">
                <div className="main-info-location-wrap">
                  <h3 className="heading-3 text-align-center">Coimbatore</h3>
                  <a href="https://www.google.com/maps/search/?api=1&query=Coimbatore%2C+Tamil+Nadu%2C+India" target="_blank" rel="noopener noreferrer" className="link-location">Coimbatore, Tamil Nadu</a>
                  <a href="https://www.google.com/maps/search/?api=1&query=Coimbatore%2C+Tamil+Nadu%2C+India" target="_blank" rel="noopener noreferrer" className="link-location _2">India</a>
                  <a href="tel:+919159441887" className="phone w-inline-block">
                    <img src="/outcrowd/svg/669fadb0_Arrow-contact.svg" loading="lazy" alt="" className="icon" width="40" height="40" data-sized="" />
                    <div>+91 9159441887</div>
                  </a>
                </div>
                <div className="main-info-location-wrap bl-office-2">
                  <h3 className="heading-3 text-align-center">Madurai</h3>
                  <a href="https://www.google.com/maps/search/?api=1&query=Madurai%2C+Tamil+Nadu%2C+India" target="_blank" rel="noopener noreferrer" className="link-location">Madurai, Tamil Nadu</a>
                  <a href="https://www.google.com/maps/search/?api=1&query=Madurai%2C+Tamil+Nadu%2C+India" target="_blank" rel="noopener noreferrer" className="link-location _2">India</a>
                  <a href="tel:+918608084220" className="phone w-inline-block">
                    <img src="/outcrowd/svg/669fadb0_Arrow-contact.svg" loading="lazy" alt="" className="icon" width="40" height="40" data-sized="" />
                    <div>+91 8608084220</div>
                  </a>
                </div>
              </div>
              <div id="w-node-_83593965-7f13-7909-af84-04408818f402-a89b3f6f" className="location-lright">
                <img src="/outcrowd/images/669f9976_contact-img.webp" loading="lazy" sizes="(max-width: 1398px) 100vw, 1398px" srcSet="/outcrowd/images/_responsive/669f9976_contact-img-p-500.webp 500w, /outcrowd/images/_responsive/669f9976_contact-img-p-800.webp 800w, /outcrowd/images/_responsive/669f9976_contact-img-p-1080.webp 1080w, /outcrowd/images/669f9976_contact-img.webp 1398w" alt="" className="location-iimg" width="1398" height="1544" data-sized="" />
              </div>
            </div>
          </div>
        </section>
        <section className="zero-section" />
      </div>
    </div>
    </>
  );
}
