/**
 * The original page's <head> <style> blocks. They differ per page (IX2 initial states, page CSS), so they are rendered
 * at the top of the page instead of in the shared layout; they still come after the Webflow stylesheet, as on the original.
 */
export default function HeadStyles({ styles }: { styles: string[] }) {
  return (
    <>
      {styles.map((css, i) => (
        <style key={i} dangerouslySetInnerHTML={{ __html: css }} />
      ))}
    </>
  );
}
