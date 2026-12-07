// /sirpi/terms — terms and conditions of the Sirpi contest (the Stupid Problem Prize). The limits come from the admin
// settings, so the page always matches the contest. The short version for participants is on /sirpi.
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Footer from '@/components/Footer';
import SirpiNav from '@/components/sirpi/SirpiNav';
import { contact, sirpiFooter } from '@/lib/content';
import { hasDb } from '@/lib/server/db';
import { sirpiSettings } from '@/lib/server/sirpi';
import { PROBLEM_MAX } from '@/lib/sirpi/limits';
import '../studio.css';
import '../problems/problems.css';
import './terms.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = pageMeta({
  title: 'Contest terms & conditions · Sirpi Stupid Problem Prize | Beyondlogik',
  description: 'The rules of the Sirpi Stupid Problem Prize by Beyondlogik: who can take part, posting and voting, how the winner is chosen and contacted, and the prize.',
  path: '/sirpi/terms',
  image: '/brand/og-sirpi.png',
});

const UPDATED = '7 December 2026';
const SECTIONS = [
  ['contest', 'The contest'], ['eligibility', 'Who can take part'], ['dates', 'Dates and times'], ['posting', 'Posting problems'],
  ['content', 'What you must not post'], ['voting', 'Voting'], ['sharing', 'The extra vote for sharing'], ['winner', 'Choosing the winner'],
  ['prize', 'The prize'], ['ideas', 'How we use the problems'], ['solutions', 'Building solutions'], ['fair-use', 'Using the portal fairly'],
  ['privacy', 'Your information'], ['moderation', 'Moderation and changes'], ['liability', 'Responsibility'], ['contact', 'Contact'],
] as const;

