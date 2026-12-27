import { describe, expect, it } from "vitest";
import { finderWorks, fitFacets, fitsRide, parseFit, parseRide, readFitment, rideName, rideParam, yearsLabel } from "./fitment";

const fitment = (value: string, key = "يناسب") => readFitment([{ key, value }]);

describe("fitment", () => {
  it("reads make, model and years the way merchants type them", () => {
    expect(parseFit("تويوتا كورولا 2014-2019")).toEqual({ make: "تويوتا", model: "كورولا", from: 2014, to: 2019 });
    expect(parseFit("هيونداي اكسنت RB ٢٠١١ - ٢٠١٨")).toEqual({ make: "هيونداي", model: "اكسنت RB", from: 2011, to: 2018 });
    expect(parseFit("سكودا أوكتافيا A7 2013+")).toEqual({ make: "سكودا", model: "أوكتافيا A7", from: 2013, to: null });
    expect(parseFit("فولكس فاجن جولف 2016")).toEqual({ make: "فولكس فاجن", model: "جولف", from: 2016, to: 2016 });
    expect(parseFit("بيجو 508 (2011-2018)")).toEqual({ make: "بيجو", model: "508", from: 2011, to: 2018 });
    expect(parseFit("بيجو 3008")).toEqual({ make: "بيجو", model: "3008", from: null, to: null });
  });

  it("isn't about cars only", () => {
    const f = fitment("سامسونج S24, سامسونج S23, ايفون 15", "Compatible with");
    expect(f.fits.map((x) => x.model)).toEqual(["S24", "S23", "15"]);
    expect(finderWorks(fitFacets(f.fits, 2026))).toBe(true);
  });

  it("splits a list, keeps other details, and leaves a lone word alone", () => {
    const f = readFitment([
      { key: "بلد الصنع", value: "كوريا" },
      { key: "التوافق", value: "كيا سيراتو 2013-2018، هيونداي النترا 2011-2016" },
      { key: "يناسب", value: "الشتا" },
    ]);
    expect(f.fits).toHaveLength(2);
    expect(f.rest.map((r) => r.key)).toEqual(["بلد الصنع", "يناسب"]);
  });

  it("knows what fits everything", () => {
    const f = fitment("كل السيارات");
    expect(f).toMatchObject({ universal: true, fits: [] });
    expect(fitsRide(f, { make: "أي حاجة", model: "", year: null })).toBe(true);
  });

  it("matches across spellings, and by year", () => {
    const f = fitment("سكودا أوكتافيا 2013-2020");
    expect(fitsRide(f, { make: "سكودا", model: "اوكتافيا", year: 2016 })).toBe(true);
    expect(fitsRide(f, { make: "سكودا", model: "اوكتافيا", year: 2021 })).toBe(false);
    expect(fitsRide(f, { make: "سكودا", model: "", year: null })).toBe(true);
    expect(fitsRide(f, { make: "سيات", model: "ليون", year: 2016 })).toBe(false);
  });

  it("merges models across products into the finder's lists", () => {
    const facets = fitFacets([parseFit("كيا ريو 2012-2013")!, parseFit("كيا ريو 2015")!, parseFit("كيا سبورتاج 2025+")!], 2026);
    expect(facets).toHaveLength(1);
    expect(facets[0].models.find((m) => m.name === "ريو")?.years).toEqual([2015, 2013, 2012]);
    expect(facets[0].models.find((m) => m.name === "سبورتاج")?.years).toEqual([2026, 2025]);
  });

  it("round-trips through the address and refuses junk", () => {
    const ride = { make: "تويوتا", model: "كورولا", year: 2016 };
    expect(parseRide(rideParam(ride))).toEqual(ride);
    expect(rideParam({ make: "كيا", model: "", year: null })).toBe("كيا");
    expect(parseRide("كيا~ريو~abc")).toEqual({ make: "كيا", model: "ريو", year: null });
    expect(parseRide("~~2016")).toBeNull();
    expect(rideName(ride)).toBe("تويوتا كورولا 2016");
    expect(yearsLabel({ from: 2013, to: null })).toBe("2013+");
  });
});
