import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Extra } from "../../components/Extra";
import { CareerBoard } from "./CareerBoard";
import { NetworkTiles } from "./NetworkTiles";
import { copies } from "./photoSizes";
import { SpeakerTiles } from "./SpeakerCollage";

const work: { title: string; text: string; link: string; to: string; image?: string; alt?: string; art?: ReactNode }[] = [
  {
    title: "Speakers",
    text: "Hear how people with disabilities shape everything from housing to seating at Michigan Stadium.",
    art: <SpeakerTiles />,
    link: "Meet the speakers",
    to: "/speakers",
  },
  {
    title: "Consulting",
    text: "Our first team studied whether Arc Thrift Stores could reach more people by taking its courses online.",
    link: "See UBLDA Consulting",
    to: "/consulting",
    image: "/consulting/ross-sky-1000.webp",
    alt: "The courtyard at the Ross School of Business",
  },
  {
    title: "Community",
    text: "Meet students across U-M who care about disability and business, including Ross MBAs through BLDA.",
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
      <Extra><CareerBoard /></Extra>
      <div>
        <h2 id="careers-title">Careers and support</h2>
        <p>
          Find internships, scholarships and conferences, along with a guide to
          U&#8288;-&#8288;M disability resources.
        </p>
        <Link to="/opportunities">Browse opportunities</Link>
        <Link to="/resources">Find disability resources</Link>
      </div>
    </section>
  );
}
