
import type { KeyboardEvent } from "react";

export function handleEnterToNextField(
  e: KeyboardEvent<HTMLFormElement>
) {
  if (e.key !== "Enter") return;

  const target = e.target;

  // Only handle Enter inside input and select fields
  if (
    !(target instanceof HTMLInputElement) &&
    !(target instanceof HTMLSelectElement)
  ) {
    return;
  }

  e.preventDefault();

  const fields = Array.from(
    e.currentTarget.querySelectorAll<
      HTMLInputElement | HTMLSelectElement
    >(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([disabled]), select:not([disabled])'
    )
).filter((field) => {
  if (field instanceof HTMLInputElement) {
    return !field.readOnly;
  }

  return true;
});

  const currentIndex = fields.indexOf(target);

  if (currentIndex >= 0 && currentIndex < fields.length - 1) {
    fields[currentIndex + 1].focus();
  }
}
