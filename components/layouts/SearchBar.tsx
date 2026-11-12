import Link from "next/link";
import { SEARCH_PATH, type CatalogFilters } from "@/app/lib/catalog";
import { LOCATIONS } from "@/app/lib/locations";
import { buttonStyles } from "@/components/layouts/styles";

const fieldStyles =
  "mt-2 w-full px-3 py-2 rounded-lg bg-black/40 border border-white/20 text-white text-lg focus:outline-none focus:border-indigo-500 transition-colors [&>option]:text-black";

type Props = {
  filters: CatalogFilters;
  types: string[];
  today: string; // YYYY-MM-DD, earliest pick-up date
};

/** Plain GET form: submitting reloads the search page with the choices in the URL. */
export function SearchBar({ filters, types, today }: Props) {
  return (
    <form
      action={SEARCH_PATH}
      method="get"
      className="w-full bg-white/10 border-3 border-black rounded-xl shadow-xl p-6 flex flex-col gap-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-lg font-semibold">
        <label>
          Pick-up date
          <input type="date" name="pickup" min={today} defaultValue={filters.pickup} className={fieldStyles} />
        </label>

        <label>
          Pick-up location
          <select name="pickupLocation" defaultValue={filters.pickupLocation} className={fieldStyles}>
            <option value="">Any location</option>
            {LOCATIONS.map((place) => (
              <option key={place} value={place}>
                {place}
              </option>
            ))}
          </select>
        </label>

        <label>
          Drop-off location
          <select name="dropoffLocation" defaultValue={filters.dropoffLocation} className={fieldStyles}>
            <option value="">Same as pick-up</option>
            {LOCATIONS.map((place) => (
              <option key={place} value={place}>
                {place}
              </option>
            ))}
          </select>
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
