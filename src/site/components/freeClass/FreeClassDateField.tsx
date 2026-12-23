import { lazy, Suspense, useState, type Ref } from "react";
import { CalendarDays } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatFreeClassDay } from "@/site/data/freeClassSchedule";

const FreeClassCalendar = lazy(() => import("./FreeClassCalendar"));

/** Date field: a button in the look of the other fields that opens a calendar. */
export default function FreeClassDateField({
  id,
  value,
  onChange,
  onBlur,
  buttonRef,
  className,
  invalid,
  describedBy,
}: {
  id: string;
  /** "2026-12-26", or "" when nothing is chosen. */
  value: string;
  onChange: (day: string) => void;
  onBlur: () => void;
  buttonRef: Ref<HTMLButtonElement>;
  className: string;
  invalid: boolean;
  describedBy: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) onBlur();
      }}
    >
      <PopoverTrigger asChild>
        <button
          ref={buttonRef}
          id={id}
          type="button"
          aria-labelledby={`${id}-label ${id}`}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={`${className} flex items-center justify-between gap-2 text-left`}
        >
          <span className={value ? "" : "text-gray-400"}>
            {value ? formatFreeClassDay(value) : "Choose a date"}
          </span>
          <CalendarDays className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      {/* Above the popup, which is at z-70. */}
      <PopoverContent
        align="start"
        collisionPadding={12}
        aria-label="Choose a date"
        className="z-[80] w-auto rounded-2xl border-gray-200 bg-white p-4 text-dark"
      >
        <Suspense fallback={<div className="h-[19rem] w-[17.5rem]" role="status" />}>
          <FreeClassCalendar
            value={value}
            onSelect={(day) => {
              onChange(day);
              setOpen(false);
            }}
          />
        </Suspense>
      </PopoverContent>
    </Popover>
  );
}
