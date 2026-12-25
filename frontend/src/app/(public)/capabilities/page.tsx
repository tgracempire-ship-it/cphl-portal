import Link from "next/link";
import { INSTITUTION } from "@/lib/institution";
import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
const capabilities = [
  {
    id: "genomics",
    name: "Genomics & pathogen sequencing",
    description:
      "A molecular perspective on public health. CPHL’s documented renovation supports integrated genomic surveillance and biobanking.",
    areas: [
      "Molecular surveillance and sequencing",
      "Bioinformatics quality review",
      "Program-based competency development",
    ],
  },
  {
    id: "diagnostics",
    name: "Reference diagnostics",
    description:
      "A clear referral pathway for collaborating facilities, with documented specimen acceptance, custody and laboratory communication.",
    areas: [
      "Partner laboratory referral coordination",
      "Specimen integrity and intake checks",
      "Documented feedback to referring facilities",
    ],
  },
  {
    id: "quality",
    name: "Quality management",
    description:
      "A shared framework for consistent work, from controlled procedures to peer review, audit readiness and corrective action.",
    areas: [
      "Version-controlled operating procedures",
      "Unit-scoped document review and approvals",
      "Internal audits and corrective action tracking",
    ],
  },
  {
    id: "biosafety",
    name: "Biosafety & biosecurity",
    description:
      "People and practice at the centre of laboratory safety. The operations portal supports incident reporting, competency tracking and retraining.",
    areas: [
      "Incident and near-miss reporting",
      "Training and certificate renewal tracking",
      "Corrective and preventive action follow-up",
    ],
  },
];
export default function CapabilitiesPage() {
  return (
    <div className="public-inner">
      <div className="page-width inner-heading">
        <h1>Laboratory capabilities.</h1>
        <p>
          Explore reference laboratory services and the institutional systems
          supporting public health.
        </p>
        <div className="source-note">
          NCDC identifies CPHL as a campus of its National Reference Laboratory
          and a WHO-designated reference laboratory for measles, rubella and
          yellow fever.{" "}
          <a href={INSTITUTION.laboratorySource}>
            Read NCDC’s laboratory-services overview.
          </a>
        </div>
      </div>
      <div className="page-width capability-directory">
        <nav aria-label="Capabilities sections">
          {capabilities.map((c) => (
            <a href={`#${c.id}`} key={c.id}>
              {c.name}
              <ArrowUpRight size={16} />
            </a>
          ))}
        </nav>
        <div>
          {capabilities.map((c) => (
            <section className="capability-entry" id={c.id} key={c.id}>
              <h2>{c.name}</h2>
              <p>{c.description}</p>
              <ul>
                {c.areas.map((a) => (
                  <li key={a}>
                    <Check size={16} />
                    {a}
                  </li>
                ))}
              </ul>
              <Link
                className="text-link"
                href={`/submit-sample?stream=${c.id === "genomics" ? "genomics" : "diagnostics"}`}
              >
                View referral guidance <ArrowUpRight size={16} />
              </Link>
            </section>
          ))}
        </div>
      </div>
      <div className="page-width inner-image">
        <Image
          src="/images/verified/cphl-yaba-building-ihvn-1.jpg"
          alt="The 2022 biorepository commissioning at CPHL Yaba, photographed by IHVN"
          fill
          sizes="90vw"
        />
        <a
          className="image-notice photo-credit"
          href={INSTITUTION.biorepositorySource}
        >
          Biorepository commissioning · IHVN, 2022
        </a>
      </div>
    </div>
  );
}
