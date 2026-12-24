// (load) downloads the big files off the main thread: the city build blocks the page for seconds at a time, and a
// download the page itself reads stops moving while it is blocked. In list order, a few at a time (see prefetch.js).
onmessage = ({ data: { urls, parallel } }) => {
  let next = 0;
  const run = async () => {
    while (next < urls.length) {
      const url = urls[next++];
      try {
        const r = await fetch(url);
        if (!r.ok || !r.body) throw new Error(r.status + ' ' + url);
        postMessage({ url, total: +r.headers.get('content-length') || 0 });
        const rd = r.body.getReader(), parts = []; let got = 0, at = 0;
        for (;;) {
          const { done, value } = await rd.read(); if (done) break;
          parts.push(value); got += value.length;
          if (performance.now() - at > 150) { at = performance.now(); postMessage({ url, got }); }
        }
        postMessage({ url, got, blob: new Blob(parts, { type: r.headers.get('content-type') || '' }) });
      } catch (e) { postMessage({ url, error: String(e?.message || e) }); }
    }
  };
  for (let i = 0; i < parallel; i++) run();
};
