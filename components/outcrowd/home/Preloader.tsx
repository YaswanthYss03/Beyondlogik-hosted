// The home page's opening animation: the B on a white sheet that lifts away (styles: app/(outcrowd)/beyondlogik.css).
// Pure CSS, so it starts with the first paint, waits for no script and only moves with transform (no layout shift).
// Once per tab: the script in app/(outcrowd)/layout.tsx hides it with html.bl-seen after the first view.
// The original outcrowd.io version was driven by the Webflow runtime and ran for about 4 s after that had loaded.
export default function Preloader() {
  return (
    <div id="preloader" className="bl-intro" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/logo-mark-168.webp" alt="" width={168} height={175} />
    </div>
  );
}
