/** Shown while a public page loads: an empty page in the site's own background, so nothing flashes in another style. */
export default function WelcomeLoading() {
  return <div className="al min-h-svh bg-(--al-bg)" aria-busy="true" />;
}
