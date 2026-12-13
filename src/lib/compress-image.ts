// Reduz as fotos no browser antes de as enviar: na Vercel, o pedido a uma Server Action tem no máximo ~4,5 MB

/** Tamanho máximo de um ficheiro enviado numa Server Action (com folga para os restantes campos). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.8;

/** Devolve a foto em JPEG com o lado maior até 1600 px; os outros ficheiros (ex. PDF) ficam como estão. */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    // Fundo branco: o JPEG não tem transparência (PNG de capturas de ecrã)
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.jpg`, { type: "image/jpeg" });
  } catch {
    // Formato que o browser não descodifica (ex. HEIC fora do Safari): segue o original
    return file;
  }
}

/** Comprime as imagens do formulário; devolve uma mensagem de erro se algum ficheiro continuar grande demais. */
export async function prepareUploads(formData: FormData): Promise<string | undefined> {
  for (const [name, value] of [...formData.entries()]) {
    if (!(value instanceof File) || value.size === 0) continue;
    const file = await compressImage(value);
    if (file.size > MAX_UPLOAD_BYTES) return `O ficheiro "${value.name}" tem mais de 4 MB. Envie uma foto ou um PDF mais pequeno.`;
    if (file !== value) formData.set(name, file);
  }
}
