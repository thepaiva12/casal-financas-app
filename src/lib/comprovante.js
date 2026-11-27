import { useState } from "react";

export const MAX_IMAGE_SIDE = 1600;

export const ReceiptError = class extends Error {};

export function base64Size(e) {
  let t = e.slice(e.indexOf(`,`) + 1);
  return (
    Math.floor((t.length * 3) / 4) - (t.endsWith(`==`) ? 2 : +!!t.endsWith(`=`))
  );
}

export function fitSize(e, t, n = MAX_IMAGE_SIDE) {
  if (e <= n && t <= n)
    return {
      w: e,
      h: t,
    };
  let r = n / Math.max(e, t);
  return {
    w: Math.round(e * r),
    h: Math.round(t * r),
  };
}

export const readAsDataURL = (e) =>
  new Promise((t, n) => {
    let r = new FileReader();
    r.onload = () => t(String(r.result));
    r.onerror = () => n(new ReceiptError(`Não deu para ler o arquivo`));
    r.readAsDataURL(e);
  });

export async function prepareReceipt(e) {
  if (e.type === `application/pdf`) {
    let t = await readAsDataURL(e);
    if (t.length > 9e5)
      throw new ReceiptError(
        `PDF muito grande (até ~650 KB). Tire um print ou uma foto do comprovante.`,
      );
    return {
      mime: `application/pdf`,
      dataUrl: t,
      size: base64Size(t),
    };
  }
  if (!e.type.startsWith(`image/`))
    throw new ReceiptError(`Use uma foto (JPG, PNG) ou um PDF.`);
  let t = await createImageBitmap(e).catch(() => {
      throw new ReceiptError(`Não deu para abrir essa imagem.`);
    }),
    { w, h } = fitSize(t.width, t.height),
    i = document.createElement(`canvas`);
  i.width = w;
  i.height = h;
  let a = i.getContext(`2d`);
  a.fillStyle = `#fff`;
  a.fillRect(0, 0, w, h);
  a.drawImage(t, 0, 0, w, h);
  t.close();
  for (let e of [0.72, 0.6, 0.5, 0.4, 0.3]) {
    let t = i.toDataURL(`image/jpeg`, e);
    if (t.length <= 9e5)
      return {
        mime: `image/jpeg`,
        dataUrl: t,
        size: base64Size(t),
      };
  }
  throw new ReceiptError(`Imagem muito grande mesmo depois de reduzir.`);
}

export function useReceiptPicker() {
  let [e, t] = useState(null),
    [n, r] = useState(false),
    [i, a] = useState(null);
  async function o(e) {
    if (e) {
      r(true);
      a(null);
      try {
        t(await prepareReceipt(e));
      } catch (e) {
        a(
          e instanceof ReceiptError
            ? e.message
            : `Não deu para usar esse arquivo.`,
        );
      } finally {
        r(false);
      }
    }
  }
  return {
    receipt: e,
    setReceipt: t,
    busy: n,
    error: i,
    pick: o,
  };
}

// Só mostra/baixa comprovante que é mesmo imagem/PDF em base64 do tipo declarado
export const receiptSafe = (r) =>
  !!r &&
  [`image/jpeg`, `image/png`, `application/pdf`].includes(r.mime) &&
  typeof r.dataUrl === `string` &&
  r.dataUrl.startsWith(`data:${r.mime};base64,`);
