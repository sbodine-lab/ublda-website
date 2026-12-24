import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CareerBoard } from "./CareerBoard";
import { NetworkTiles } from "./NetworkTiles";
import { copies } from "./photoSizes";
import { SpeakerTiles } from "./SpeakerCollage";

const work: { title: string; text: string; link: string; to: string; image?: string; alt?: string; art?: ReactNode }[] = [
  {
    title: "Speakers",
    text: "The seven people who spoke with us in 2026 work in business, law, film and research.",
    art: <SpeakerTiles />,
    link: "Meet the speakers",
    to: "/speakers",
  },
  {
    title: "Consulting",
    text: "Undergraduates work with disability-forward organizations and companies that want to be more accessible.",
    link: "See UBLDA Consulting",
    to: "/consulting",
    image: "/consulting/ross-sky-1000.webp",
    alt: "The courtyard at the Ross School of Business",
  },
  {
    title: "Networking",
    text: "Meet Ross MBA students through BLDA, the Ross MBA club.",
    link: "See our community",
    to: "/community",
    art: <NetworkTiles />,
  },
];

export function WhatWeDo() {
  return (
    <section className="club-work" id="what-we-do" aria-labelledby="work-title">
      <div className="club-row">
        <h2 id="work-title">What we do</h2>
        <Link to="/about">About the club</Link>
      </div>
      <ul>
        {work.map(({ title, text, link, to, image, alt, art }) => (
          <li key={title}>
            <Link to={to}>
              {art ?? (
                <span className="work-photo">
                  <img src={image} srcSet={copies(image)} sizes="(max-width: 767px) 94vw, 32vw" alt={alt} loading="lazy" decoding="async" />
                </span>
              )}
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="work-link">{link}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A resource on the site rather than something the club does, so it sits apart. */
export function CareersAndSupport() {
  return (
    <section className="club-careers" aria-labelledby="careers-title">
      <CareerBoard />
      <div>
        <h2 id="careers-title">Careers and support</h2>
        <p>
          Our website lists over 100 opportunities, from internships and
          scholarships to conferences, plus a guide to U&#8288;-&#8288;M
          disability resources.
        </p>
        <Link to="/opportunities">Browse opportunities</Link>
        <Link to="/resources">Find disability resources</Link>
      </div>
    </section>
  );
}
