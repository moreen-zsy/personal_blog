export default function CTASection() {
  return (
    <section className="cta" id="contact">
      <div className="container">
        <div className="cta__card">
          <h2 className="cta__title">Have a project in mind?</h2>
          <p className="cta__desc">
            Let&apos;s collaborate to bring your vision to life. Whether it&apos;s a web app, mobile experience, or
            design system — I&apos;d love to hear about it.
          </p>
          <a href="mailto:hello@example.com" className="btn btn--primary">
            Start a Conversation
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
              <path d="M1.5 6.5H11.5M7.5 2.5L11.5 6.5L7.5 10.5" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
