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