export default async function Page() {
  const s = hasDb() ? await sirpiSettings().catch(() => null) : null;
  const posts = s?.postLimit ?? 20, votes = s?.voteLimit ?? 5, bonus = s?.shareBonus ?? 1;
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  return (
    <>
      <SirpiNav />
      <div className="bl-sirpi sp-pp sp-terms">
        <main className="sp-pp__main sp-paper">
          <a className="sp-pp__back sp-mono" href="/sirpi#sp-contest">← The Stupid Problem Prize</a>
          <header className="sp-terms__head">
            <p className="sp-reg__dateline sp-mono"><span>Sirpi Open</span><span>The Stupid Problem Prize</span><span>Updated {UPDATED}</span></p>
            <h1>Contest terms <em>&amp; conditions.</em></h1>
            <p className="sp-pp__lede">Last updated {UPDATED}. By signing in to post, vote or send a solution, you agree to these terms. Please read them; they are short.</p>
          </header>

          <div className="sp-terms__grid">
            <nav className="sp-terms__toc" aria-label="Sections">
              <p className="sp-mono">On this page</p>
              <ol>{SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ol>
            </nav>

            <article className="sp-terms__body">
              <section className="sp-terms__summary" aria-label="In short">
                <h2>In short</h2>
                <ul>
                  <li>Sign in with your own Google account. One person, one account.</li>
                  <li>Post up to {n(posts, 'problem', 'problems')} a month, until 12:00 noon (IST) on the last day of the month.</li>
                  <li>Vote for up to {n(votes, 'problem', 'problems')} a month{bonus ? `, plus ${n(bonus, 'extra vote', 'extra votes')} when a friend opens the link you share` : ''}. Never for your own.</li>
                  <li>Keep it professional: no abuse, bad language, personal details or attacks on anyone.</li>
                  <li>At 12:00 midnight (IST) at the end of the last day, the problem with the most votes wins. We email the winner.</li>
                  <li>We may build solutions to any problem posted. You can too: send yours, and we stage the best with your name.</li>
                </ul>
              </section>

              <section id="contest">
                <h2>1. The contest</h2>
                <p>The Sirpi Open, the Stupid Problem Prize (the “contest”), is run by Beyondlogik (“we”, “us”) on beyondlogik.com/sirpi. Each month, people post the silly, everyday problems that we all keep creating together, and vote for the ones that deserve a fix. The problem with the most votes wins the prize shown on the contest page for that month.</p>
                <p>Taking part is free. You do not need to buy anything to post, vote or win.</p>
              </section>

              <section id="eligibility">
                <h2>2. Who can take part</h2>
                <ul>
                  <li>Anyone with a Google account can take part. Posting, voting and sending solutions need you to sign in; reading does not.</li>
                  <li>Use one account, your own. Creating or using several accounts, or accounts that are not yours, is not allowed.</li>
                  <li>You must be 18 or older, or have permission from a parent or guardian, to take part and to receive a prize.</li>
                  <li>Before we hand over a prize, we may ask the winner to confirm who they are.</li>
                </ul>
              </section>

              <section id="dates">
                <h2>3. Dates and times</h2>
                <p>The contest runs for each calendar month. All times are India Standard Time (IST).</p>
                <ul>
                  <li><b>Posting</b> opens at 12:00 midnight at the start of the 1st and closes at <b>12:00 noon on the last day</b> of the month.</li>
                  <li><b>Voting</b> stays open until the end of the last day.</li>
                  <li>The <b>winner is announced at 12:00 midnight</b> at the end of the last day, on the contest page.</li>
                </ul>
                <p>The countdown on the contest page shows the time left until posting closes, and then until the winner is announced. Our server’s clock is the one that counts.</p>
              </section>

              <section id="posting">
                <h2>4. Posting problems</h2>
                <ul>
                  <li>You can post up to {n(posts, 'problem', 'problems')} each month, in up to {PROBLEM_MAX} characters each, with an optional place (city or area).</li>
                  <li>Post genuine problems: everyday situations that many people cause or face together, described in your own words.</li>
                  <li>The same problem can be posted only once a month. If it is already there, vote for it instead.</li>
                  <li>Your first name, the first letter of your last name, and your avatar or Google photo are shown next to what you post. Your email address is never shown.</li>
                  <li>Posts cannot be edited after posting. If you need one removed, write to us.</li>
                </ul>
              </section>

              <section id="content">
                <h2>5. What you must not post</h2>
                <p>Keep the contest professional and respectful. Do not post anything that:</p>
                <ul>
                  <li>uses offensive, abusive, vulgar or obscene language, including words disguised with symbols or spacing;</li>
                  <li>insults, threatens, harasses or mocks any person or group, including because of religion, caste, gender, community, region, language, disability or any other identity;</li>
                  <li>names or points to a private individual, or shares personal details such as phone numbers, addresses, vehicle numbers, photos or email addresses;</li>
                  <li>makes false or damaging claims about a person, a business or an organisation;</li>
                  <li>is political or religious campaigning, advertising, promotion or spam, or contains links;</li>
                  <li>is illegal, encourages harm, or breaks someone else’s rights, including copying another person’s words;</li>
                  <li>is not a problem at all, or is posted only to fill up the board.</li>
                </ul>
                <p>We may hide or remove any post that breaks these rules, without notice, and take away the votes it received. A hidden post cannot win.</p>
              </section>

              <section id="voting">
                <h2>6. Voting</h2>
                <ul>
                  <li>You can vote for up to {n(votes, 'problem', 'problems')} each month{bonus ? `, or ${votes + bonus} once you have earned the extra vote for sharing` : ''}. Each vote goes to a different problem.</li>
                  <li>You cannot vote for a problem you posted.</li>
                  <li>You can take a vote back while voting is open, and give it to another problem.</li>
                  <li>Votes are for the current month only and do not carry over.</li>
                  <li>Buying, selling or trading votes, asking people to vote in return for anything, using several accounts, bots or scripts, or any other way of faking votes is not allowed. We may remove such votes and disqualify the problems and accounts involved.</li>
                </ul>
              </section>

              {bonus > 0 && (
                <section id="sharing">
                  <h2>7. The extra vote for sharing</h2>
                  <ul>
                    <li>When you are signed in, the contest gives you a personal link to share.</li>
                    <li>When a friend opens your link, you get {n(bonus, 'extra vote', 'extra votes')} for that month. You can earn it once a month.</li>
                    <li>Opening your own link, from any device or account of yours, does not count. Neither do links opened by automated tools.</li>
                    <li>Do not post your link as spam, or in places where it is not welcome. We may remove extra votes gained by misuse.</li>
                  </ul>
                </section>
              )}

              <section id="winner">
                <h2>8. Choosing the winner</h2>
                <ul>
                  <li>When voting closes, the visible problem with the most votes wins. If two or more problems have the same number of votes, the one posted first wins.</li>
                  <li>A problem needs at least one vote to win.</li>
                  <li>The winning problem and the person who posted it must follow these terms. If they do not, or if the votes were not genuine, we may disqualify it and choose the next problem in line.</li>
                  <li>The winner is shown on the contest page from 12:00 midnight. Our decision on the winner is final.</li>
                </ul>
              </section>

              <section id="prize">
                <h2>9. The prize</h2>
                <ul>
                  <li>The prize for each month is the one shown on the contest page during that month: a cash amount in Indian rupees, or a product (a “goody”).</li>
                  <li><b>We contact the winner by email</b>, at the address of the Google account they used, for everything that follows. Please check your inbox, and your spam folder, after the winner is announced.</li>
                  <li>The winner needs to reply within 14 days of our email and give the details we need to deliver the prize. If we do not hear back, the prize may be given to the next problem in line or kept for a later month.</li>
                  <li>Cash prizes are paid by bank transfer to an account in India in the winner’s name. Goodies are delivered to an address in India. Any tax due on the prize follows Indian law.</li>
                  <li>Prizes cannot be exchanged or transferred. If a goody is no longer available, we may give one of similar value.</li>
                  <li>Winning the prize does not mean we will build a solution for that problem, and building a solution does not mean the problem has won (see sections 10 and 11).</li>
                </ul>
              </section>

              <section id="ideas">
                <h2>10. How we use the problems</h2>
                <ul>
                  <li>Each month, we may pick the best ideas from the problems posted (not only the winner) and build solutions for them.</li>
                  <li>When you post a problem, you allow Beyondlogik to show it, and to use, adapt and build on the idea it describes, including in products and services we offer, for free, anywhere and without a time limit. You confirm that the words are your own.</li>
                  <li>Posting a problem does not make you a partner in, or owner of, anything we build from it, and no payment is due beyond the monthly prize.</li>
                </ul>
              </section>

              <section id="solutions">
                <h2>11. Building solutions</h2>
                <ul>
                  <li>Anyone can pick any problem posted in the contest, from any month, and build a solution for it: an app, a tool, a device, a design or a process.</li>
                  <li>Send it from the problem’s page, with its name, how it solves the problem, and a link where we can see it working (a demo, an app, a repository or a video).</li>
                  <li><b>We stage only the best solutions</b>: ones that truly solve the problem they were built for and work as described. Staged solutions appear on the contest page and on the problem’s page with the credit you choose.</li>
                  <li>You keep ownership of what you build. By sending it, you allow us to show its name, description, link and your credit on our website and to mention it when we talk about the contest. You can ask us to take it down at any time.</li>
                  <li>Send only work that you built, or have the right to share. Do not send anything harmful, unsafe, illegal or misleading, or anything that collects people’s data without telling them.</li>
                  <li>We may email you about your solution. Staging is recognition; any further work together, or payment, would only be by a separate written agreement.</li>
                  <li>Whether a solution is staged, and for how long, is our decision.</li>
                </ul>
              </section>

              <section id="fair-use">
                <h2>12. Using the portal fairly</h2>
                <ul>
                  <li>Use the contest for what it is meant for: posting genuine problems, voting honestly and sharing solutions.</li>
                  <li>Do not use bots, scripts or other automated tools; do not copy the site’s content in bulk; and do not try to break, overload or get around the site’s limits or security.</li>
                  <li>Do not pretend to be someone else, or to speak for Beyondlogik.</li>
                  <li>If you break these terms, we may remove your posts, votes and solutions, and stop you from taking part.</li>
                </ul>
              </section>

              <section id="privacy">
                <h2>13. Your information</h2>
                <ul>
                  <li>We use Google sign-in. We keep your name, email address, Google photo and the avatar you make, so that you can take part and so that we can contact you about the contest.</li>
                  <li>In public we show only your first name, the first letter of your last name, and your avatar or Google photo. We never show your email address.</li>
                  <li>We use your email address only for the contest. We email you about your own part in it (votes on your problems, milestones, winning, solutions) and, only if you say yes, reminders and news. Every email has an unsubscribe link, and you can change your choices in <a href="/sirpi/email">Email settings</a>. We do not sell your address or share it for advertising.</li>
                  <li>To count visitors, we use an anonymous code that changes every day, without cookies. It cannot be used to follow you across days.</li>
                  <li>To have your account, posts or votes removed, write to us at the address below.</li>
                </ul>
              </section>

              <section id="moderation">
                <h2>14. Moderation and changes</h2>
                <ul>
                  <li>We may hide or remove posts, votes and solutions that break these terms, and may suspend accounts that break them repeatedly.</li>
                  <li>We may change these terms, the limits, the prize or the dates, or pause or end the contest. We will show changes on this page and on the contest page. A change does not apply to a month whose winner has already been announced.</li>
                </ul>
              </section>

              <section id="liability">
                <h2>15. Responsibility</h2>
                <ul>
                  <li>Problems and solutions are posted by participants and are their own views. We are not responsible for what participants post or build, or for websites that solutions link to.</li>
                  <li>We do our best to keep the contest running smoothly, but we cannot promise that it will always be available or free of errors. If something goes wrong (for example, a technical fault affects the votes), we will decide on a fair way to resolve it.</li>
                  <li>These terms are governed by the laws of India.</li>
                </ul>
              </section>

              <section id="contact">
                <h2>16. Contact</h2>
                <p>Questions, a request to remove something, or a problem with the contest: write to <a href={`mailto:${contact.email}?subject=${encodeURIComponent('Sirpi contest')}`}>{contact.email}</a>.</p>
              </section>
            </article>
          </div>
          <p className="sp-terms__back"><a className="sp-btn" href="/sirpi#sp-contest">Back to the contest</a></p>
        </main>
        <div className="sp-site-footer"><Footer base="/" {...sirpiFooter} /></div>
      </div>
    </>
  );
}
