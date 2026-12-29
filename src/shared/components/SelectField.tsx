import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Check, ChevronDown, LoaderCircle, Search, X } from "lucide-react";
import { fieldClasses } from "../styles/controls";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  keywords?: string;
}

export interface SelectFieldProps {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  searchable?: boolean;
  loading?: boolean;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  size?: keyof typeof fieldClasses;
  ariaDescribedBy?: string;
  className?: string;
}

function normalizeSearch(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export function SelectField({
  id,
  name,
  value,
  onChange,
  options,
  placeholder = "Selecione uma opção",
  searchPlaceholder = "Buscar…",
  emptyMessage = "Nenhum resultado encontrado.",
  searchable = false,
  loading = false,
  disabled = false,
  required = false,
  invalid = false,
  size = "lg",
  ariaDescribedBy,
  className = "",
}: SelectFieldProps) {
  const generatedId = useId();
  const listboxId = `${id}-listbox-${generatedId}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const term = normalizeSearch(query);
    return options.filter((option) => {
      const haystack = normalizeSearch(
        `${option.label} ${option.value} ${option.description ?? ""} ${option.keywords ?? ""}`,
      );
      return haystack.includes(term);
    });
  }, [options, query, searchable]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(-1);
      return;
    }
    const selectedIdx = filteredOptions.findIndex((option) => option.value === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : filteredOptions.length > 0 ? 0 : -1);
    if (searchable) {
      const raf = window.requestAnimationFrame(() => searchInputRef.current?.focus());
      return () => window.cancelAnimationFrame(raf);
    }
    // Only reset focus/index on open transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const activeEl = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    activeEl?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, open]);

  function selectValue(nextValue: string) {
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (disabled) return;

    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) =>
        filteredOptions.length === 0 ? -1 : Math.min(filteredOptions.length - 1, current + 1),
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) =>
        filteredOptions.length === 0 ? -1 : Math.max(0, current - 1),
      );
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(filteredOptions.length > 0 ? 0 : -1);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(filteredOptions.length > 0 ? filteredOptions.length - 1 : -1);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      const option = filteredOptions[activeIndex];
      if (option) selectValue(option.value);
    }
  }

  const activeOptionId =
    open && activeIndex >= 0 && filteredOptions[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return (
    <div
      ref={containerRef}
      className={`relative min-w-0 ${open ? "z-30" : ""} ${className}`}
      onBlur={(event) => {
        if (open && event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      {name ? <input type="hidden" name={name} value={value} required={required} /> : null}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={!searchable ? activeOptionId : undefined}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleKeyDown}
        className={`${fieldClasses[size]} flex items-center justify-between gap-2 pr-3 text-left transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none ${
          open ? "border-primary ring-2 ring-primary/20" : ""
        }`}
      >
        <span className={`min-w-0 truncate ${selectedOption ? "text-ink" : "text-muted"}`}>
          {loading ? "Carregando…" : selectedOption ? selectedOption.label : placeholder}
        </span>
        {loading ? (
          <LoaderCircle size={17} className="shrink-0 animate-spin text-muted" aria-hidden="true" />
        ) : (
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`shrink-0 text-muted transition-transform duration-150 ${open ? "rotate-180 text-primary" : ""}`}
          />
        )}
      </button>

      {open ? (
        <div
          className="absolute left-0 right-0 z-50 mt-1.5 origin-top animate-signup-panel overflow-hidden rounded-xl border border-line bg-surface shadow-lg motion-reduce:animate-none"
          onKeyDown={searchable ? handleKeyDown : undefined}
        >
          {searchable ? (
            <div className="flex items-center gap-2 border-b border-line bg-canvas/50 px-3 py-2">
              <Search size={16} className="shrink-0 text-muted" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                role="combobox"
                aria-expanded={open}
                aria-controls={listboxId}
                aria-activedescendant={activeOptionId}
                aria-autocomplete="list"
                value={query}
                placeholder={searchPlaceholder}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Limpar busca"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    searchInputRef.current?.focus();
                  }}
                  className="inline-flex size-6 items-center justify-center rounded-md text-muted hover:bg-selection hover:text-ink"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}

          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            className="m-0 max-h-60 list-none overflow-y-auto overscroll-contain p-1.5"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-3 text-center text-sm text-muted">{emptyMessage}</li>
            ) : (
              filteredOptions.map((option, index) => {
                const selected = option.value === value;
                const active = index === activeIndex;
                return (
                  <li
                    key={option.value}
                    id={`${listboxId}-opt-${index}`}
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      selectValue(option.value);
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      active
                        ? "bg-selection text-primary"
                        : selected
                          ? "bg-selection/50 font-semibold text-primary"
                          : "text-ink hover:bg-selection/60"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className={`block truncate ${selected ? "font-bold" : "font-medium"}`}>
                        {option.label}
                      </span>
                      {option.description ? (
                        <span className="block truncate text-xs text-muted">{option.description}</span>
                      ) : null}
                    </span>
                    {selected ? <Check size={16} className="shrink-0 text-primary" aria-hidden="true" /> : null}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
