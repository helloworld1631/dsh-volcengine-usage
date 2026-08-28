window.__ModuleLoader__.load({
  id: 'dsh-volcengine-usage',
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;
    var React = require('react');
    var ReactDOMClient = require('react-dom/client');

    var listeners = [];
    var snapshot = { status: 'loading', usage: null, error: '', fetchedAt: 0 };
    var timer = null;
    var POSITION_KEY = 'dsh-volcengine-usage:position';

    function subscribe(fn) {
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (x) { return x !== fn; }); };
    }
    function getSnapshot() { return snapshot; }
    function publish(next) {
      snapshot = next;
      listeners.slice().forEach(function (fn) { fn(); });
    }
    async function refresh() {
      try {
        var response = await fetch('/api/dsh-volcengine-usage/v1/usage', { cache: 'no-store' });
        var body = await response.json();
        if (!response.ok || !body.ok) throw new Error(body.error || '获取失败');
        publish({ status: 'ready', usage: body.usage, error: '', fetchedAt: body.fetchedAt });
      } catch (error) {
        publish({ status: 'error', usage: null, error: String(error && error.message || error), fetchedAt: Date.now() });
      }
    }
    function percent(value) {
      var n = Number(value) || 0;
      return n.toFixed(n >= 10 ? 0 : 1) + '%';
    }
    function loadPosition() {
      try {
        var saved = JSON.parse(localStorage.getItem(POSITION_KEY) || 'null');
        if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) return saved;
      } catch (error) {}
      return { left: Math.max(12, window.innerWidth - 270), top: 68 };
    }
    function clampPosition(position) {
      return {
        left: Math.max(8, Math.min(window.innerWidth - 258, position.left)),
        top: Math.max(8, Math.min(window.innerHeight - 80, position.top))
      };
    }
    function Row(props) {
      return React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '48px 1fr 46px', gap: '8px', alignItems: 'center', marginTop: '7px' } },
        React.createElement('span', null, props.label),
        React.createElement('div', { style: { height: '6px', background: 'rgba(127,127,127,.18)', borderRadius: '9px', overflow: 'hidden' } },
          React.createElement('div', { style: { width: Math.max(0, Math.min(100, Number(props.value) || 0)) + '%', height: '100%', background: '#4f7cff', borderRadius: '9px' } })
        ),
        React.createElement('strong', { style: { textAlign: 'right' } }, percent(props.value))
      );
    }
    function Card() {
      var state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
      var positionState = React.useState(loadPosition);
      var position = positionState[0];
      var setPosition = positionState[1];
      var dragRef = React.useRef(null);
      function beginDrag(event) {
        if (event.button !== 0 || event.target.closest('button')) return;
        event.preventDefault();
        dragRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          left: position.left,
          top: position.top
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      function moveDrag(event) {
        var drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        setPosition(clampPosition({
          left: drag.left + event.clientX - drag.startX,
          top: drag.top + event.clientY - drag.startY
        }));
      }
      function endDrag(event) {
        var drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        dragRef.current = null;
        var next = clampPosition(position);
        setPosition(next);
        try { localStorage.setItem(POSITION_KEY, JSON.stringify(next)); } catch (error) {}
      }
      return React.createElement('section', {
        style: {
          position: 'fixed', left: position.left + 'px', top: position.top + 'px', zIndex: 45, width: '250px',
          padding: '12px 14px', border: '1px solid var(--dsw-alias-border-l2, #e4e7eb)',
          borderRadius: '12px', background: 'var(--dsw-alias-bg-base, #fff)',
          boxShadow: '0 4px 18px rgba(0,0,0,.10)', color: 'var(--dsw-alias-label-primary, #20242c)',
          font: '12px/1.45 inherit'
        }
      },
        React.createElement('div', {
          onPointerDown: beginDrag,
          onPointerMove: moveDrag,
          onPointerUp: endDrag,
          onPointerCancel: endDrag,
          title: '拖动可移动位置',
          style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'move', userSelect: 'none', touchAction: 'none' }
        },
          React.createElement('strong', { style: { fontSize: '13px' } }, '火山 Coding Plan'),
          React.createElement('button', { type: 'button', onClick: refresh, title: '刷新', style: { border: 0, background: 'transparent', cursor: 'pointer', color: 'inherit' } }, '↻')
        ),
        state.status === 'loading' ? React.createElement('div', { style: { marginTop: '8px', opacity: .65 } }, '正在读取用量…') : null,
        state.status === 'error' ? React.createElement('div', { style: { marginTop: '8px', color: '#d92d20' } }, state.error) : null,
        state.usage ? React.createElement(React.Fragment, null,
          React.createElement(Row, { label: '5小时', value: state.usage.session }),
          React.createElement(Row, { label: '每周', value: state.usage.weekly }),
          React.createElement(Row, { label: '每月', value: state.usage.monthly })
        ) : null
      );
    }
    function start() {
      var container = document.createElement('div');
      container.setAttribute('data-dsh-volcengine-usage-root', '');
      document.body.appendChild(container);
      var root = ReactDOMClient.createRoot(container);
      root.render(React.createElement(Card));
      refresh();
      timer = setInterval(refresh, 5 * 60 * 1000);
      return function () {
        if (timer) clearInterval(timer);
        root.unmount();
        container.remove();
      };
    }
    function apply(ctx) {
      if (ctx && typeof ctx.effect === 'function') ctx.effect(start, 'dsh-volcengine-usage: client');
      else start();
    }
    exports.apply = apply;
    exports.inject = [];
    return module.exports;
  }
});
