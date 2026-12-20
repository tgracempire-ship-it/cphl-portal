import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { ReferralSelector } from "@/components/public/referral-selector";
import { INSTITUTION } from "@/lib/institution";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
const divisions = [
  {
    name: "Genomics & sequencing",
    copy: "Understanding pathogens through molecular surveillance and sequencing.",
    href: "genomics",
  },
  {
    name: "Reference diagnostics",
    copy: "Connecting referring laboratories with confirmatory diagnostic support.",
    href: "diagnostics",
  },
  {
    name: "Quality management",
    copy: "Documented processes, controlled reviews and continuous improvement.",
    href: "quality",
  },
  {
    name: "Biosafety & biosecurity",
    copy: "Supporting a culture of safety, competency and responsible laboratory practice.",
    href: "biosafety",
  },
];

export default async function HomePage() {
  const announcements = await prisma.announcement
    .findMany({
      where: { isPublic: true },
      orderBy: { publishedAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        summary: true,
        category: true,
        publishedAt: true,
      },
    })
    .catch(() => []);
  return (
    <div className="institution-home">
      <section className="home-introduction">
        <div className="page-width home-hero-layout">
          <div className="home-hero-copy">
            <h1>Central Public Health Laboratory.</h1>
            <p>Science in service of public health. Yaba, Lagos.</p>
            <p>
              A campus of the NCDC National Reference Laboratory, serving public
              health from Yaba.
            </p>
            <div className="hero-actions">
              <Link href="/capabilities" className="action-button">
                Explore our capabilities <ArrowRight size={17} />
              </Link>
              <Link href="#referral-planning" className="hero-secondary">
                Plan a specimen referral <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
          <figure className="home-building">
            <Image
              src="/images/verified/aslm-cphl-1.jpg"
              alt="The Central Public Health Laboratory building in Yaba, Lagos"
              width={497}
              height={279}
              sizes="(max-width: 900px) 100vw, 50vw"
              preload
            />
            <figcaption>
              CPHL, Yaba.{" "}
              <a href={INSTITUTION.renovationSource}>
                Original photograph: ASLM
              </a>
            </figcaption>
          </figure>
        </div>
      </section>
      <section className="capabilities-band">
        <div className="page-width capabilities-layout">
          <div className="section-intro">
            <h2>Laboratory capabilities.</h2>
            <p>
              Explore the disciplines and systems that bring reference services,
              scientific practice and institutional quality together.
            </p>
            <Link href="/capabilities" className="text-link">
              Explore the directory <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="division-index">
            {divisions.map((d) => (
              <Link
                key={d.href}
                href={`/capabilities#${d.href}`}
                className="division-row"
              >
                <div>
                  <h3>{d.name}</h3>
                  <p>{d.copy}</p>
                </div>
                <ArrowUpRight size={22} />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section
        id="referral-planning"
        className="page-width home-referral-layout"
      >
        <div className="home-referral-intro">
          <h2>Before you send a specimen.</h2>
          <p>
            Choose the relevant referral stream and review the guidance. Confirm
            the receiving laboratory and specimen requirements before arranging
            transport.
          </p>
          <Link href="/submit-sample" className="text-link">
            Read the referral guide <ArrowUpRight size={17} />
          </Link>
        </div>
        <ReferralSelector />
      </section>
      <section className="editorial-section page-width">
        <div className="section-heading">
          <h2>Latest updates.</h2>
          <Link href="/publications" className="text-link">
            All news & briefings <ArrowUpRight size={17} />
          </Link>
        </div>
        <p className="publication-notice">
          Demonstration records · Official publications and announcements will
          replace these examples.
        </p>
        <div className="news-index">
          {announcements.length ? (
            announcements.map((item) => (
              <article key={item.id}>
                <div className="news-meta">
                  <span>{item.category.replace(/_/g, " ")}</span>
                  <time dateTime={item.publishedAt.toISOString()}>
                    {formatDate(item.publishedAt)}
                  </time>
                </div>
                <h3>
                  <Link href={`/publications#${item.id}`}>
                    {item.title}
                    <ArrowUpRight size={19} />
                  </Link>
                </h3>
                <p>{item.summary}</p>
                <span className="demo-label">Illustrative record</span>
              </article>
            ))
          ) : (
            <p className="empty-publications">
              Verified institutional updates will appear here when available.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
