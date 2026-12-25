import Image from "next/image";
import { INSTITUTION } from "@/lib/institution";

/** Independent photographs retain their own frames and source captions. */
export function ThenNowGallery() {
  return (
    <div
      className="campus-photo-gallery"
      aria-label="Institutional photographs"
    >
      <figure>
        <Image
          src="/images/verified/aslm-cphl-1.jpg"
          alt="The Central Public Health Laboratory facade in Yaba, photographed by ASLM"
          width={497}
          height={279}
          sizes="(max-width: 768px) 100vw, 45vw"
        />
        <figcaption>
          <strong>The CPHL campus, Yaba</strong>
          <a href={INSTITUTION.renovationSource}>Original photograph: ASLM</a>
        </figcaption>
      </figure>
      <figure>
        <Image
          src="/images/verified/cphl-yaba-building-ihvn-1.jpg"
          alt="National Biorepository Center commissioning at CPHL in 2022, IHVN photograph"
          width={1600}
          height={1067}
          sizes="(max-width: 768px) 100vw, 45vw"
        />
        <figcaption>
          <strong>Biorepository commissioning, 2022</strong>
          <a href={INSTITUTION.biorepositorySource}>
            Original photograph: IHVN
          </a>
        </figcaption>
      </figure>
    </div>
  );
}
