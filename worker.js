importScripts("toplevel.js");
self.onmessage = e => {
  const r = self.mlrun(e.data.code);
  self.postMessage({ id: e.data.id, ok: r[0] === "ok", out: r[1] });
};
