/** Bring the create form into view and put the cursor in its first field. */
export function goToCreateForm(): void {
  const form = document.getElementById("create");
  if (!form) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  form.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  form.querySelector("input")?.focus({ preventScroll: true });
}
