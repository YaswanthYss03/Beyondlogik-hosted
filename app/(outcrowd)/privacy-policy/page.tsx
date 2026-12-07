// /privacy-policy — what personal data beyondlogik.com collects, why, who processes it, and people's rights.
// Keep it in step with the site: the contact form (EmailJS), Google sign-in (Firebase), Insights comments and reactions,
// the Sirpi contest, visitor counting without cookies (lib/server/sirpi-metrics.ts) and the providers listed below.
import LegalPage, { legalMetadata } from '@/components/outcrowd/legal/LegalPage';
import { contact } from '@/lib/content';

export const metadata = legalMetadata('Privacy Policy', 'How Beyondlogik collects, uses and protects personal data on beyondlogik.com, and how to exercise your rights.', '/privacy-policy');

const mail = <a href={`mailto:${contact.email}?subject=Privacy`}>{contact.email}</a>;

export default function Page() {
  return (
    <LegalPage path="/privacy-policy" title="Privacy Policy" updated="7 December 2026"
      lead={<p>This policy explains what personal data we collect when you use beyondlogik.com, why we collect it, who helps us process it, and the choices and rights you have. We collect as little as we can, we do not sell your data, we do not use advertising cookies, and we use analytics only if you allow it.</p>}
      sections={[
        { id: 'who', title: 'Who we are', body: <>
          <p>Beyondlogik (“we”, “us”) builds software products and runs this website, including Insights and Sirpi, our studio and its monthly contest. We are based in Coimbatore and Madurai, Tamil Nadu, India.</p>
          <p>We decide how your personal data on this website is used. For any question about this policy or your data, write to {mail}.</p>
        </> },
        { id: 'collect', title: 'What we collect and why', body: <>
          <h3>When you contact us</h3>
          <p>The contact form asks for your name, email address, the kind of enquiry and your message. If you arrived through a link with campaign tags (such as <code>utm_source</code>), those tags are sent too, so we know which campaign brought you. We use this only to reply to you and to follow up on your request.</p>
          <h3>When you sign in with Google</h3>
          <p>Signing in is optional and is needed only to comment and react on Insights, and to post, vote or send solutions in the Sirpi contest. Google tells us your name, email address, profile photo and an account identifier. We keep these to know who you are when you take part, to show your name and picture next to what you post, and to contact you about the contest (for example, if you win).</p>
          <p>If you make an avatar, we keep your choices so it can be shown instead of your Google photo.</p>
          <h3>What you post</h3>
          <p>Comments and reactions on Insights; problems, votes and solutions in the Sirpi contest, with the time you posted them. These are needed to run the features you use.</p>
          <h3>Sirpi emails</h3>
          <p>If you take part in the Sirpi contest, we email you about your own part in it: votes on your problems, milestones, winning the prize, solutions built for your problem or by you, and extra votes you earn. We send reminders and news (a new month, the last day, what you missed) only if you say yes. Every email has an unsubscribe link, and you can change your choices at any time in <a href="/sirpi/email">Email settings</a>.</p>
          <p>So that emails arrive at a sensible hour and not too often, we keep your email choices, your time zone, the date you were last active, and a record of the emails we sent you (kept for 400 days). We do not use tracking pixels to see whether you open them.</p>
          <h3>Visits</h3>
          <ul>
            <li>We count how many times each Insights article is read. The count is a number; it is not linked to you.</li>
            <li>We count how often the Sirpi contest popup is shown and used, as plain daily totals not linked to you.</li>
            <li>To count visitors to the Sirpi page without cookies, we create a code from the day, your internet address and browser type, mixed with a secret, and keep only that code. It changes every day, cannot be turned back into your address, and is deleted after 400 days. When you are signed in, we note that the visit was yours, to understand how participants use the contest.</li>
            <li>When someone opens a share link for the Sirpi contest, we record that it was opened (by that same daily code, or by account if signed in), to give the sharer their extra vote.</li>
            <li>Like every website, our hosting provider keeps short-lived technical logs (internet address, browser, pages requested and time) to keep the site running and secure.</li>
          </ul>
          <h3>If you allow analytics</h3>
          <p>Only if you choose “Allow”, Microsoft Clarity records how you use the website: clicks, taps, scrolling and mouse movement, the pages you visit, your device, browser and screen size, and your approximate country. We see these as heatmaps and replays of visits, to find what is confusing or broken. Text you type into forms is hidden from Clarity. You can withdraw this at any time on the <a href="/cookie-policy#choice">Cookie Policy</a> page.</p>
        </> },
        { id: 'public', title: 'What other people can see', body: <ul>
          <li><b>Insights comments</b> show your name and your avatar or Google photo.</li>
          <li><b>Sirpi contest</b> posts and solutions show your first name, the first letter of your last name, and your avatar or Google photo (or the credit you choose for a solution). Who voted for what is not shown.</li>
          <li>Your <b>email address is never shown</b> to other visitors.</li>
        </ul> },
        { id: 'legal-basis', title: 'Why we may use your data', body: <>
          <p>We process your personal data with your consent, which you give by sending the contact form, by signing in, by posting, by choosing reminder emails, or by allowing analytics. Some data we keep because we need it to provide the feature you chose (for example, your votes), to keep the site secure, or to meet legal obligations.</p>
          <p>You can withdraw your consent at any time by writing to us. Withdrawing does not affect what we did before, and it may mean you can no longer use features that need sign-in.</p>
        </> },
        { id: 'providers', title: 'Who helps us process it', body: <>
          <p>We use a few trusted service providers to run the site. They process data only on our instructions and only for these purposes:</p>
          <div className="bl-legal-tablewrap"><table className="bl-legal-table">
            <thead><tr><th>Provider</th><th>What it does for us</th></tr></thead>
            <tbody>
              <tr><td>Render</td><td>Hosts the website and keeps its technical logs.</td></tr>
              <tr><td>MongoDB Atlas</td><td>Stores accounts, Insights comments and reactions, and Sirpi contest data.</td></tr>
              <tr><td>Google (Firebase Authentication)</td><td>Handles “Sign in with Google”.</td></tr>
              <tr><td>EmailJS</td><td>Delivers contact-form messages to our inbox.</td></tr>
              <tr><td>Brevo</td><td>Sends Sirpi contest emails.</td></tr>
              <tr><td>Hostinger</td><td>Hosts our email mailbox, where replies to Sirpi emails arrive.</td></tr>
              <tr><td>Cloudinary</td><td>Stores and serves images we publish, such as article covers and contest prizes.</td></tr>
              <tr><td>YouTube</td><td>Plays videos embedded in some articles, in privacy-enhanced mode.</td></tr>
              <tr><td>Microsoft (Clarity)</td><td>Website analytics, only for visitors who allow it.</td></tr>
            </tbody>
          </table></div>
          <p>These providers may store data on servers in India or in other countries, with safeguards required by law. We do not sell or rent your personal data, and we do not share it with advertisers. We may disclose data if the law requires it.</p>
        </> },
        { id: 'retention', title: 'How long we keep it', body: <ul>
          <li><b>Contact messages:</b> as long as needed to handle your request and keep a record of our correspondence.</li>
          <li><b>Your account</b> (name, email, photo, avatar): until you ask us to delete it.</li>
          <li><b>What you post:</b> while it is shown on the site, and contest records (such as past winners) as part of the contest’s history.</li>
          <li><b>Daily visitor codes:</b> 400 days.</li>
          <li><b>Record of Sirpi emails sent:</b> 400 days.</li>
        </ul> },
        { id: 'rights', title: 'Your rights', body: <>
          <p>Under India’s Digital Personal Data Protection Act, 2023, and other laws that apply to you, you can ask us to:</p>
          <ul>
            <li>tell you what personal data we hold about you and how we use it;</li>
            <li>correct or update it;</li>
            <li>delete it, including your account and what you posted;</li>
            <li>stop using it, by withdrawing your consent;</li>
            <li>look into a complaint about how we handled your data;</li>
            <li>let someone you nominate exercise these rights for you if you cannot.</li>
          </ul>
          <p>Write to {mail}. We may need to confirm it is you before we act. If you are not satisfied with our reply, you may complain to the Data Protection Board of India.</p>
        </> },
        { id: 'children', title: 'Children', body: <p>This website is not meant for children. If you are under 18, please use it, and especially sign in or take part in the Sirpi contest, only with the permission of a parent or guardian. If you believe a child has given us personal data without that permission, write to us and we will delete it.</p> },
        { id: 'security', title: 'Security', body: <p>We protect your data with encrypted connections (HTTPS), a sign-in cookie that scripts cannot read, access limited to our team, and providers with strong security practices. No system is completely secure; if a breach affects your data, we will let you and the authorities know as the law requires.</p> },
        { id: 'cookies', title: 'Cookies', body: <p>We use one cookie of our own, only when you sign in, to keep you signed in. Microsoft Clarity adds analytics cookies only if you allow it. We do not use advertising cookies. Details, and where to change your choice, are in our <a href="/cookie-policy">Cookie Policy</a>.</p> },
        { id: 'changes', title: 'Changes to this policy', body: <p>We will update this page when our practices change, and change the date at the top. If a change is significant, we will say so on the site.</p> },
        { id: 'contact', title: 'Contact', body: <p>Questions, requests and complaints about privacy: {mail}. Beyondlogik, Coimbatore, Tamil Nadu, India.</p> },
      ]} />
  );
}
