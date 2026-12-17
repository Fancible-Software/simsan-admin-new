"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

export interface SearchableOption { value: string; label: string }

interface Props {
  value: string;
  options: SearchableOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyMessage?: string;
  disabled?: boolean;
  required?: boolean;
  onChange: (value: string) => void;
}

export function SearchableSelect({ value, options, placeholder, searchPlaceholder, emptyMessage = "No matches found", disabled = false, required = false, onChange }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0);
  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return term ? options.filter((option) => option.label.toLocaleLowerCase().includes(term)) : options;
  }, [options, search]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    function close(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function choose(next: string) {
    onChange(next);
    setSearch("");
    setOpen(false);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((current) => Math.min(current + 1, filtered.length - 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActive((current) => Math.max(current - 1, 0)); }
    if (event.key === "Enter" && filtered[active]) { event.preventDefault(); choose(filtered[active].value); }
    if (event.key === "Escape") { event.preventDefault(); setOpen(false); }
  }

  return <div className={`searchable-select ${open ? "is-open" : ""}`} ref={root}>
    <button type="button" className="searchable-select-trigger" disabled={disabled} data-required={required || undefined} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-options`} onClick={() => { setSearch(""); setOpen((current) => !current); }}>
      <span className={selected || value ? "" : "placeholder"}>{selected?.label || value || placeholder}</span><span aria-hidden="true">⌄</span>
    </button>
    {open && <div className="searchable-select-popover">
      <input ref={input} role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls={`${id}-options`} aria-activedescendant={filtered[active] ? `${id}-option-${active}` : undefined} value={search} placeholder={searchPlaceholder} onChange={(event) => { setSearch(event.target.value); setActive(0); }} onKeyDown={onKeyDown}/>
      <div id={`${id}-options`} className="searchable-select-options" role="listbox">
        {filtered.map((option, index) => <button type="button" id={`${id}-option-${index}`} role="option" aria-selected={option.value === value} className={index === active ? "active" : ""} key={option.value} onMouseEnter={() => setActive(index)} onClick={() => choose(option.value)}>{option.label}{option.value === value && <span aria-hidden="true">✓</span>}</button>)}
        {!filtered.length && <p>{emptyMessage}</p>}
      </div>
    </div>}
  </div>;
}
