"use client";

import Image from "next/image";
import Link from "next/link";
import { rootUrl } from "../../lib/urls";
import { InputWithSuffixPlay } from "../common/InputWithSuffixPlay";

export function StickyActionFooter() {
  return (
    <aside id="quick-play" className="sticky-action-footer" aria-label="Join a quiz">
      <div className="sticky-action-footer__bar">
        <Link className="sticky-action-footer__brand" href={rootUrl("/")}>
          <Image
            src="/greenlight.png"
            alt="Green Light Quiz"
            width={26}
            height={26}
          />
          <span>
            Green <b>Light Quiz</b>
          </span>
        </Link>
        <InputWithSuffixPlay />
      </div>
    </aside>
  );
}
