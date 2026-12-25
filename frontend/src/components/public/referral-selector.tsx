"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  PackageCheck,
  Thermometer,
  FileCheck2,
} from "lucide-react";

export const REFERRAL_STREAMS = [
  {
    id: "genomics",
    name: "Genomics & sequencing",
    description: "Molecular surveillance and sequencing referrals.",
    custody:
      "Confirm the requested analysis and referral manifest with the receiving team.",
  },
  {
    id: "diagnostics",
    name: "Reference diagnostics",
    description: "Confirmatory testing and laboratory referrals.",
    custody:
      "Confirm specimen eligibility and the receiving laboratory before arranging transport.",
  },
  {
    id: "surveillance",
    name: "Outbreak surveillance",
    description: "Coordinated public health surveillance referrals.",
    custody:
      "Coordinate acceptance and documentation with the designated response team.",
  },
] as const;

export function ReferralSelector({
  initialStream = "genomics",
  guide = false,
}: {
  initialStream?: string;
  guide?: boolean;
}) {
  const [stream, setStream] = useState<(typeof REFERRAL_STREAMS)[number]>(
    REFERRAL_STREAMS.find((s) => s.id === initialStream) ?? REFERRAL_STREAMS[0],
  );
  return (
    <section
      className={`referral-console ${guide ? "referral-console-guide" : ""}`}
      aria-labelledby="referral-heading"
    >
      <h2 id="referral-heading">Plan a specimen referral.</h2>
      <p className="console-intro">
        For referring facilities. Choose a stream to prepare your next step.
      </p>
      <label htmlFor="referral-stream">Referral stream</label>
      <select
        id="referral-stream"
        value={stream.id}
        onChange={(e) =>
          setStream(REFERRAL_STREAMS.find((s) => s.id === e.target.value)!)
        }
      >
        {REFERRAL_STREAMS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <div
        className="referral-details"
        key={stream.id}
        aria-live="polite"
        aria-atomic="true"
      >
        <p className="stream-description">{stream.description}</p>
        <dl>
          <div>
            <dt>
              <PackageCheck size={15} />
              Packaging
            </dt>
            <dd>Triple packaging*</dd>
          </div>
          <div>
            <dt>
              <Thermometer size={15} />
              Cold chain
            </dt>
            <dd>Confirm for your specimen*</dd>
          </div>
          <div className="custody-detail">
            <dt>
              <FileCheck2 size={15} />
              Before dispatch
            </dt>
            <dd>{stream.custody}</dd>
          </div>
        </dl>
      </div>
      <Link
        href={
          guide ? "#dispatch-checklist" : `/submit-sample?stream=${stream.id}`
        }
        className="action-button action-emerald"
      >
        {guide ? "Review the dispatch checklist" : "Open referral guidance"}
        <ArrowUpRight size={18} />
      </Link>
      <p className="console-note">
        *Illustrative guidance. Packaging and temperature requirements must be
        confirmed by the receiving team. Do not dispatch using this demo alone.
      </p>
    </section>
  );
}
