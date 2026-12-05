/**
 * Ambil nama file dari header Content-Disposition.
 * Prioritas RFC 5987 `filename*=UTF-8''...`, lalu `filename="..."`,
 * lalu `filename=...`, dengan fallback bila tidak ada.
 */
export function parseExportFilename(
  contentDisposition: string | null | undefined,
  fallback: string,
): string {
  if (!contentDisposition) return fallback;

  const encodedMatch =
    /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(contentDisposition);
  if (encodedMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(
        encodedMatch[1].trim().replace(/^["']|["']$/g, ""),
      );
      if (decoded) return decoded;
    } catch {
      // Lanjut ke fallback filename="..."
    }
  }

  const quotedMatch = /filename\s*=\s*"([^"]+)"/i.exec(contentDisposition);
  if (quotedMatch?.[1]?.trim()) return quotedMatch[1].trim();

  const bareMatch = /filename\s*=\s*([^;\s]+)/i.exec(contentDisposition);
  if (bareMatch?.[1]?.trim()) return bareMatch[1].trim();

  return fallback;
}

export function saveTextDownload(data: {
  text: string;
  filename: string;
  contentType?: string;
}) {
  const url = window.URL.createObjectURL(
    new Blob([data.text], {
      type: data.contentType ?? "text/plain;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = data.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export function saveBase64Download(data: {
  base64: string;
  contentType: string;
  filename: string;
}) {
  const byteCharacters = atob(data.base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let index = 0; index < byteCharacters.length; index++) {
    byteNumbers[index] = byteCharacters.charCodeAt(index);
  }
  const url = window.URL.createObjectURL(
    new Blob([new Uint8Array(byteNumbers)], { type: data.contentType }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = data.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
