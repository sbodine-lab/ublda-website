import { useState, type CSSProperties, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { ApplicationButton, Button, Callout, Intro, Studio } from "./Studio";
import { GenerativeArt } from "./GenerativeArt";
import { BusinessCase } from "./BusinessCase";
import { RossHero } from "./RossHero";
import { AREAS, RESEARCH } from "./research";
import { CONSULTANTS, LEADERS, PARTNERS, PARTNER_STATEMENT, ROSS_ADDRESS, CONTACT_MAILTO } from "./content";
import { CONSULTING_FORM_URL, MEMBERSHIP_FORM_URL } from "../../lib/forms";
import { useConsultingApplication } from "../../lib/useConsultingApplication";
import {
  APPLY_DEADLINE_LABEL,
  APPLY_WINDOW_SHORT,
  INTERVIEW_WINDOW_SHORT,
  INTERVIEW_FORMAT,
  OFFERS_SHORT,
  KICKOFF_SHORT,
} from "../../lib/applyForm";

const enterDelay = (ms: number) =>
  ({ "--enter-delay": `${ms}ms` }) as CSSProperties;

const LOGO_ASSETS: Record<string, string> = {
  "/partners-arc-thrift.png": "/consulting/logos/arc-thrift.svg",
  "/partners-nestidd.png": "/consulting/logos/nestidd.svg",
};

function BrandLogo({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      className={`st-brand-logo${src.includes("blda") ? " st-brand-logo--reverse" : ""}`}
      src={LOGO_ASSETS[src] || src}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  );
}

function ServiceArt({ area }: { area: (typeof AREAS)[number] }) {
  return <GenerativeArt kind={area.id} />;
}
function ServiceCards() {
  return (
    <div className="st-service-cards">
      {AREAS.map((area) => (
        <Link
          to={`/consulting/services/${area.id}`}
          className="st-service-card"
          key={area.id}
        >
          <ServiceArt area={area} />
          <div className="st-card-scrim" />
          <div className="st-service-desc">{area.desc}</div>
          <h3>
            {area.title}
            <ArrowUpRight size={28} />
          </h3>
        </Link>
      ))}
    </div>
  );
}
function InsightCards({ filter = "All", headingLevel = 3 }: { filter?: string; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="st-insight-cards">
      {RESEARCH.filter(
        (item) => filter === "All" || item.category === filter,
      ).map((item) => (
        <Link
          key={item.id}
          to={`/consulting/insights/${item.id}`}
          className="st-insight-card"
        >
          <div
            className={`st-insight-art st-insight-art--${RESEARCH.indexOf(item)}`}
          >
            <span>{item.value}</span>
            <p className="st-metric-label">{item.metricLabel}</p>
            <ArrowUpRight size={32} />
          </div>
          <p className="st-eyebrow">{item.source}</p>
          <Heading>{item.title}</Heading>
          <p className="st-insight-date">{item.date}</p>
        </Link>
      ))}
    </div>
  );
}
function People({ full = false }: { full?: boolean }) {
  return (
    <div className="st-people">
      {LEADERS.map((person, i) => (
        <article key={person.email} className="st-person" data-enter>
          <div
            className={`st-person-art st-person-art--${i}`}
            aria-hidden="true"
          >
            <span>
              {person.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </span>
            <div />
          </div>
          <h2>{person.name}</h2>
          <p>{person.role}</p>
          <a className="st-text-link" href={`mailto:${person.email}`}>
            {person.email}
            <ArrowUpRight size={16} />
          </a>
          {full && (
            <a className="st-text-link" href={person.linkedin}>
              LinkedIn <ArrowUpRight size={16} />
            </a>
          )}
        </article>
      ))}
    </div>
  );
}
function Consultants() {
  return (
    <div className="st-consultants">
      <h2 className="st-section-heading" data-enter>Consultants</h2>
      <div className="st-consultant-grid">
        {CONSULTANTS.map((person) => (
          <article key={person.name} className="st-consultant" data-enter>
            <h3>{person.name}</h3>
            <p>{person.role}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
function ClientLogos() {
  return (
    <div className="st-client-logos">
      <figure>
        <BrandLogo src="/partners-arc-thrift.png" alt="Arc Thrift Stores" />
        <figcaption>Fall 2026 consulting client</figcaption>
      </figure>
      <figure>
        <BrandLogo src="/client-the-arc.svg" alt="The Arc" />
        <figcaption>National disability advocacy network</figcaption>
      </figure>
    </div>
  );
}
function Timeline() {
  const stages = [
    [
      "Apply",
      APPLY_WINDOW_SHORT,
      `Three short answers and an optional resume. Deadline: ${APPLY_DEADLINE_LABEL}.`,
    ],
    [
      "Interviews",
      INTERVIEW_WINDOW_SHORT,
      `${INTERVIEW_FORMAT} Invited applicants will receive confirmed dates and times.`,
    ],
    ["Decisions", OFFERS_SHORT, ""],
    ["Kickoff", KICKOFF_SHORT, "Project work begins after onboarding. The date will be confirmed with the team and client."],
  ];
  return (
    <div className="st-timeline">
      {stages.map(([name, date, text], i) => (
        <article key={name}>
          <span>0{i + 1}</span>
          <div>
            <p className="st-eyebrow">{date}</p>
            <h3>{name}</h3>
            {text && <p>{text}</p>}
          </div>
        </article>
      ))}
    </div>
  );
}

export function StudioHome() {
  return (
    <Studio title="Home" hero>
      <section className="st-hero st-hero--photo">
        <RossHero />
        <div className="st-wrap st-hero-content">
          <h1>
            <span data-enter>Pro bono consulting</span>
            {' '}
            <span data-enter style={enterDelay(250)}>
              by U-M students</span>
          </h1>
          <div className="st-actions" data-enter style={enterDelay(600)}>
            <Button to="/consulting/contact" solid>Propose a project</Button>
            <Button to="/consulting/work">Our work with Arc Thrift</Button>
          </div>
        </div>
      </section>
      <section className="st-wrap st-positioning">
        <div className="st-statement" data-enter>
          <p>
            We’re the consulting team at Undergraduate Business Leaders for
            Diverse Abilities, a student club at Michigan Ross. We work with
            companies and nonprofits that employ or serve people with disabilities.
          </p>
          <p>
            Thinking about expanding a program or reaching new customers?
            Tell us what you need to decide. Our analysts can research demand,
            compare costs and recommend a next step.
          </p>
          <p className="st-campus-affiliation">{PARTNER_STATEMENT}</p>
        </div>
      </section>
      <section
        className="st-wrap st-client-feature"
        aria-labelledby="client-heading"
        data-enter
      >
        <div className="st-client-copy">
          <p className="st-eyebrow">Our first client · Fall 2026</p>
          <h2 id="client-heading">Arc Thrift Stores of Colorado</h2>
          <Button to="/consulting/work">View project</Button>
        </div>
        <div className="st-client-details">
          <div className="st-client-detail">
            <BrandLogo src="/partners-arc-thrift.png" alt="Arc Thrift Stores" />
            <div>
              <h3>What Arc Thrift does</h3>
              <p>
                Arc Thrift employs people with intellectual and developmental
                disabilities. Its Arc University classes cover everyday skills
                like managing money and using a computer.
              </p>
            </div>
          </div>
          <div className="st-client-detail">
            <BrandLogo src="/client-the-arc.svg" alt="The Arc" />
            <div>
              <h3>How The Arc fits in</h3>
              <p>
                Arc Thrift uses proceeds from its stores to support local
                chapters of The Arc in Colorado and New Mexico. Those chapters
                advocate for people with disabilities and their families.
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="st-experience">
        <div className="st-wrap">
          <div className="st-section-top" data-enter>
            <h2 className="st-section-heading">How we<br />{' '}work</h2>
            <p>Our first team paired seven analysts with two student project managers. The managers review the analysts’ work each week.</p>
          </div>
          <div className="st-experience-grid">
            <article data-enter>
              <span aria-hidden="true">01</span>
              <h3>Start with a question</h3>
              <p>We ask the client what they need to decide and what would make an option worth pursuing.</p>
            </article>
            <article data-enter>
              <span aria-hidden="true">02</span>
              <h3>Compare options</h3>
              <p>Analysts look at how other organizations have handled similar problems. They weigh the costs and benefits of each approach for the client.</p>
            </article>
            <article data-enter>
              <span aria-hidden="true">03</span>
              <h3>Make a recommendation</h3>
              <p>We walk the client through our recommendation, the tradeoffs and what we still don’t know.</p>
            </article>
          </div>
          <Button to="/consulting/practice">What analysts do</Button>
        </div>
      </section>
      <section className="st-wrap st-club-story" data-enter>
        <h2>From a talk<br />to a project</h2>
        <div>
          <p>
            In April 2026, Arc Thrift CEO Lloyd Lewis spoke with UBLDA
            members about employing people with disabilities. By fall, our
            first analyst team was working with his organization.
          </p>
          <p>
            Speaker events are open to all U-M students. Undergraduates who
            want to work on a project can apply separately for an analyst role.
            You don’t need prior consulting experience.
          </p>
          <div className="st-actions">
            <Button to="/speakers#lloyd-lewis">Meet our speakers</Button>
            <Button to="/consulting/apply">Analyst recruiting</Button>
          </div>
        </div>
      </section>
      <section className="st-wrap st-section" data-enter>
        <h2 className="st-section-heading">Project ideas</h2>
        <ServiceCards />
        <div className="st-service-inquiry">
          <Button to="/consulting/contact">Discuss a project</Button>
        </div>
      </section>
      <section className="st-team-section">
        <div className="st-wrap">
          <div className="st-section-top" data-enter>
            <h2 className="st-section-heading">Our team</h2>
            <Button to="/consulting/leadership">Meet the project managers</Button>
          </div>
          <People />
          <Consultants />
        </div>
      </section>
      <BusinessCase />
      <Callout join />
    </Studio>
  );
}

export function StudioServices() {
  return (
    <Studio title="How we can help" dark>
      <Intro title="How we can help">
        <p>
          Arc Thrift Stores of Colorado is our first client. For future pro bono
          projects, student teams could research business questions for
          disability-focused organizations or accessibility questions for
          companies. Each project would need a scope the team can complete in
          one semester.
        </p>
      </Intro>
      <div className="st-wrap st-service-rows">
        {AREAS.map((area) => (
          <section className="st-service-row" key={area.id} data-enter>
            <div className="st-service-image">
              <ServiceArt area={area} />
            </div>
            <div>
              <h2>{area.title}</h2>
              <p>{area.desc}</p>
              <Button to={`/consulting/services/${area.id}`}>
                View project ideas
              </Button>
            </div>
          </section>
        ))}
      </div>
      <section className="st-wrap st-scope-note">
        <p>
          Before accepting a project, we would agree on the question, available
          information and timeline with your team. Student research can inform
          business recommendations; it does not provide legal advice or
          compliance certification.
        </p>
      </section>
      <Callout />
    </Studio>
  );
}
export function StudioServiceDetail() {
  const { service } = useParams();
  const area = AREAS.find((a) => a.id === service);
  if (!area) return <Navigate to="/consulting/services" replace />;
  return (
    <Studio key={area.id} title={area.title} dark>
      <Intro title={area.title}>
        <p>{area.desc}</p>
      </Intro>
      <div className="st-wrap st-detail-art">
        <ServiceArt area={area} />
      </div>
      <section className="st-wrap st-detail-body" data-enter>
        <h2>
          What a project
          <br />could look like.
        </h2>
        <div>
          <p>{area.detail}</p>
          <h3>Possible project topics</h3>
          <ul>
            {area.examples.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          <p>We would agree on a research question and project scope with your organization before taking on any of these topics.</p>
          <Button to="/consulting/contact">Discuss a project</Button>
        </div>
      </section>
      <Callout />
    </Studio>
  );
}
export function StudioWork() {
  return (
    <Studio title="Our first client">
      <Intro
        title={
          <>
            Our work with
            <br />
            <em>Arc Thrift Stores</em>
          </>
        }
      >
        <ClientLogos />
        <p>
          Our first client, Arc Thrift Stores of Colorado, runs a program
          called Arc University. Employees take classes on practical skills,
          from planning a trip on public transit to managing a budget.
        </p>
      </Intro>
      <section className="st-wrap st-work-row" data-enter>
        <div className="st-work-logo">
          <BrandLogo src="/partners-arc-thrift.png" alt="Arc Thrift Stores" />
        </div>
        <div>
          <p className="st-eyebrow">Our first client · Fall 2026</p>
          <h2>Arc Thrift Stores of Colorado</h2>
          <p>
            Arc Thrift Stores is a nonprofit retailer that funds disability
            advocacy and employs people with intellectual and developmental
            disabilities throughout its operations.
          </p>
          <p>
            Arc Thrift’s CEO sponsors our work on Arc University. Seven
            undergraduate analysts joined the project in fall 2026, led by
            two student project managers.
          </p>
          <Button href="https://arcthrift.com">Visit Arc Thrift Stores</Button>
        </div>
      </section>
      <section className="st-wrap st-detail-body">
        <h2>
          How we work
          <br />
          with Arc Thrift
        </h2>
        <div>
          <p>
            Our analysts study comparable programs and consider which
            approaches could work for Arc University. The team’s goal is to
            give Arc Thrift a recommendation and explain the evidence behind it.
          </p>
          <Button to="/consulting/practice">Our program</Button>
        </div>
      </section>
      <Callout join />
    </Studio>
  );
}
export function StudioPractice() {
  return (
    <Studio title="Our program">
      <Intro
        title={
          <>
            How our consulting
            <br />
            <em>program works</em>
          </>
        }
      >
        <p>
          Michigan undergraduates work in small teams on pro bono projects
          for organizations that employ or serve people with disabilities.
        </p>
        <p>
          Our first team formed in fall 2026 to work with Arc Thrift Stores
          of Colorado on its employee education program, Arc University.
        </p>
      </Intro>
      <section className="st-wrap st-detail-body" data-enter>
        <h2>
          What analysts do
        </h2>
        <div>
          <p>
            Analysts research the client’s question and compare options.
            Project managers review the work each week and help the team
            prepare its recommendations for the client.
          </p>
          <p>
            U-M undergraduates in any major or class year can apply.
            No consulting experience is required.
          </p>
          <ApplicationButton />
        </div>
      </section>
      <section className="st-wrap st-section">
        <h2 className="st-section-heading">The Fall 2026 timeline</h2>
        <Timeline />
      </section>
      <Callout join />
    </Studio>
  );
}
export function StudioLeadership() {
  return (
    <Studio title="Our team">
      <Intro
        title={
          <>
            Meet our
            <br />
            <em>team.</em>
          </>
        }
      >
        <Button to="/team">View the full E-board</Button>
      </Intro>
      <section className="st-wrap st-leadership">
        <h2 className="st-section-heading" data-enter>Our team</h2>
        <People full />
        <Consultants />
      </section>
      <Callout join />
    </Studio>
  );
}
export function StudioPartners() {
  return (
    <Studio title="Our connections">
      <Intro
        title={
          <>
            Organizations
            <br />
            <em>connected to UBLDA</em>
          </>
        }
      >
        <p>{PARTNER_STATEMENT}</p>
      </Intro>
      <div className="st-wrap st-partner-grid">
        {PARTNERS.map((partner) => (
          <article key={partner.src}>
            <div>
              <BrandLogo src={partner.src} alt="" />
            </div>
            <h2>{partner.alt.split(" — ")[0]}</h2>
            <p>{partner.role}</p>
          </article>
        ))}
      </div>
      <Callout join />
    </Studio>
  );
}
export function StudioInsights() {
  const [filter, setFilter] = useState("All");
  return (
    <Studio title="Research & insights">
      <Intro
        title={
          <>
            Research on disability
            <br />
            <em>in business</em>
          </>
        }
      >
        <p>
          These studies examine how disability and accessibility relate to
          customers, employment, and company performance. Each article connects
          the findings to decisions organizations make and questions students
          can explore, with links to the original research and its limitations.
        </p>
      </Intro>
      <section className="st-wrap st-section">
        <div className="st-filters" role="group" aria-label="Filter insights">
          {["All", "Perspective", "Research", "Data"].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <p className="sr-only" role="status">{RESEARCH.filter(item => filter === "All" || item.category === filter).length} insights shown{filter === "All" ? "" : ` in ${filter}`}.</p>
        <InsightCards filter={filter} headingLevel={2} />
      </section>
      <Callout join />
    </Studio>
  );
}
export function StudioInsight() {
  const { insight } = useParams();
  if (insight === "removing-hiring-barriers") return <Navigate to="/consulting/insights/accommodations-and-retention" replace />;
  const item = RESEARCH.find((r) => r.id === insight);
  if (!item) return <Navigate to="/consulting/insights" replace />;
  return (
    <Studio key={item.id} title={item.title}>
      <Intro eyebrow={item.date} title={item.title}>
        <p>{item.summary}</p>
      </Intro>
      <article className="st-wrap st-article">
        <div className="st-article-stat">
          {item.value}
          <p className="st-article-metric-label">{item.metricLabel}</p>
          <small>{item.source}<br />{item.date}</small>
        </div>
        <div>
          <h2>Why it matters as a business student</h2>
          <p>{item.studentRelevance}</p>
          <p>{item.studentApplication}</p>
          <h2>What it means for business</h2>
          <p>{item.takeaway}</p>
          <h2>What the data shows</h2>
          <p>{item.context}</p>
          <a className="st-text-link" href={item.url}>
            Read the original source <ArrowUpRight size={18} />
          </a>
          <p className="st-article-note">
            These findings come from the cited researchers and organizations,
            rather than UBLDA client projects. Source checked {item.checkedAt ?? "September 17, 2026"}.
          </p>
          <Button to="/consulting/insights">All insights</Button>
        </div>
      </article>
      <Callout join />
    </Studio>
  );
}
function InquiryForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending" || status === "sent") return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setStatus("sending");
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true) throw new Error(result.error || "Your message could not be sent. Please try again.");
      form.reset();
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error && err.name === "Error" ? err.message : "Your message could not be sent. Please try again.");
      setStatus("error");
    }
  };
  return (
    <form className="st-inquiry" onSubmit={submit} aria-describedby="inquiry-instructions" aria-busy={status === "sending"}>
      <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="st-form-row">
        <label>
          Full name (required)
          <input name="name" autoComplete="name" required maxLength={120} />
        </label>
        <label>
          Organization (optional)
          <input
            name="organization"
            autoComplete="organization"
            maxLength={160}
          />
        </label>
      </div>
      <label>
        Email (required)
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
        />
      </label>
      <label>
        What would you like to ask us? (required)
        <textarea name="message" rows={4} required maxLength={4000} />
      </label>
      <button className="st-button st-button--solid" type="submit" disabled={status === "sending" || status === "sent"}>
        <ArrowRight size={16} />
        {status === "sending" ? "Sending…" : status === "sent" ? "Message sent" : "Send message"}
      </button>
      <p className="st-form-note" id="inquiry-instructions">
        Sends your message to Alex Forstner, with Cooper Perry, Alexa Chiang, and Sam Bodine copied.
      </p>
      <p role="status">{status === "sent" && "Your message has been sent. Alex will reply to the email address you provided."}</p>
      {status === "error" && <p role="alert">{error} <a href={CONTACT_MAILTO}>Email Alex directly</a>.</p>}
    </form>
  );
}
export function StudioContact() {
  const { state: windowState } = useConsultingApplication();
  return (
    <Studio title="Get in touch">
      <Intro
        title={
          <>
            Contact
            <br />
            <em>UBLDA Consulting.</em>
          </>
        }
      >
        <p>
          Email Alex Forstner with your organization’s name, the decision
          you’re facing and any deadlines. You can also reach Alex with
          questions about joining the analyst team.
        </p>
        <div className="st-contact-emails">
          <a href={CONTACT_MAILTO}>alexfors@umich.edu<ArrowUpRight size={22} /></a>
        </div>
      </Intro>
      <section className="st-wrap st-contact-form" id="contact-form">
        <div>
          <h2>Contact the team</h2>
          <address>
            {ROSS_ADDRESS.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </address>
        </div>
        {window.location.hostname === "ublda.org" || window.location.hostname === "www.ublda.org" ? (
          <Button href={CONTACT_MAILTO} solid>Email Alex Forstner</Button>
        ) : <InquiryForm />}
      </section>
      <section className="st-join" id="join">
        <div className="st-wrap">
          <div className="st-section-top">
            <h2 className="st-section-heading">
              Fall 2026
              <br />
              analyst applications.
            </h2>
            <p>
              We welcome applications from disabled and non-disabled University
              of Michigan undergraduates across all majors and class years
              with no prior consulting experience required.
            </p>
          </div>
          <details open>
            <summary>
              Consulting analyst <span>Fall 2026</span>
            </summary>
            <div className="st-opening">
              <div>
                <p>
                  Seven analysts joined two project managers in fall 2026 to
                  work with Arc Thrift Stores of Colorado on Arc University.
                </p>
                <p>
                  {windowState === "open"
                    ? `Apply by ${APPLY_DEADLINE_LABEL}.`
                    : windowState === "before"
                      ? "Fall 2026 applications open September 2."
                      : "Fall 2026 applications are closed. We’ll post winter recruiting dates here when they’re confirmed."}
                </p>
                {windowState === "open" ? (
                  <Button href={CONSULTING_FORM_URL} solid>
                    Apply
                  </Button>
                ) : (
                  <Button to="/consulting/apply">Recruiting updates</Button>
                )}
              </div>
              <Timeline />
            </div>
          </details>
          <details>
            <summary>
              General member <span>Fall 2026 signup</span>
            </summary>
            <div className="st-opening">
              <p>
                General members take part in speaker events and club activities
                with other students interested in disability in business.
                Membership is free and open to all U-M students without a
                selection process.
              </p>
              <Button href={MEMBERSHIP_FORM_URL}>Join UBLDA</Button>
            </div>
          </details>
        </div>
      </section>
    </Studio>
  );
}
