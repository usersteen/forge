import React, { useEffect, useRef } from 'react'
import { useVfs } from '../vfs.js'
import { useStore } from '../store.js'
import { answerQuery, topicsForPath } from '../forge-layer/panels.js'

// The panel sandbox (Pressure Test C2 — the product's core architecture):
//   - sandbox="allow-scripts" iframe, no same-origin, no network
//   - exactly one capability injected: the read-only Save Query API
//   - writes are impossible; propose(mutation) lands in the review queue
const BRIDGE = `
<script>
(function () {
  var seq = 0, waiting = {}, subs = {};
  window.save = {
    query: function (topic) {
      return new Promise(function (resolve) {
        var id = ++seq;
        waiting[id] = resolve;
        parent.postMessage({ __panel: true, t: 'q', id: id, topic: topic }, '*');
      });
    },
    subscribe: function (topic, cb) {
      (subs[topic] = subs[topic] || []).push(cb);
      parent.postMessage({ __panel: true, t: 'sub', topic: topic }, '*');
    },
    propose: function (mutation) {
      parent.postMessage({ __panel: true, t: 'propose', mutation: mutation }, '*');
    },
  };
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.t === 'r' && waiting[d.id]) { waiting[d.id](d.data); delete waiting[d.id]; }
    if (d.t === 'update' && subs[d.topic]) subs[d.topic].forEach(function (cb) { cb(d.data); });
    if (d.t === 'picker') togglePicker(d.on);
  });
  // element picker (the Forge comment loop, pointed at the panel itself)
  var pickerOn = false, lastEl = null;
  function togglePicker(on) {
    pickerOn = on;
    if (!on && lastEl) { lastEl.style.outline = ''; lastEl = null; }
  }
  document.addEventListener('mouseover', function (e) {
    if (!pickerOn) return;
    if (lastEl) lastEl.style.outline = '';
    lastEl = e.target;
    lastEl.style.outline = '1px solid rgba(245,158,11,.8)';
  }, true);
  document.addEventListener('click', function (e) {
    if (!pickerOn) return;
    e.preventDefault(); e.stopPropagation();
    var el = e.target;
    var sel = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
    parent.postMessage({ __panel: true, t: 'picked', selector: sel, text: (el.textContent || '').slice(0, 60) }, '*');
    togglePicker(false);
  }, true);
})();
<\/script>
`

export default function PanelFrame({ name, html, pickerActive, onPicked }) {
  const iframeRef = useRef(null)
  const subsRef = useRef(new Set())
  const pushReview = useStore((s) => s.pushReview)
  const toast = useStore((s) => s.toast)

  // Route messages from THIS panel's window only.
  useEffect(() => {
    function onMsg(e) {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return
      const d = e.data || {}
      if (!d.__panel) return
      if (d.t === 'q') {
        iframeRef.current.contentWindow.postMessage({ t: 'r', id: d.id, data: answerQuery(d.topic) }, '*')
      } else if (d.t === 'sub') {
        subsRef.current.add(d.topic)
      } else if (d.t === 'propose') {
        pushReview({
          kind: 'proposal',
          hermes: false,
          title: d.mutation.title,
          subtitle: `Proposed by panel "${name}" — panels cannot write; this is a suggestion into the review queue.`,
          detail: `${d.mutation.kind}\n${d.mutation.detail}`,
        })
        toast(`Panel "${name}" proposed: ${d.mutation.title}`, 'ok')
      } else if (d.t === 'picked') {
        onPicked?.(d.selector, d.text)
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [name, onPicked, pushReview, toast])

  // Push save updates to subscribed topics when the VFS mutates.
  useEffect(() => {
    let last = useVfs.getState().mutations
    return useVfs.subscribe((state) => {
      if (state.mutations === last) return
      const prevFirst = last[0]
      const fresh = []
      for (const m of state.mutations) {
        if (m === prevFirst) break
        fresh.push(m)
      }
      last = state.mutations
      if (!fresh.length) return
      const touched = new Set(fresh.flatMap((m) => topicsForPath(m.path)))
      for (const topic of touched) {
        if (subsRef.current.has(topic) && iframeRef.current) {
          iframeRef.current.contentWindow.postMessage({ t: 'update', topic, data: answerQuery(topic) }, '*')
        }
      }
    })
  }, [])

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage({ t: 'picker', on: !!pickerActive }, '*')
  }, [pickerActive])

  return (
    <iframe
      ref={iframeRef}
      className="panel-frame"
      sandbox="allow-scripts"
      title={name}
      srcDoc={BRIDGE + html}
    />
  )
}
