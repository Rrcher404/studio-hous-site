import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { Reveal } from "@/components/Reveal";
import { Footer } from "@/components/Footer";
import { ContactForm } from "@/components/ContactForm";

/**
 * Hous Starter — UNLISTED on purpose. It is linked from pitches and NervaHous only.
 * Keep it out of lib/nav.ts, app/sitemap.ts, and /hous-sites/: a $750 tier beside
 * Editorial undercuts Editorial. Do not block it in robots.ts either; crawlers have
 * to reach the page to see the noindex below.
 */
export const metadata: Metadata = {
  title: "Hous Starter: a website in 7 days | Hous Sites by SolHous",
  description:
    "Three pages, live in 7 days, $750. Tap-to-call, a contact form, and your Google Business listing set up, for local owners without a website.",
  alternates: { canonical: "https://solhous.com/starter/" },
  robots: { index: false, follow: true },
  openGraph: {
    title: "Hous Starter: a website in 7 days",
    description: "Three pages, live in 7 days, $750. For local owners without a website.",
    type: "website",
    url: "https://solhous.com/starter/",
    images: [{ url: "https://solhous.com/media/studio/studio-02.jpg" }],
  },
  twitter: { card: "summary_large_image" },
};

const LAYOUTS = [
  {
    href: "/demos/verbena.html",
    img: "/demos/img/verbena-owner.webp",
    alt: "A stylist in a canvas apron standing in a sunlit studio",
    position: "50% 14%",
    kicker: "For service businesses",
    name: "Verbena",
    body: "Services and prices up front, hours in plain sight, one clear way to book.",
  },
  {
    href: "/demos/kept.html",
    img: "/demos/img/kept-hero.webp",
    alt: "Soaps and candles lined up on a wooden shelf",
    position: "50% 50%",
    kicker: "For shops",
    name: "KEPT",
    body: "Your goods first, the story behind them second, and where to find you.",
  },
];

export default function StarterPage() {
  return (
    <>
      <PageHero
        bgImage="/demos/img/verbena-hero.webp"
        eyebrow="Hous Sites · Hous Starter"
        heading={
          <>
            No website yet.
            <br />
            Live in <em>7 days.</em>
          </>
        }
        sub="Three pages for the local business people already ask about. They look you up, they find you, they call."
        extra={
          <div style={{ marginTop: 30 }}>
            <a className="btn" href="#start">
              Start yours ›
            </a>
          </div>
        }
      />

      <main id="main">
        <section aria-labelledby="offer-h">
          <Reveal className="block" id="offer">
            <p className="roll">Roll 001 · the offer</p>
            <h2 className="big" id="offer-h">
              Three pages.
              <br />
              <em>$750.</em>
            </h2>
            <div className="whogrid">
              <div>Built for phones first</div>
              <div>Tap-to-call, so a visitor is one thumb from you</div>
              <div>A contact form and booking</div>
              <div>A real map to your door</div>
              <div>Your Google Business listing, set up</div>
              <div>A 20-minute call to get it all from you</div>
            </div>
            <div className="firstwords" style={{ marginTop: 48 }}>
              <p>The first 3 clients pay $500.</p>
              <p className="by">Founding rate, in exchange for an honest testimonial</p>
            </div>
          </Reveal>
        </section>

        <section aria-labelledby="layouts-h">
          <Reveal className="block" id="layouts">
            <p className="roll">Roll 002 · the layouts</p>
            <h2 className="big" id="layouts-h">
              Already designed.
              <br />
              Made <em>yours.</em>
            </h2>
            <p className="muted">
              Seven days works because the design is done. We start from one of these and fit it to
              your name, your prices, and your hours. Both businesses are fictional.
            </p>
            <div className="uni" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}>
              {LAYOUTS.map((l) => (
                <a key={l.name} href={l.href} target="_blank" rel="noopener">
                  <div className="im">
                    <img src={l.img} alt={l.alt} loading="lazy" style={{ objectPosition: l.position }} />
                  </div>
                  <div className="tx">
                    <span className="k">{l.kicker}</span>
                    <h3>{l.name}</h3>
                    <p>{l.body}</p>
                    <span className="go">See the layout ›</span>
                  </div>
                </a>
              ))}
            </div>
            <p className="held">
              The pencil in the corner of each one previews the Hous Panel, our self-editing
              dashboard. It is an add-on to our larger builds and not part of
              Starter.
            </p>
          </Reveal>
        </section>

        <section aria-labelledby="after-h">
          <Reveal className="block" id="after">
            <p className="roll">Roll 003 · after launch</p>
            <h2 className="big" id="after-h">
              Looked after.
              <br />
              Room to <em>grow.</em>
            </h2>
            <div className="pro-row" style={{ marginTop: 34 }}>
              <div className="pro">
                <h3>Hous Care Basic</h3>
                <p>
                  Hosting, backups, monitoring, and 15 minutes of text and photo edits each month.
                  New hours, a new price, a better picture: send it and we change it.
                </p>
                <p className="meta">$50/mo · cancel anytime</p>
              </div>
              <div className="pro">
                <h3>When you outgrow it</h3>
                <p>
                  Move up to <Link href="/hous-sites/" style={{ color: "var(--sun)" }}>Hous Editorial</Link> within 6 months and your
                  Starter fee counts toward it.
                </p>
                <p className="meta">Your Starter fee, credited</p>
              </div>
            </div>
          </Reveal>
        </section>

        <section aria-labelledby="start-h">
          <Reveal className="block" id="start">
            <p className="roll">Roll 004 · the first move</p>
            <h2 className="big" id="start-h">
              Tell us what
              <br />
              you <em>do.</em>
            </h2>
            <p className="muted">
              A few lines is plenty. We&rsquo;ll write back to set up your 20-minute call.
            </p>
            <ContactForm
              subject="Hous Starter"
              messagePlaceholder="Your business, your town, and the best number to reach you."
            />
          </Reveal>
        </section>
      </main>

      <Footer
        line={
          <>
            Good work travels by word of mouth.
            <br />
            Give it somewhere to land.
          </>
        }
        meta={
          <>
            Hous Sites · SolHous · Greensboro, North Carolina
            <br />
            <a href="mailto:studio@solhous.com">studio@solhous.com</a>
          </>
        }
        legal="© 2026 SolHous."
      />
    </>
  );
}
