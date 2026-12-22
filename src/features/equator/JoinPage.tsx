import { BLDA_URL } from "./content";
import { Membership } from "./Editions";

export function JoinPage() {
  return (
    <>
      <Membership />
      <section className="ledger">
        <div>
          <h2>Questions</h2>
        </div>
        <div>
          {[
            [
              "Can graduate students join?",
              <>
                UBLDA is for undergraduates. Graduate students can join{" "}
                <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>,
                the MBA club at Ross. Our events are open to every U-M student.
              </>,
            ],
            [
              "Do I need consulting experience?",
              <>
                No. We do expect motivation to learn and effort throughout
                recruiting. To practice case interviews, we most recommend{" "}
                <a href="https://www.youtube.com/@HackingtheCaseInterview">
                  Hacking the Case Interview on YouTube
                </a>
                .
              </>,
            ],
            [
              "How can I request accessibility support?",
              "Tell us on the contact page before the event or email snaber@umich.edu.",
            ],
          ].map(([q, a], i) => (
            <details key={i}>
              <summary>
                {q}
                <span aria-hidden="true">+</span>
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
