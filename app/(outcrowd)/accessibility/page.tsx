// /accessibility — Beyondlogik's accessibility statement: the aim, what is in place, known gaps, and how to report problems.
// Keep "What we have done" and "Known limitations" honest and up to date as the site changes.
import LegalPage, { legalMetadata } from '@/components/outcrowd/legal/LegalPage';
import { contact } from '@/lib/content';

export const metadata = legalMetadata('Accessibility Statement', 'Beyondlogik wants beyondlogik.com to work for everyone. What we have done, what we are still improving, and how to tell us about a barrier.', '/accessibility');

export default function Page() {
  return (
    <LegalPage path="/accessibility" title="Accessibility Statement" updated="1 December 2026"
      lead={<p>We want everyone to be able to use beyondlogik.com, whatever their abilities and however they browse. This statement explains what we have done, what we know still needs work, and how to tell us about a problem.</p>}
      sections={[
        { id: 'aim', title: 'Our aim', body: <p>We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. We have not yet had the website independently audited, so we do not claim full conformance; we check pages ourselves as we build them, and fix problems as we find them.</p> },
        { id: 'done', title: 'What we have done', body: <ul>
          <li>Pages use headings, landmarks and lists in a logical order, so screen readers and keyboard users can find their way.</li>
          <li>Links, buttons and form fields are standard web controls, so they can be reached and used with a keyboard.</li>
          <li>Images that carry meaning have text alternatives; decorative images and animations are hidden from screen readers.</li>
          <li>Form fields have labels, and form errors are explained in words, not only by colour.</li>
          <li>Text can be zoomed to 200% and the layout adapts to small screens.</li>
          <li>On the Sirpi page, the scroll film and the contest’s animations become still when your device is set to reduce motion.</li>
        </ul> },
        { id: 'limits', title: 'Known limitations', body: <>
          <p>We know some parts of the website do not yet work as well as they should:</p>
          <ul>
            <li>Some pages use animations and scroll effects that do not yet follow the “reduce motion” setting outside the Sirpi page.</li>
            <li>The keyboard focus outline is faint or missing on some links and buttons.</li>
            <li>Product videos play muted and have no captions or text descriptions; the text next to each video describes the product.</li>
            <li>Some text over images or videos may not have enough contrast at every size.</li>
            <li>Embedded content from others, such as YouTube videos and the Google sign-in window, is outside our control.</li>
          </ul>
          <p>We are working on these. If one of them stops you from doing something, contact us and we will help you another way.</p>
        </> },
        { id: 'feedback', title: 'Tell us about a barrier', body: <>
          <p>If you have trouble using any part of the website, or need information in a different format, write to <a href={`mailto:${contact.email}?subject=Accessibility`}>{contact.email}</a>. Please tell us the page address, what you were trying to do, and the device, browser or assistive technology you use. We will reply as soon as we can.</p>
        </> },
        { id: 'compat', title: 'Compatibility', body: <p>The website is built to work with current versions of Chrome, Edge, Firefox and Safari on computers and phones, and with the screen readers and zoom tools built into them. Older browsers may not display every part correctly.</p> },
      ]} />
  );
}
