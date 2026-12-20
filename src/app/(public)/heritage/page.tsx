import { ThenNowGallery } from "@/components/public/then-now-gallery";
import { INSTITUTION } from "@/lib/institution";
const milestones = [
  {
    year: "1937",
    title: "Federal Laboratory Services",
    text: "NCDC traces CPHL’s origins to the Federal Laboratory Services, including its bacteriology work within the Yaba Medical Compound.",
    source: INSTITUTION.historySource,
    credit: "NCDC institutional history",
  },
  {
    year: "1989",
    title: "Commissioned as CPHL",
    text: "The commissioning plaque reproduced in NCDC’s history records 3 November 1989 and the commissioning by Professor Olikoye Ransome-Kuti.",
    source: INSTITUTION.historySource,
    credit: "NCDC institutional history",
  },
  {
    year: "2022",
    title: "A new biorepository chapter",
    text: "IHVN documented the establishment and commissioning of a biorepository at CPHL Yaba, strengthening national specimen biobanking capacity.",
    source: INSTITUTION.biorepositorySource,
    credit: "IHVN commissioning report",
  },
];
export default function HeritagePage() {
  return (
    <div className="public-inner">
      <div className="page-width inner-heading">
        <h1>Our heritage.</h1>
        <p>
          From the Federal Laboratory Services to a campus of the NCDC National
          Reference Laboratory, CPHL’s story is rooted in Yaba.
        </p>
        <div className="source-note">
          Explore documented milestones and real institutional photographs.{" "}
          <a href={INSTITUTION.historySource}>Read NCDC’s history of CPHL.</a>
        </div>
      </div>
      <section className="page-width heritage-gallery">
        <ThenNowGallery />
      </section>
      <section className="page-width heritage-story">
        <h2>
          One purpose.
          <br />
          Across generations.
        </h2>
        <div>
          <p>
            Laboratory practice evolves. The institutional record connects
            CPHL’s history with its continuing role in Nigeria’s public health
            laboratory network.
          </p>
          <p>
            The campus and commissioning photographs show two distinct views of
            the institution. Their source credits remain attached to the images.
          </p>
        </div>
      </section>
      <section
        className="page-width heritage-timeline"
        aria-label="Documented institutional milestones"
      >
        {milestones.map((m) => (
          <article key={m.year}>
            <span>{m.year}</span>
            <div>
              <h2>{m.title}</h2>
              <p>{m.text}</p>
              <a href={m.source} className="text-link">
                {m.credit}
              </a>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
