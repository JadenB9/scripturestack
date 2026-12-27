/** A labelled drop-down for the filter rows. */
export function Pick<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: ReadonlyArray<readonly [T, string]>;
}) {
  return (
    <label className="small">
      <span className="block">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="mt-1 h-10 max-w-[12rem]">
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SearchField({
  label = "Search",
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="small max-sm:w-full">
      <span className="block">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-10 w-full sm:w-52"
      />
    </label>
  );
}
