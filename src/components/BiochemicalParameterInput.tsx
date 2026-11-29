import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { parameterKey, type Parameter } from "@/lib/biochemicals";
export default function BiochemicalParameterInput({ value, suggestions, onChange, onSelect, id }: {
  id: string; value: string; suggestions: Parameter[]; onChange: (value: string) => void; onSelect: (value: Parameter) => void;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = suggestions.filter((s) => parameterKey(s.parametro).includes(parameterKey(value)));
  const select = (option: Parameter) => { onSelect(option); setOpen(false); setActive(-1); };
  return <div className="relative">
    <Input id={id} required autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={open && options.length > 0}
      aria-controls={listId} aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
      value={value} className="h-8" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
      onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
      onKeyDown={(e) => {
        if (e.key === "Escape") { setOpen(false); e.stopPropagation(); }
        if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, options.length - 1)); }
        if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
        if (e.key === "Enter" && open && options[active]) { e.preventDefault(); select(options[active]); }
      }} />
    {open && options.length > 0 && <div id={listId} role="listbox" className="absolute left-0 top-full z-50 mt-1 max-h-48 w-full min-w-[230px] overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
      {options.map((s, i) => <Button key={parameterKey(s.parametro)} id={`${listId}-${i}`} role="option" aria-selected={i === active}
        variant="ghost" type="button" className="h-auto w-full justify-between gap-2 whitespace-normal px-2 py-1.5 text-left text-xs"
        onMouseDown={(e) => e.preventDefault()} onClick={() => select(s)}>
        <span>{s.parametro}</span><span className="shrink-0 text-muted-foreground">{s.unidad}</span>
      </Button>)}
    </div>}
  </div>;
}
