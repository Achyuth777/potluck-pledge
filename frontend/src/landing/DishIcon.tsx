import type { OrbitDish } from "./dishes";

export function DishIcon({ icon }: { icon: OrbitDish["icon"] }) {
  return (
    <svg className="dish-icon" viewBox="0 0 48 48" aria-hidden="true">
      {icon === "biryani" ? <BiryaniIcon /> : null}
      {icon === "paneer" ? <PaneerIcon /> : null}
      {icon === "samosa" ? <SamosaIcon /> : null}
      {icon === "pasta" ? <PastaIcon /> : null}
      {icon === "brownie" ? <BrownieIcon /> : null}
      {icon === "jamun" ? <JamunIcon /> : null}
      {icon === "salad" ? <SaladIcon /> : null}
      {icon === "chai" ? <ChaiIcon /> : null}
    </svg>
  );
}

function BiryaniIcon() {
  return (
    <>
      <ellipse cx="24" cy="30" rx="16" ry="10" fill="#f4c56a" />
      <ellipse cx="24" cy="26" rx="15" ry="9" fill="#f6d48a" />
      <circle cx="18" cy="25" r="2.2" fill="#c2410c" />
      <circle cx="26" cy="23" r="2" fill="#9a3412" />
      <circle cx="30" cy="27" r="1.8" fill="#ea580c" />
      <path d="M14 22c4-8 16-8 20 0" fill="none" stroke="#fff7ed" strokeWidth="2" />
    </>
  );
}

function PaneerIcon() {
  return (
    <>
      <rect x="10" y="16" width="12" height="12" rx="3" fill="#fde68a" transform="rotate(-12 16 22)" />
      <rect x="24" y="14" width="13" height="13" rx="3" fill="#fbbf24" transform="rotate(10 30 20)" />
      <rect x="16" y="26" width="14" height="12" rx="3" fill="#f59e0b" />
      <circle cx="20" cy="20" r="1.4" fill="#c2410c" />
      <circle cx="31" cy="21" r="1.4" fill="#9a3412" />
    </>
  );
}

function SamosaIcon() {
  return (
    <>
      <path d="M24 8 40 36H8L24 8z" fill="#f0b429" />
      <path d="M24 14 35 34H13L24 14z" fill="#f6d48a" />
      <path d="M24 8 40 36" fill="none" stroke="#c2410c" strokeWidth="1.4" />
    </>
  );
}

function PastaIcon() {
  return (
    <>
      <ellipse cx="24" cy="30" rx="16" ry="9" fill="#fdba74" />
      <path d="M12 26c4-10 8 6 12-4s8 8 12-2" fill="none" stroke="#f97316" strokeWidth="2.4" />
      <path d="M13 30c5-8 8 5 12-3s8 7 11-1" fill="none" stroke="#ea580c" strokeWidth="2.2" />
      <circle cx="30" cy="22" r="3" fill="#ef4444" />
    </>
  );
}

function BrownieIcon() {
  return (
    <>
      <rect x="10" y="14" width="28" height="22" rx="5" fill="#7c2d12" />
      <rect x="13" y="17" width="22" height="16" rx="3" fill="#9a3412" />
      <circle cx="19" cy="24" r="1.6" fill="#fde68a" />
      <circle cx="27" cy="27" r="1.6" fill="#fde68a" />
      <circle cx="24" cy="21" r="1.4" fill="#fdba74" />
    </>
  );
}

function JamunIcon() {
  return (
    <>
      <ellipse cx="24" cy="32" rx="15" ry="7" fill="#fdba74" />
      <circle cx="18" cy="24" r="6" fill="#9a3412" />
      <circle cx="28" cy="22" r="6.5" fill="#7c2d12" />
      <circle cx="24" cy="28" r="6" fill="#c2410c" />
      <circle cx="16" cy="22" r="1.5" fill="#fdba74" />
    </>
  );
}

function SaladIcon() {
  return (
    <>
      <ellipse cx="24" cy="30" rx="16" ry="9" fill="#86efac" />
      <path d="M14 26c4-10 8-2 10-10 3 8 8 2 12 8" fill="#22c55e" />
      <circle cx="18" cy="28" r="2.4" fill="#ef4444" />
      <circle cx="29" cy="27" r="2.2" fill="#f97316" />
    </>
  );
}

function ChaiIcon() {
  return (
    <>
      <path d="M12 18h20v12c0 6-4 10-10 10s-10-4-10-10V18z" fill="#fdba74" />
      <path d="M32 22h5c2 0 3 2 3 4s-1 4-3 4h-5" fill="none" stroke="#c2410c" strokeWidth="2.2" />
      <path d="M18 12c1 3 0 5 0 5M24 11c1 3 0 5 0 5M30 12c1 3 0 5 0 5" fill="none" stroke="#fb923c" strokeWidth="1.8" />
    </>
  );
}
