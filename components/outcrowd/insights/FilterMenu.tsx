'use client';
/**
 * The /insights toolbar: search, sort, and a "Filters" menu (topic, tag, year, reading time). Everything is a plain GET
 * form, so filtered views have shareable addresses (/insights?topic=ai&length=short) and work without JavaScript.
 */
import { useEffect, useRef, useState } from 'react';
import { LENGTHS, SORTS, type InsightFilters } from '@/lib/insights-shared';

type Facets = { topics: { name: string; key: string; count: number }[]; tags: { name: string; count: number }[]; years: { year: string; count: number }[] };

export default function FilterMenu({ f, facets }: { f: InsightFilters; facets: Facets }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const active = [f.topic, f.tag, f.year, f.length].filter(Boolean).length;

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', esc);
    document.documentElement.classList.add('bl-filter-open');
    panel.current?.querySelector<HTMLElement>('input, select, button')?.focus();
    return () => { document.removeEventListener('keydown', esc); document.documentElement.classList.remove('bl-filter-open'); };
  }, [open]);

  return (
    <form className="bl-ins-tools" action="/insights" method="get" role="search">
      <label className="bl-ins-search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
        <input type="search" name="q" defaultValue={f.q || ''} placeholder="Search insights" aria-label="Search insights" />
      </label>
      <select name="sort" defaultValue={f.sort || 'new'} aria-label="Sort" className="bl-ins-sort" onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
      <button type="button" className={`bl-ins-filter-btn${active ? ' has-active' : ''}`} aria-expanded={open} aria-controls="bl-filters" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
        Filters{active ? <span className="bl-badge">{active}</span> : null}
      </button>

      <div className={`bl-filter-backdrop${open ? ' is-open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />
      <div id="bl-filters" ref={panel} className={`bl-filter-panel${open ? ' is-open' : ''}`} role="dialog" aria-modal="true" aria-label="Filter insights" hidden={!open}>
        <div className="bl-filter-head">
          <p>Filter insights</p>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close filters"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        <div className="bl-filter-body">
          <fieldset>
            <legend>Topic</legend>
            <label className="bl-opt"><input type="radio" name="topic" value="" defaultChecked={!f.topic} /> All topics</label>
            {facets.topics.filter((t) => t.count > 0).map((t) => (
              <label className="bl-opt" key={t.key}><input type="radio" name="topic" value={t.key} defaultChecked={f.topic === t.key} /> {t.name}<span>{t.count}</span></label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Reading time</legend>
            <label className="bl-opt"><input type="radio" name="length" value="" defaultChecked={!f.length} /> Any length</label>
            {LENGTHS.map((l) => <label className="bl-opt" key={l.key}><input type="radio" name="length" value={l.key} defaultChecked={f.length === l.key} /> {l.label}</label>)}
          </fieldset>
          {facets.years.length > 1 && (
            <fieldset>
              <legend>Year</legend>
              <label className="bl-opt"><input type="radio" name="year" value="" defaultChecked={!f.year} /> Any year</label>
              {facets.years.map((y) => <label className="bl-opt" key={y.year}><input type="radio" name="year" value={y.year} defaultChecked={f.year === y.year} /> {y.year}<span>{y.count}</span></label>)}
            </fieldset>
          )}
          {facets.tags.length > 0 && (
            <fieldset>
              <legend>Tag</legend>
              <div className="bl-tag-pick">
                <label className="bl-chip"><input type="radio" name="tag" value="" defaultChecked={!f.tag} /><span>Any</span></label>
                {facets.tags.map((t) => <label className="bl-chip" key={t.name}><input type="radio" name="tag" value={t.name} defaultChecked={f.tag === t.name} /><span>#{t.name}</span></label>)}
              </div>
            </fieldset>
          )}
        </div>
        <div className="bl-filter-foot">
          <a href="/insights" className="bl-btn-ghost">Clear all</a>
          <button type="submit" className="bl-btn">Show results</button>
        </div>
      </div>
    </form>
  );
}
