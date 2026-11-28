/* eslint-disable */
// /products — the outcrowd.io "Cases" page layout (same classes and data-w-id anchors), listing Beyondlogik's products.
// Product names, descriptions, categories and years come from pavakie.com/products; the headline lines are ours.
import { CASE_VIDEOS, ownVideo } from './videos';

// video: Beyondlogik's own film in public/video; products without one reuse the original Cases videos in turn.
type Product = { name: string; lead: [string, string, string]; text: string; tags: string[]; img: string; alt: string; video?: string };

const PRODUCTS: Product[] = [
  { name: 'Beyondlogik EIS', lead: ['One app for ', 'every team', ''],
    text: 'The Enterprise Intelligence System puts the whole workplace in one secure app: an AI agent that answers questions in seconds, AI attendance, live bus tracking and cafeteria pre-ordering.',
    tags: ['AI', 'Enterprise', 'Workplace platform'], img: '/brand/products/orbit-3-ai-chat.webp', alt: 'An employee asking the AI agent how many leave days are left', video: '/video/EIS.mp4' },
  { name: 'Craveo', lead: ['Order ahead, ', 'skip the queue', ''],
    text: 'A modern preordering system for institutions and restaurants, helping users order ahead and collect without waiting.',
    tags: ['Ordering', 'Food ordering', '2026'], img: '/brand/products/orbit-4-food-preorder.webp', alt: 'A lunch pre-order with pickup time', video: '/video/craveo.mp4' },
  { name: 'Highway Hub', lead: ['Find the next stop and ', 'order on the way', ''],
    text: 'A location-aware preordering app that helps travellers find nearby stops, place orders and stay on schedule.',
    tags: ['Ordering', 'Travel', '2025'], img: '/video/step-explore-poster.webp', alt: 'Routes branching towards different stops', video: '/video/Hiway.mp4' },
  { name: 'Calcubill', lead: ['Billing to reporting, ', 'one calm dashboard', ''],
    text: 'An all-in-one business operations platform for billing, management, reporting and daily business control.',
    tags: ['Business Software', 'Business ops', '2026'], img: '/video/focus-work-poster.webp', alt: 'Calcubill billing screen with paid invoices', video: '/video/calcubill.mp4' },
  { name: 'Safe Exam Browser', lead: ['Exams that stay ', 'fair and focused', ''],
    text: 'A secure, ethical browser for students that helps institutions run exams with controlled access and fair usage.',
    tags: ['Business Software', 'Education security', '2025'], img: '/img/insight-pqc.webp', alt: 'A padlock securing a connection' },
  { name: 'Skill Pro', lead: ['Watch skills ', 'grow, step by step', ''],
    text: 'Evaluate and enhance skills with assessments, progress visibility and guided improvement paths.',
    tags: ['Business Software', 'Skill assessment', '2026'], img: '/video/step-make-poster.webp', alt: 'Steps rising towards a flag', video: '/video/skill-pro-hd.mp4' },
  { name: 'RedHander', lead: ['Hiring with ', 'AI that does its homework', ''],
    text: 'Recruit the right way with AI-supported hiring workflows for screening, evaluation and smarter candidate decisions.',
    tags: ['AI', 'Recruitment', '2026'], img: '/img/insight-agents.webp', alt: 'Task cards flowing through an AI hub' },
  { name: 'Prospectra', lead: ['Every lead contacted, ', 'every requirement captured', ''],
    text: 'An AI sales assistant that reaches every lead by call and message, understands what they need, and captures requirements, budget, timelines and key details in a ready-to-act brief for your team.',
    tags: ['AI', 'Lead qualification', '2025'], img: '/video/hero-graph-poster.webp', alt: 'A rising results chart', video: '/video/Autocloser.mp4' },
  { name: 'RouteRadar', lead: ['Every vehicle, ', 'live on the map', ''],
    text: 'Real-time GPS tracking for buses, fleets and field vehicles, with live locations, trip history, route visibility and instant safety alerts.',
    tags: ['Transport', 'GPS fleet tracking', '2026'], img: '/brand/products/orbit-1-bus-tracking.webp', alt: 'A vehicle moving along its route on a map', video: '/video/fleet-tracking-hd.mp4' },
  { name: 'SahaBandh', lead: ['', 'Respectful matchmaking', ' for differently-abled people'],
    text: 'A matrimony platform designed for accessible, respectful matchmaking for differently-abled people.',
    tags: ['Inclusion', 'Matrimony', '2025'], img: '/video/hero-heart-poster.webp', alt: 'A heart', video: '/video/Matrimony.mp4' },
  { name: 'NextStep', lead: ['Jobs that ', 'open doors', ''],
    text: 'A job portal for differently-abled people, connecting candidates with inclusive opportunities and simpler applications.',
    tags: ['Inclusion', 'Jobs', '2024'], img: '/img/insight-access.webp', alt: 'An accessible form with large, clear controls', video: '/video/Naukri.mp4' },
];

export default function Main() {
  return (
    <>
    <div className="main">
      <section data-w-id="a7cd9684-7712-b1ab-07ca-88ee417690b6" className="section hero-cases">
        <div className="container is-big full _2">
          <div className="hero-case-heading">
            <h1 className="heading-case text-color-white">
              Where Ideas
              <br />
              Become Products
            </h1>
            <div className="hero-case-txt">Eleven products from one team, from the Enterprise Intelligence System to tools for ordering, business, hiring, transport and inclusion</div>
          </div>
          <div className="case-list">
            {PRODUCTS.map((p, i) => (
              <div className="case-list-item" key={p.name}>
                <div className="case-list-item-one">
                  {(() => { const v = p.video ? ownVideo(p.video) : CASE_VIDEOS[PRODUCTS.slice(0, i).filter((q) => !q.video).length % CASE_VIDEOS.length]; return <div className={`case-video ${v.cls} w-embed`} dangerouslySetInnerHTML={{ __html: v.html }} />; })()}
                </div>
                <div className="case-item-wrap">
                  <div className="case-list-item-two">
                    <div id="w-node-_4ac2d32e-4c74-fdc7-ab8e-d69a7cb209cf-a89b3f56" className="case-list-item-two-heading">
                      <div className="case-list-item-two-heading-name">{p.name}</div>
                      <div className="case-list-item-two-heading-desc-1">
                        {p.lead[0]}
                        <span className="text-color-orange-2">{p.lead[1]}</span>
                        {p.lead[2]}
                      </div>
                      <div className="case-list-item-two-heading-desc-2">{p.text}</div>
                    </div>
                    <div className="case-list-item-two-service-list">
                      {p.tags.map((t) => (
                        <div className="case-list-item-two-service-list-item" key={t}>
                          <div className="case-list-item-two-service-list-dot" />
                          <div className="case-list-item-two-service-list-text">{t}</div>
                        </div>
                      ))}
                      <div className="services">Product</div>
                    </div>
                    <a id="w-node-c9d329c0-dc50-d125-287b-930c4125415c-a89b3f56" href="/contact-us" className="button-main margin-top-4 black w-inline-block">
                      <div className="btn-text small">Book a demo</div>
                      <div className="explode violet" />
                    </a>
                  </div>
                  <div className="stats-card-gradient case" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
    </>
  );
}
