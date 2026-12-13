// Comprovativos (fotos ou PDF) enviados à API pelas Server Actions
import { api, ApiError } from "./api";

/** O ficheiro do campo "receipt" do formulário, ou null se não foi escolhido nenhum */
export function receiptOf(formData: FormData): File | null {
  const file = formData.get("receipt");
  return file instanceof File && file.size > 0 ? file : null;
}

/** Envia o comprovativo (ex. "/visits/{id}/receipt"); a recusa da API sobe como ApiError */
export async function sendReceipt(path: string, file: File): Promise<void> {
  const upload = new FormData();
  upload.append("file", file, file.name);
  await api(path, { method: "POST", body: upload });
}

/** Como sendReceipt, mas devolve a mensagem de erro da API (ou null) para quem já gravou o registo */
export async function uploadReceipt(path: string, file: File): Promise<string | null> {
  try {
    await sendReceipt(path, file);
    return null;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return error.message;
  }
}
