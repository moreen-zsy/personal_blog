const stats = [
  { value: "7+", label: "Years Experience" },
  { value: "30+", label: "Projects Delivered" },
  { value: "15+", label: "Happy Clients" },
  { value: "8", label: "Design Awards" },
];

export default function Hero() {
  return (
    <section className="hero" id="about">
      <div className="container">
        <div className="hero__content">
          <p className="hero__eyebrow">
            <span className="hero__eyebrow-line" aria-hidden="true" />
            Archive Index — 2020 to 2025
          </p>
          <h1 className="hero__title">
            A record of work <em>&amp;</em> the stories behind it.
          </h1>
          <p className="hero__subtitle">
            A curated chronicle of projects, milestones, and the decisions that shaped them. From concept to launch,
            each entry documents a step in the practice of building thoughtful, human-centred software.
          </p>
          <div className="hero__actions">
            <a href="#timeline" className="btn btn--primary">
              Browse the Archive
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
                <path d="M1.5 6.5H11.5M7.5 2.5L11.5 6.5L7.5 10.5" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </a>
            <a href="#contact" className="btn btn--secondary">
              Get in Touch
            </a>
          </div>
        </div>

        <div className="hero__stats">
          {stats.map((stat) => (
            <div className="stat" key={stat.label}>
              <span className="stat__value">{stat.value}</span>
              <span className="stat__label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
