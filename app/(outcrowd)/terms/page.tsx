// /terms — terms of use of beyondlogik.com. The Sirpi contest has its own, additional terms at /studio/terms.
import LegalPage, { legalMetadata } from '@/components/outcrowd/legal/LegalPage';
import { contact } from '@/lib/content';

export const metadata = legalMetadata('Terms & Conditions', 'The terms of using beyondlogik.com: accounts, what you post, our content, product information and our responsibilities.', '/terms');

export default function Page() {
  return (
    <LegalPage path="/terms" title="Terms & Conditions" updated="1 December 2026"
      lead={<p>These terms apply when you use beyondlogik.com, the website of Beyondlogik (“we”, “us”). By using the website you agree to them. If you take part in the Sirpi contest, its <a href="/studio/terms">contest terms</a> apply as well.</p>}
      sections={[
        { id: 'use', title: 'Using the website', body: <ul>
          <li>You may browse, read and share the website for your own information and for evaluating our products and services.</li>
          <li>Do not use the website in a way that breaks the law, harms other people, or disrupts the website, for example by trying to get around its security or limits, overloading it, or collecting its content in bulk with automated tools.</li>
          <li>Do not pretend to be someone else, or to speak for Beyondlogik.</li>
        </ul> },
        { id: 'accounts', title: 'Signing in', body: <ul>
          <li>Some features need you to sign in with Google: commenting and reacting on Insights, and taking part in the Sirpi contest.</li>
          <li>Use your own account and keep it secure. You are responsible for what is done with it on our website.</li>
          <li>We may suspend or close access for anyone who breaks these terms.</li>
        </ul> },
        { id: 'posting', title: 'What you post', body: <>
          <p>You are responsible for the comments, problems, solutions and other content you post. It must be your own, lawful and respectful. Do not post content that is abusive, obscene, hateful, discriminatory or defamatory; that shares anyone’s personal details; that is spam or advertising; or that infringes someone else’s rights.</p>
          <p>You keep ownership of what you post. You allow us to show it on the website and to use it to run and present our website and community, for free, for as long as it is on the website. The Sirpi contest terms explain how we may also use problems and solutions sent to the contest.</p>
          <p>We may review, hide or remove any content, without notice, if we believe it breaks these terms. We are not responsible for content posted by others.</p>
        </> },
        { id: 'content', title: 'Our content', body: <>
          <p>The website, including its text, design, graphics, videos, logos and product names, belongs to Beyondlogik or our licensors and is protected by law. You may link to our pages and quote short parts with credit to Beyondlogik. Anything more, such as copying, republishing or using our brand, needs our written permission.</p>
        </> },
        { id: 'products', title: 'Product and service information', body: <>
          <p>Descriptions of our products and services are general information, not an offer. Features, availability and prices may change. Any purchase, pilot or project is governed by a separate agreement between you and Beyondlogik, which takes precedence over these terms.</p>
        </> },
        { id: 'insights', title: 'Insights', body: <p>Articles on Insights are for general information. They reflect our understanding when written and are not legal, financial, security or other professional advice. Check important decisions with a qualified professional.</p> },
        { id: 'links', title: 'Links to other websites', body: <p>We link to other websites, such as sources in our articles, our social media pages, and solutions built by Sirpi participants. We are not responsible for their content or practices; their own terms apply.</p> },
        { id: 'availability', title: 'Availability and changes', body: <p>We work to keep the website running and accurate, but we do not promise that it will always be available, uninterrupted or free of errors. We may change, suspend or remove any part of it at any time.</p> },
        { id: 'liability', title: 'Responsibility', body: <>
          <p>The website is provided “as is”. To the extent the law allows, we are not liable for any indirect or consequential loss, or for loss arising from your use of, or inability to use, the website or content posted by others. Nothing in these terms limits any liability that cannot be limited by law.</p>
        </> },
        { id: 'privacy', title: 'Privacy and cookies', body: <p>How we handle personal data is explained in our <a href="/privacy-policy">Privacy Policy</a> and <a href="/cookie-policy">Cookie Policy</a>.</p> },
        { id: 'law', title: 'Changes and governing law', body: <>
          <p>We may update these terms from time to time; the date at the top shows the latest version. Continuing to use the website after a change means you accept it.</p>
          <p>These terms are governed by the laws of India.</p>
        </> },
        { id: 'contact', title: 'Contact', body: <p>Questions about these terms: <a href={`mailto:${contact.email}?subject=Website%20terms`}>{contact.email}</a>.</p> },
      ]} />
  );
}
