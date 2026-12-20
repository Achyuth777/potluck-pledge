import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef } from "react";
import { spring } from "../springs";
import { Button } from "./Button";

/** The browser's own modal dialog: it traps focus, closes on Escape and gives focus back. */
export function QrDialog({ eventName, url, onClose }: { eventName: string; url: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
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
