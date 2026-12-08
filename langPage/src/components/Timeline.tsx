import { useState } from "react";
import { projects, type Project } from "../data/projects";

/* ---------- inline SVG icons (no emoji) ---------- */

function ExternalIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true">
      <path d="M2.5 8.5L8.5 2.5M8.5 2.5H3.5M8.5 2.5V7.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
      <path d="M1.5 6.5H11.5M7.5 2.5L11.5 6.5L7.5 10.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="10" height="10" stroke="currentColor" strokeWidth="1" />
      <path d="M5.5 4.75V7.75" stroke="currentColor" strokeWidth="1.1" />
      <path d="M5.5 3.1V3.55" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

/* ---------- single timeline entry ---------- */

function TimelineEntry({ project }: { project: Project }) {
  const [captionOpen, setCaptionOpen] = useState(false);

  return (
    <li className="entry">
      <div className="entry__marker">
        <time className="entry__year" dateTime={String(project.year)}>
          {project.year}
        </time>
      </div>
      <span className="entry__dot" aria-hidden="true" />

      <div className="entry__grid">
        {/* ---- Image ---- */}
        <figure className="entry__figure">
          <div className="entry__frame">
            <span className="corner corner--tl" aria-hidden="true" />
            <span className="corner corner--tr" aria-hidden="true" />
            <span className="corner corner--bl" aria-hidden="true" />
            <span className="corner corner--br" aria-hidden="true" />
            <img src={project.image} alt={project.imageAlt} loading="lazy" width="800" height="560" />
          </div>
          <figcaption className="entry__caption">
            <span className="entry__plate">{project.plate}</span>
            <button
              type="button"
              className="entry__caption-btn"
              onClick={() => setCaptionOpen((open) => !open)}
              aria-expanded={captionOpen}
            >
              <InfoIcon />
              {captionOpen ? "Close Caption" : "Open Caption"}
            </button>
          </figcaption>
          {captionOpen && project.caption && <p className="entry__caption-text">{project.caption}</p>}
        </figure>

        {/* ---- Text content ---- */}
        <div className="entry__content">
          <div className="entry__badges">
            <span className="badge badge--date">{project.date}</span>
            <span className="badge badge--cat">{project.category}</span>
            <span className="entry__ref">{project.ref}</span>
          </div>

          <h3 className="entry__title">{project.title}</h3>
          <p className="entry__desc">{project.description}</p>

          <div className="entry__links">
            {project.links.map((link) => (
              <a key={link.label} className="entry__link" href={link.href} target="_blank" rel="noreferrer">
                <ExternalIcon />
                {link.label}
              </a>
            ))}
          </div>

          <a className="entry__cta" href={project.link ?? "#"}>
            Open Archive File
            <ArrowIcon />
          </a>
        </div>
      </div>
    </li>
  );
}

/* ---------- section ---------- */

export default function Timeline() {
  return (
    <section className="timeline-section" id="timeline">
      <div className="container">
        <header className="section-header">
          <p className="section-eyebrow">
            <span className="section-eyebrow-line" aria-hidden="true" />
            Archive Index
          </p>
          <h2 className="section-title">Selected Work</h2>
          <p className="section-desc">
            A chronicle of projects and milestones — each entry is a chapter in the record of growth, craft, and
            creative exploration.
          </p>
        </header>

        <ol className="timeline">
          {projects.map((project) => (
            <TimelineEntry key={project.id} project={project} />
          ))}
        </ol>
      </div>
    </section>
  );
}
