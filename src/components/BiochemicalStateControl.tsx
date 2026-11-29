import { ArrowDown, ArrowUp, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toggleResultState, type BiochemicalState } from "@/lib/biochemicals";
export const RESULT_STATES = [
  { state: "bajo", label: "Bajo", Icon: ArrowDown, className: "biochemical-bajo" },
  { state: "normal", label: "Dentro del rango", Icon: Check, className: "biochemical-normal" },
  { state: "alto", label: "Alto", Icon: ArrowUp, className: "biochemical-alto" },
] as const;
export function ResultStateIcon({ state }: { state: string | null }) {
  const entry = RESULT_STATES.find((s) => s.state === state);
  if (!entry) return null;
  return <span className={`${entry.className} inline-flex`} aria-label={entry.label} title={entry.label}><entry.Icon className="h-4 w-4" /></span>;
}
export default function BiochemicalStateControl({ value, onChange }: { value: BiochemicalState | null; onChange: (value: BiochemicalState | null) => void }) {
  return <div className="flex gap-1" role="group" aria-label="Estado">
    {RESULT_STATES.map(({ state, label, Icon, className }) => <Tooltip key={state}><TooltipTrigger asChild>
      <Button type="button" variant="outline" size="icon" aria-label={label} aria-pressed={value === state}
        className={`biochemical-state ${className} h-8 w-8 shrink-0`} onClick={() => onChange(toggleResultState(value, state))}><Icon className="h-4 w-4" /></Button>
    </TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>)}
  </div>;
}
