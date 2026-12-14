"use client";

import { useMemo, useRef, useSyncExternalStore } from "react";
import type { ProductStatus } from "@/contracts/product";
import { STATUS_META } from "@/services/content/status-meta";
import { ProductFamily, type FamilyItem } from "./ProductFamily";
import styles from "./ProductFilter.module.css";

type Option = { value: string; label: string };

const ALL = "all";

/*
 * The URL is the single source of truth for the filters, read through
 * useSyncExternalStore: the server renders "all", the browser picks up
 * ?status=&sector= after hydration, and back/forward keep working.
 */
const URL_EVENT = "snx:filters";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(URL_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(URL_EVENT, onChange);
  };
}

const getSearch = () => window.location.search;
const getServerSearch = () => "";

function setParam(name: string, value: string) {
  const url = new URL(window.location.href);
  if (value === ALL) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(URL_EVENT));
}

function pick(search: string, name: string, allowed: string[]): string {
  const v = new URLSearchParams(search).get(name);
  return v && allowed.includes(v) ? v : ALL;
}

/**
 * Products index filters (AC-02): status and sector.
 * Native radio groups, so keyboard and screen readers work with no extra
 * code. Filters live in the URL (?status=beta&sector=work) so a filtered
 * view can be shared. Without JavaScript every product is listed.
 */
export function ProductFilter({ items, sectors }: { items: FamilyItem[]; sectors: { slug: string; name: string }[] }) {
  const statusOptions: Option[] = useMemo(() => {
    const present = Array.from(new Set(items.map((i) => i.status)));
    const order: ProductStatus[] = ["live", "beta", "coming-soon", "building"];
    return order
      .filter((s) => present.includes(s))
      .map((s) => ({ value: s, label: STATUS_META[s].label }));
  }, [items]);

  const sectorOptions: Option[] = useMemo(
    () =>
      sectors
        .filter((s) => items.some((i) => i.sector === s.slug))
        .map((s) => ({ value: s.slug, label: s.name })),
    [items, sectors],
  );

  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  const status = pick(search, "status", statusOptions.map((o) => o.value));
  const sector = pick(search, "sector", sectorOptions.map((o) => o.value));
  const setStatus = (v: string) => setParam("status", v);
  const setSector = (v: string) => setParam("sector", v);

  // Each chip counts what you'd see if you picked it, given the other filter.
  const inSector = items.filter((i) => sector === ALL || i.sector === sector);
  const inStatus = items.filter((i) => status === ALL || i.status === status);
  const shown = inSector.filter((i) => status === ALL || i.status === status);
  const statusCount = (v: string) => (v === ALL ? inSector.length : inSector.filter((i) => i.status === v).length);
  const sectorCount = (v: string) => (v === ALL ? inStatus.length : inStatus.filter((i) => i.sector === v).length);
  const filtersRef = useRef<HTMLDivElement>(null);

  return (
    <div>
      <div className={styles.filters} ref={filtersRef}>
        <Group legend="Status" name="status" options={statusOptions} value={status} onChange={setStatus} count={statusCount} />
        <Group legend="Sector" name="sector" options={sectorOptions} value={sector} onChange={setSector} count={sectorCount} />
      </div>
      <p className={`meta ${styles.count}`} aria-live="polite">
        {shown.length === items.length ? `${items.length} products` : `${shown.length} of ${items.length} products`}
      </p>
      {shown.length > 0 ? (
        <ProductFamily items={shown} headingLevel={2} />
      ) : (
        <div className={styles.empty}>
          <p>Nothing matches both filters yet.</p>
          <button
            type="button"
            className={styles.reset}
            onClick={() => {
              setParam("status", ALL);
              setParam("sector", ALL);
              // The button disappears with the empty state; keep keyboard focus in the filters.
              filtersRef.current?.querySelector<HTMLInputElement>('input[name="status"]')?.focus();
            }}
          >
            Show all products
          </button>
        </div>
      )}
    </div>
  );
}

function Group({
  legend,
  name,
  options,
  value,
  onChange,
  count,
}: {
  legend: string;
  name: string;
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  count: (value: string) => number;
}) {
  const all: Option = { value: ALL, label: "All" };
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.chips}>
        {[all, ...options].map((o) => (
          <label key={o.value} className={styles.chip}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className={styles.radio}
            />
            <span>
              {o.label} <span className={styles.n}>{count(o.value)}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
