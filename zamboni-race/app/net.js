// Small WebSocket wrapper that reconnects by itself (phones drop Wi-Fi a lot).
export function connect({ onOpen, onMessage, onStatus }) {
  let ws;
  let queue = [];
  let retry = 500;

  function open() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onopen = () => {
      retry = 500;
      onStatus?.(true);
      onOpen?.();
      for (const m of queue) ws.send(m);
      queue = [];
    };
    ws.onmessage = (e) => {
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      onMessage(msg);
    };
    ws.onclose = () => {
      onStatus?.(false);
      setTimeout(open, retry);
      retry = Math.min(retry * 2, 5000);
    };
  }
  open();

  return {
    send(obj) {
      const m = JSON.stringify(obj);
      if (ws.readyState === WebSocket.OPEN) ws.send(m);
      else if (obj.t !== 'input') queue.push(m);
    },
  };
}
