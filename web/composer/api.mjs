// supernice. Kollage: Uploads laufen als rohe Bytes statt Base64 JSON. Dadurch
// gibt es kein 50 MB Limit mehr und grosse Leinwaende lassen sich speichern.
import { api } from "../../../scripts/api.js";

async function toBlob(src) {
  if (src instanceof Blob) return src;
  return await (await fetch(src)).blob();
}
async function post(kind, id, src) {
  const res = await api.fetchApi(
    `/supernice_kollage/upload?kind=${kind}&id=${encodeURIComponent(id)}`,
    { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: await toBlob(src) },
  );
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok || !data.path) throw new Error(data.error || `Upload fehlgeschlagen (HTTP ${res.status})`);
  return data;
}
export const PixaromaAPI = {
  async removeBg(src, model = "auto") {
    const res = await api.fetchApi(`/supernice_kollage/remove_bg?model=${encodeURIComponent(model)}`, {
      method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: await toBlob(src),
    });
    if (!res.ok) {
      let e = `HTTP ${res.status}`;
      try { e = (await res.json()).error || e; } catch {}
      return { error: e };
    }
    const blob = await res.blob();
    const image = await new Promise((ok, no) => {
      const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob);
    });
    return { image, modelUsed: res.headers.get("X-Model") || model };
  },
  uploadLayer: (id, src) => post("layer", id, src),
  saveProject: async (id, src) => {
    const d = await post("composite", id, src);
    return { status: "success", composite_path: d.path };
  },
};
