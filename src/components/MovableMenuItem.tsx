import { useDraggable, useDroppable } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ReactNode } from "react";
import type { PlanItem } from "@/lib/types";

export default function MovableMenuItem({ item, name, disabled, insertionBefore, children }: {
  item: PlanItem; name: string; disabled: boolean; insertionBefore: boolean; children: ReactNode;
}) {
  const id = `menu-item-${item.id}`;
  const data = { itemId: item.id, meal: item.tiempo_comida, day: item.dia };
  const { attributes, listeners, setNodeRef: setDragRef, setActivatorNodeRef, isDragging } = useDraggable({ id, data, disabled });
  const { setNodeRef: setDropRef } = useDroppable({ id, data });
  return (
    <div ref={(node) => { setDragRef(node); setDropRef(node); }} data-menu-item={item.id}
      className={`relative flex items-start gap-2 rounded-lg border bg-background p-2.5 ${isDragging ? "opacity-40" : ""}`}>
      {insertionBefore && <div data-insertion-line className="pointer-events-none absolute -top-1.5 left-0 right-0 h-0.5 bg-primary" />}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button ref={setActivatorNodeRef} type="button" variant="ghost" size="icon" disabled={disabled}
            {...attributes} {...listeners} aria-label={`Mover ${name}`} className="h-7 w-6 shrink-0 touch-none cursor-grab text-muted-foreground active:cursor-grabbing">
            <GripVertical className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Mover ítem</TooltipContent>
      </Tooltip>
      {children}
    </div>
  );
}