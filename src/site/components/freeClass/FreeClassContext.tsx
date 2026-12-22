import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { FreeClassCourse } from "@/site/data/freeClass";
import FreeClassModal from "./FreeClassModal";

/**
 * Site-wide "Book a Free Class" popup: rendered once in the root layout and opened with
 * `useFreeClass()`. Course cards and course pages pass their course, so the request names it;
 * everywhere else it opens as the general form. (The homepage keeps its own general copy.)
 */
type OpenFreeClass = (course?: FreeClassCourse) => void;

const FreeClassContext = createContext<OpenFreeClass>(() => {});

export function FreeClassProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [course, setCourse] = useState<FreeClassCourse | null>(null);
  const openPopup = useCallback<OpenFreeClass>((next) => {
    setCourse(next ?? null);
    setOpen(true);
  }, []);
  return (
    <FreeClassContext.Provider value={openPopup}>
      {children}
      <FreeClassModal open={open} onOpenChange={setOpen} course={course} />
    </FreeClassContext.Provider>
  );
}

/** Returns a function that opens the popup: `open()` or `open(toFreeClassCourse(course))`. */
export const useFreeClass = () => useContext(FreeClassContext);
