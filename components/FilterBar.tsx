"use client";

import {
  ALL_SOURCES,
  CATEGORIES,
  EXPERIENCES,
  LOCATIONS,
  SALARIES,
  SOURCE_META,
} from "@/lib/constants";
import type { JobSource } from "@/lib/types";

type Filters = {
  category: string;
  experience: string;
  location: string;
  salary: string;
  sources: JobSource[];
};

export function FilterBar({
  value,
  onChange,
}: {
  value: Filters;
  onChange: (next: Filters) => void;
}) {
  return (
    <section className="rounded-3xl border border-stone-200/80 bg-white/90 p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)] backdrop-blur md:p-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SelectField
          label="직군"
          value={value.category}
          options={CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
          onChange={(category) => onChange({ ...value, category })}
        />
        <SelectField
          label="연차"
          value={value.experience}
          options={EXPERIENCES.map((c) => ({ value: c.value, label: c.label }))}
          onChange={(experience) => onChange({ ...value, experience })}
        />
        <SelectField
          label="근무지역"
          value={value.location}
          options={LOCATIONS.map((c) => ({ value: c.value, label: c.label }))}
          onChange={(location) => onChange({ ...value, location })}
        />
        <SelectField
          label="연봉"
          value={value.salary}
          options={SALARIES.map((c) => ({ value: c.value, label: c.label }))}
          onChange={(salary) => onChange({ ...value, salary })}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-stone-500">공고 출처</span>
        {ALL_SOURCES.map((source) => {
          const active = value.sources.includes(source);
          const meta = SOURCE_META[source];
          return (
            <button
              key={source}
              type="button"
              onClick={() => {
                const sources = active
                  ? value.sources.filter((s) => s !== source)
                  : [...value.sources, source];
                onChange({ ...value, sources: sources.length ? sources : [source] });
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                active
                  ? "text-stone-900 ring-transparent"
                  : "bg-white text-stone-400 ring-stone-200"
              }`}
              style={active ? { background: meta.bg, color: meta.color } : undefined}
            >
              {meta.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-stone-500">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
