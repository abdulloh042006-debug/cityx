import { useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { MapPin, Search, X } from "lucide-react";

export type OSMSearchSelection = {
  id: string;
  kind: string;
  name: string;
  x: number;
  z: number;
  district: string;
};

type OSMSearchRow = [string, string, number, number, string?];
type Props = {
  open: boolean;
  onClose: () => void;
  onSelect: (place: OSMSearchSelection) => void;
};

const fetchSearchIndex = async (url: string): Promise<OSMSearchRow[]> => {
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) throw new Error(`OSM search index unavailable (${response.status})`);
  return (await response.json()) as OSMSearchRow[];
};

const normalize = (value: string) => value
  .toLocaleLowerCase("uz-UZ")
  .normalize("NFKC")
  .replace(/[ʻʼ‘’`]/g, "'");

export function CitySearchPanel({ open, onClose, onSelect }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const searchPath = `${import.meta.env.BASE_URL}map/search.json`;
  const { data, error, isLoading } = useSWR<OSMSearchRow[]>(open ? searchPath : null, fetchSearchIndex, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  const results = useMemo(() => {
    const term = normalize(query.trim());
    if (!data || term.length < 2) return [];
    return data
      .filter(([kind, name, , , district = ""]) => normalize(`${name} ${district} ${kind}`).includes(term))
      .slice(0, 7);
  }, [data, query]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const selectResult = (row: OSMSearchRow) => {
    const [kind, name, x, z, district = ""] = row;
    onSelect({ id: `${kind}:${x}:${z}`, kind, name, x, z, district });
    onClose();
  };

  if (!open) return null;

  return (
    <div className="cityx-search-panel" id="cityx-search-panel" role="dialog" aria-label="Toshkent bo‘ylab qidirish">
      <div className="cityx-search-heading">
        <div>
          <span className="cityx-search-kicker">REAL CITY LAYER</span>
          <h2>Joy toping</h2>
        </div>
        <button type="button" className="cityx-search-close" onClick={onClose} aria-label="Qidiruvni yopish">
          <X size={16} />
        </button>
      </div>

      <form className="cityx-search-form" role="search" onSubmit={(event) => event.preventDefault()}>
        <Search size={16} aria-hidden="true" />
        <label className="sr-only" htmlFor="cityx-place-search">Manzil, ko‘cha yoki joy nomi</label>
        <input
          ref={inputRef}
          id="cityx-place-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose();
            if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            if (results[0]) selectResult(results[0]);
          }}
          placeholder="Manzil, ko‘cha yoki joy nomi"
          autoComplete="off"
          spellCheck={false}
          aria-controls="cityx-search-results"
        />
        {query && (
          <button type="button" className="cityx-search-clear" onClick={() => setQuery("")} aria-label="Qidiruvni tozalash">
            <X size={14} />
          </button>
        )}
      </form>

      <div className="cityx-search-results" id="cityx-search-results" aria-live="polite">
        {isLoading && <p className="cityx-search-message" role="status">OSM qidiruv indeksi yuklanmoqda…</p>}
        {error && <p className="cityx-search-message cityx-search-error" role="alert">OSM qidiruvi hozircha yuklanmadi.</p>}
        {!isLoading && !error && query.trim().length < 2 && (
          <p className="cityx-search-message">Ko‘cha, manzil yoki joy nomini yozing.</p>
        )}
        {!isLoading && !error && query.trim().length >= 2 && results.length === 0 && (
          <p className="cityx-search-message">Bu nom bo‘yicha OSM natijasi topilmadi.</p>
        )}
        {results.map((row) => {
          const [kind, name, x, z, district = ""] = row;
          return (
            <button
              type="button"
              key={`${kind}:${x}:${z}`}
              className="cityx-search-result"
              onClick={() => selectResult(row)}
              aria-label={`${name}${district ? `, ${district}` : ""}, ${kind}`}
            >
              <span className="cityx-search-pin"><MapPin size={15} /></span>
              <span className="cityx-search-result-copy">
                <strong>{name}</strong>
                <small>{district || "Toshkent"} · {kind}</small>
              </span>
            </button>
          );
        })}
      </div>
      <p className="cityx-search-attribution">Natijalar OpenStreetMap ma’lumotlaridan · ODbL</p>
    </div>
  );
}
