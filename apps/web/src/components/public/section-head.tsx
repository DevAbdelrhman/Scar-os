const pad = (n: number) => String(n).padStart(2, "0");

/** Section index "01 / 06  Name" (Geist Mono numbers) + heading + optional lead. */
export function SectionHead({
  index,
  total,
  name,
  title,
  lead,
  id,
  as: Heading = "h2",
  className = "",
}: {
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
            <span className="ps-index-num" dir="ltr">
              {pad(index)} / {pad(total)}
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
