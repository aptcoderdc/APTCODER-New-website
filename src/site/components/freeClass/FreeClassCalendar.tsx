import { Calendar } from "@/components/ui/calendar";
import {
  freeClassDayRange,
  fromDayText,
  isFreeClassDay,
  toDayText,
} from "@/site/data/freeClassSchedule";

/** The month view of the date field. Loaded only when the field is opened (see FreeClassDateField). */
export default function FreeClassCalendar({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (day: string) => void;
}) {
  const { first, last } = freeClassDayRange();
  const selected = fromDayText(value);
  return (
    <Calendar
      mode="single"
      autoFocus
      selected={selected}
      defaultMonth={selected ?? first}
      startMonth={first}
      endMonth={last}
      showOutsideDays={false}
      disabled={(date) => !isFreeClassDay(toDayText(date))}
      onSelect={(date) => date && onSelect(toDayText(date))}
      className="p-0 [--cell-size:2.5rem]"
      classNames={{ disabled: "text-gray-400 line-through opacity-50", today: "" }}
    />
  );
}
