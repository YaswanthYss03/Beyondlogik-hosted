export type OcScript = { src: string; async?: boolean; defer?: boolean; attrs?: Record<string, string> };

/** Everything a replica page needs besides its markup (generated into components/outcrowd/<page>/data.ts). */
export type OcPageData = {
  meta: { title: string; description?: string; ogTitle?: string; ogDescription?: string; ogImage?: string };
  /** <style> blocks of the original <head>, in order (IX2 initial states, scrollbar/Lenis, page-specific CSS). */
  headStyles: string[];
  runtime: {
    /** attributes the original sets on <html> for this page: data-wf-page (+ data-wf-collection / data-wf-item-slug on CMS pages) */
    htmlAttrs: Record<string, string>;
    /** the page's scripts in document order (analytics removed) */
    scripts: OcScript[];
  };
};
