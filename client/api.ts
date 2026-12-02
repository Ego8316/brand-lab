import type { AssetMetadata, LocalAsset } from "../shared/assets";
import type { Moodboard, MoodboardInput } from "../shared/types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const result = (await response.json()) as T & { error?: string };
  if (!response.ok)
    throw new Error(result.error ?? `Request failed (${response.status})`);
  return result;
}

export const api = {
  assets: () => request<LocalAsset[]>("/api/assets"),
  saveAsset: (id: string, value: AssetMetadata) =>
    request<LocalAsset>(`/api/assets/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(value),
    }),
  deleteAsset: (id: string) =>
    request<{ removed: boolean }>(`/api/assets/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  list: () => request<Moodboard[]>("/api/moodboards"),
  examples: () => request<Moodboard[]>("/api/examples"),
  create: (board: MoodboardInput) =>
    request<Moodboard>("/api/moodboards", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(board),
    }),
  update: (id: string, board: MoodboardInput) =>
    request<Moodboard>(`/api/moodboards/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(board),
    }),
  remove: (id: string) =>
    request<{ removed: boolean }>(`/api/moodboards/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  reset: () =>
    request<Moodboard[]>("/api/moodboards/reset", { method: "POST" }),
  import: (boards: unknown) =>
    request<Moodboard[]>("/api/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(boards),
    }),
  upload: async (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request<{ url: string }>("/api/assets", { method: "POST", body });
  },
};
