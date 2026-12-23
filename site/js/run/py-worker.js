import { loadPyodide } from '../../vendor/pyodide/pyodide.mjs';
const ready = (async () => {
  const [py, ...files] = await Promise.all([
    loadPyodide({ indexURL: new URL('../../vendor/pyodide/', import.meta.url).href }),
    ...['tracer.py', 'harness.py'].map(f => fetch(new URL(f, import.meta.url)).then(r => { if (!r.ok) throw Error(f); return r.text(); })),
  ]);
  py.FS.writeFile('tracer.py', files[0]); py.FS.writeFile('harness.py', files[1]);
  py.runPython('import sys; sys.path.insert(0, ".")');
  return py.pyimport('harness');
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ fatal: String(e) }));
onmessage = async ({ data: { id, fn, args } }) => {
  try { const h = await ready; postMessage({ id, value: JSON.parse(h[fn](...args)) }); }
  catch (e) { postMessage({ id, fatal: String(e) }); }
};
