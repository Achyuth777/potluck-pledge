import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef } from "react";
import { spring } from "../springs";
import { Button } from "./Button";

/** The browser's own modal dialog: it closes on Escape and gives focus back. */
export function QrDialog({ eventName, url, onClose }: { eventName: string; url: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();

    // On its own, the browser lets Tab leave a modal dialog for the address bar.
    function keepTabInside(event: KeyboardEvent) {
      if (event.key !== "Tab" || !dialog.current) return;
      const stops = [...dialog.current.querySelectorAll<HTMLElement>("button, a[href], input")];
      const edge = event.shiftKey ? stops[0] : stops.at(-1);
      const next = event.shiftKey ? stops.at(-1) : stops[0];
      const inside = stops.some((stop) => stop === document.activeElement);
      if (inside && document.activeElement !== edge) return;
      event.preventDefault();
      next?.focus();
    }
    document.addEventListener("keydown", keepTabInside);
    return () => document.removeEventListener("keydown", keepTabInside);
  }, []);
  const close = () => dialog.current?.close();
  return (
    <dialog
      ref={dialog}
      className="qr-dialog"
      aria-labelledby="qr-heading"
      onClose={onClose}
      onClick={(click) => {
        if (click.target === click.currentTarget) close();
      }}
    >
      <motion.div
        className="qr-card"
        initial={{ opacity: 0, y: 24, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={spring}
      >
        <h2 id="qr-heading">Scan to join</h2>
        <p className="hint">Point a phone camera at the code to open {eventName}.</p>
        <div className="qr-code">
          <QRCodeSVG value={url} size={240} level="M" marginSize={4} title={`QR code for ${eventName}`} />
        </div>
        <p className="qr-url">{url}</p>
        <Button type="button" className="secondary" onClick={close}>
          Close
        </Button>
      </motion.div>
    </dialog>
  );
}
