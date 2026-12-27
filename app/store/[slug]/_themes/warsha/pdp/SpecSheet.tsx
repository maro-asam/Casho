import { yearsLabel, type Fit } from "@/lib/products/fitment";
import { Wrap } from "../ui";
import { st } from "@/lib/i18n/storefront";

export type Spec = { label: string; value: React.ReactNode; ltr?: boolean };

/** The product's data sheet under the buy area: its specs as ruled lines, and
 *  beside them every model the merchant says it fits. */
export default function SpecSheet({ specs, fits, universal }: { specs: Spec[]; fits: Fit[]; universal: boolean }) {
  const makes = new Map<string, Fit[]>();
  for (const f of fits) makes.set(f.make, [...(makes.get(f.make) ?? []), f]);
  const hasFit = universal || fits.length > 0;
  return (
    <section className="ws-sheet" aria-label={st("المواصفات")}>
      <Wrap className="ws-sheet-grid" data-fit={hasFit || undefined}>
        <div className="min-w-0">
          <h2 className="ws-h3">{st("المواصفات")}</h2>
          <dl className="ws-specs">
            {specs.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>{s.ltr ? <bdi dir="ltr">{s.value}</bdi> : s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {hasFit && (
          <div className="min-w-0">
            <h2 className="ws-h3">{st("يناسب الموديلات دي")}</h2>
            {universal && <p className="ws-sheet-any">{st("يناسب كل الموديلات")}</p>}
            {makes.size > 0 && (
              <table className="ws-fittable">
                <thead className="sr-only">
                  <tr>
                    <th scope="col">{st("الماركة")}</th>
                    <th scope="col">{st("الموديل")}</th>
                    <th scope="col">{st("السنة")}</th>
                  </tr>
                </thead>
                {[...makes].map(([make, list]) => (
                  <tbody key={make}>
                    {list.map((f, i) => (
                      <tr key={i}>
                        {i === 0 && (
                          <th scope="rowgroup" rowSpan={list.length}>
                            {make}
                          </th>
                        )}
                        <td>{f.model || st("كل الموديلات")}</td>
                        <td>
                          <bdi dir="ltr">{yearsLabel(f) || "—"}</bdi>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            )}
          </div>
        )}
      </Wrap>
    </section>
  );
}
