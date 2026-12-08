const navLinks = [
  { href: "#timeline", label: "Projects" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];

const socialLinks = [
  { href: "https://github.com", label: "GitHub" },
  { href: "https://linkedin.com", label: "LinkedIn" },
  { href: "https://twitter.com", label: "Twitter" },
  { href: "https://dribbble.com", label: "Dribbble" },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <span className="footer__logo">Alex Rivera</span>
            <p className="footer__tagline">
              Crafting digital experiences with precision and care. Based in San Francisco, working worldwide.
            </p>
          </div>

          <nav className="footer__col" aria-label="Footer">
            <h4>Navigation</h4>
            <ul>
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer__col">
            <h4>Connect</h4>
            <ul>
              {socialLinks.map((link) => (
                <li key={link.label}>
                  <a href={link.href} target="_blank" rel="noreferrer">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h4>Get in Touch</h4>
            <ul>
              <li>
                <a href="mailto:hello@example.com">hello@example.com</a>
              </li>
              <li>San Francisco, CA</li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <p>© {new Date().getFullYear()} Alex Rivera. All rights reserved.</p>
          <p>Built with React &amp; Vite</p>
        </div>
      </div>
    </footer>
  );
}
