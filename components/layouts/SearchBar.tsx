import Link from "next/link";
import { SEARCH_PATH, type CatalogFilters } from "@/app/lib/catalog";
import { buttonStyles } from "@/components/layouts/styles";
import { SearchLocations } from "@/components/layouts/LocationPicker";

const fieldStyles =
  "mt-2 w-full px-3 py-2 rounded-lg bg-black/40 border border-white/20 text-white text-lg focus:outline-none focus:border-indigo-500 transition-colors [&>option]:text-black";

type Props = {
  filters: CatalogFilters;
  types: string[];
  today: string; // YYYY-MM-DD, earliest pick-up date
  /** Optional: cars available per pick-up location, shown on the branch cards. */
  locationCounts?: Record<string, number>;
};

/** Plain GET form: submitting reloads the search page with the choices in the URL. */
export function SearchBar({ filters, types, today, locationCounts }: Props) {
  return (
    <form
      action={SEARCH_PATH}
      method="get"
      className="w-full bg-white/10 border-3 border-black rounded-xl shadow-xl p-6 flex flex-col gap-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-lg font-semibold">
        <label>
          Pick-up date
          <input type="date" name="pickup" min={today} defaultValue={filters.pickup} className={fieldStyles} />
        </label>

        <label>
          Type
          <select name="type" defaultValue={filters.type} className={fieldStyles}>
            <option value="">All types</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Pick-up and drop-off: city chips, then branch cards (sends pickupLocation / dropoffLocation as before). */}
      <SearchLocations
        pickupDefault={filters.pickupLocation ?? ""}
        dropoffDefault={filters.dropoffLocation ?? ""}
        counts={locationCounts}
      />

      <div className="flex flex-row gap-4 justify-center">
        <Link href={SEARCH_PATH} className={buttonStyles.back}>
          CLEAR
        </Link>
        <button type="submit" className={buttonStyles.primary}>
          SEARCH
        </button>
      </div>
    </form>
  );
}
