import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { INSTITUTION } from "@/lib/institution";
export const dynamic = "force-dynamic";
export default async function PublicationsPage() {
  const items = await prisma.announcement
    .findMany({
      where: { isPublic: true },
      orderBy: { publishedAt: "desc" },
      select: {
        id: true,
        title: true,
        summary: true,
        body: true,
        category: true,
        publishedAt: true,
      },
    })
    .catch(() => []);
  return (
    <div className="public-inner">
      <div className="page-width inner-heading">
        <h1>News &amp; briefings.</h1>
        <p>
          Institutional updates, laboratory briefings and public health
          communications.
        </p>
        <div className="editorial-notice">
          Published institutional sources appear first. Demonstration
          announcements are labelled separately below.
        </div>
      </div>
      <section className="page-width institutional-sources">
        <h2>From the institutional record.</h2>
        <a href={INSTITUTION.historySource}>
          <span>NCDC · Institutional history</span>
          <strong>Nigeria’s Public Health Legacies: CPHL</strong>
          <span>Read the source ↗</span>
        </a>
        <a href={INSTITUTION.biorepositorySource}>
          <span>IHVN · August 2022</span>
          <strong>IHVN establishes Bio-repository at CPHL</strong>
          <span>Read the source ↗</span>
        </a>
        <a href={INSTITUTION.renovationSource}>
          <span>ASLM · May 2024</span>
          <strong>Genomic surveillance and laboratory renovation</strong>
          <span>Read the source ↗</span>
        </a>
      </section>
      <div className="page-width publications-list">
        <h2 className="demo-announcements-heading">
          Demonstration announcements
        </h2>
        {items.length ? (
          items.map((item) => (
            <article id={item.id} key={item.id}>
              <div className="publication-dateline">
                <time dateTime={item.publishedAt.toISOString()}>
                  {formatDate(item.publishedAt)}
                </time>
                <span>{item.category.replace(/_/g, " ")}</span>
                <span className="demo-label">Illustrative record</span>
              </div>
              <div>
                <h2>{item.title}</h2>
                <p className="publication-summary">{item.summary}</p>
                <p>{item.body}</p>
              </div>
            </article>
          ))
        ) : (
          <div className="publication-empty">
            <h2>The next chapter is on its way.</h2>
            <p>
              Verified reports and institutional updates will appear here when
              published.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
