import {
  Camera as CameraIcon,
  FileText as FileTextIcon,
  Paperclip as PaperclipIcon,
} from "lucide-react";
import { useRef } from "react";
import { receiptSafe } from "../lib/comprovante";
export function ReceiptPicker({ onPick, label }) {
  let item = useRef(null),
    item2 = useRef(null);
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="btn btn-sm flex items-center gap-1"
        onClick={() => item.current?.click()}
      >
        <CameraIcon size={14} strokeWidth={2.5} />
        {` Tirar foto`}
      </button>
      <button
        type="button"
        className="btn btn-sm flex items-center gap-1"
        onClick={() => item2.current?.click()}
      >
        <PaperclipIcon size={14} strokeWidth={2.5} />
        {` `}
        {label}
      </button>
      <input
        ref={item}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(event) => onPick(event.target.files?.[0])}
      />

      <input
        ref={item2}
        type="file"
        accept="image/*,application/pdf"
        className="sr-only"
        onChange={(event) => onPick(event.target.files?.[0])}
      />
    </div>
  );
}
export function ReceiptPreview({ r: item }) {
  if (!receiptSafe(item))
    return <p className="box p-3 text-sm">Comprovante em formato inválido.</p>;
  return item.mime === `application/pdf` ? (
    <p className="box p-3 text-sm flex items-center gap-2">
      <FileTextIcon size={18} strokeWidth={2.5} />
      {` PDF · `}
      {Math.round(item.size / 1024)}
      {` KB`}
    </p>
  ) : (
    <img
      src={item.dataUrl}
      alt="Comprovante"
      className="box w-full max-h-[50vh] object-contain bg-white"
    />
  );
}
