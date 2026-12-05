/**
 * The end of the descent: the moonlit sea, between Contact and the footer.
 * The water itself is drawn by SkyCanvas; this block only places it on the page:
 * its top edge IS the horizon. The negative margin pulls it up into Contact's bottom
 * padding so the sea line shows just under the contact links; the height leaves the
 * horizon at ~40% of the screen once the page is scrolled to the very bottom.
 *
 * The inner div is a plain CSS sea, shown only when SkyCanvas could not start WebGL2
 * (it marks <html data-sky="css">).
 */
export function Horizon() {
  return (
    <div aria-hidden data-sea-anchor className="pointer-events-none relative -mt-16 h-[max(calc(58vh-5rem),220px)] md:-mt-24">
      <div className="absolute inset-0 hidden bg-[linear-gradient(to_bottom,#14254a,#060c1c_40%,#02040a)] [html[data-sky=css]_&]:block" />
    </div>
  );
}
