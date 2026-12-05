import type { Locale } from "@/i18n/config";
import { formatIndex, indexDir } from "@/i18n/number";

/** Section index "01 / 06  Name" ("1 / 6" in Arabic, see formatIndex) + heading + optional lead. */
export function SectionHead({
  locale,
  index,
  total,
  name,
  title,
  lead,
  id,
  as: Heading = "h2",
  className = "",
}: {
  locale: Locale;
  index?: number;
  total?: number;
  name?: string;
  title: string;
  lead?: string;
  id?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={`ps-shead ${className}`}>
      {name ? (
        <p className="ps-index">
          {index && total ? (
            <span className="ps-index-num" dir={indexDir(locale)}>
              {formatIndex(index, total, locale)}
            </span>
          ) : null}
          <span className="ps-index-name">{name}</span>
        </p>
      ) : null}
      <Heading id={id} className={Heading === "h1" ? "ps-h1" : "ps-h2"}>
        {title}
      </Heading>
      {lead ? <p className="ps-lead">{lead}</p> : null}
    </div>
  );
}
