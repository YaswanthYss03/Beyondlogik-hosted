'use client';
import { useEffect } from 'react';
import emailjs from '@emailjs/browser';

/**
 * Sends the /contact-us form (#contactForm in ./Main.tsx) through EmailJS.
 * Replaces the replica's disabled inline script (public/outcrowd/js/inline/contact-form-f4442058.js).
 *
 * The EmailJS template decides where the mail goes: set its "To Email" to info@beyondlogik.com
 * (or to {{to_email}}, which is sent below) and its "Reply To" to {{reply_to}}.
 */
const SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? '';
const TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ?? '';
const PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ?? '';
const RECEIVER = 'info@beyondlogik.com';

const val = (form: HTMLFormElement, id: string) =>
  (form.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`#${id}`)?.value ?? '').trim();

export default function ContactFormEmailJS() {
  useEffect(() => {
    const form = document.getElementById('contactForm') as HTMLFormElement | null;
    if (!form) return;
    const submitBtn = form.querySelector<HTMLButtonElement>('.submit-form');
    const status = document.getElementById('contactFormStatus');
    const idleLabel = submitBtn?.textContent || 'Submit';
    let sending = false;

    const setStatus = (text: string, ok: boolean) => {
      if (!status) return;
      status.textContent = text;
      status.style.display = text ? 'block' : 'none';
      status.style.color = ok ? '#1f9d55' : '#e3342f';
    };

    const onSubmit = async (e: SubmitEvent) => {
      e.preventDefault();
      if (sending) return;
      setStatus('', true);

      let hasError = false;
      form.querySelectorAll<HTMLElement>('.required-input-wrapper').forEach((wrapper) => {
        const input = wrapper.querySelector('input');
        const errorBlock = wrapper.querySelector<HTMLElement>('[input-error]');
        const empty = !input?.value.trim();
        const badEmail = input?.type === 'email' && !empty && !input.checkValidity();
        if (errorBlock) {
          errorBlock.textContent = badEmail ? 'Please enter a valid email.' : 'Please fill in this field.';
          errorBlock.style.display = empty || badEmail ? 'block' : 'none';
        }
        if (empty || badEmail) hasError = true;
      });
      if (hasError) return;

      if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
        console.error('[contact] EmailJS env vars are missing (NEXT_PUBLIC_EMAILJS_*)');
        setStatus('The form is not configured yet. Please email us at ' + RECEIVER + '.', false);
        return;
      }

      const name = val(form, 'nameInput');
      const email = val(form, 'emailInput');
      const enquiry = val(form, 'budgetInput');
      const message = val(form, 'commentInput');

      sending = true;
      if (submitBtn) {
        submitBtn.textContent = 'Please wait...';
        submitBtn.disabled = true;
      }

      try {
        await emailjs.send(
          SERVICE_ID,
          TEMPLATE_ID,
          {
            to_email: RECEIVER,
            name,
            from_name: name,
            email,
            from_email: email,
            reply_to: email,
            enquiry,
            title: enquiry,
            message: message || '(no message)',
            time: new Date().toLocaleString(),
            utm_source: val(form, 'utm_source'),
            utm_medium: val(form, 'utm_medium'),
            utm_campaign: val(form, 'utm_campaign'),
            utm_term: val(form, 'utm_term'),
            utm_content: val(form, 'utm_content'),
          },
          { publicKey: PUBLIC_KEY },
        );
        form.reset();
        setStatus("Thanks! Your message has been sent. We'll get back to you soon.", true);
      } catch (err) {
        console.warn('[contact] EmailJS send failed:', err);
        setStatus('Sorry, something went wrong. Please try again or email us at ' + RECEIVER + '.', false);
      } finally {
        sending = false;
        if (submitBtn) {
          submitBtn.textContent = idleLabel;
          submitBtn.disabled = false;
        }
      }
    };

    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  }, []);

  return null;
}
