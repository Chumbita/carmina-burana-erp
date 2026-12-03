/**
 * LoginIllustration - Panel decorativo con la imagen de marca.
 * Presentación pura, sin estado ni lógica.
 */
export function LoginIllustration() {
  return (
    <section className="hidden md:block md:w-1/2">
      <img
        src="/assets/images/login-image.jpg"
        alt="Carmina Burana Image"
        className="h-full w-full object-cover"
      />
    </section>
  );
}
