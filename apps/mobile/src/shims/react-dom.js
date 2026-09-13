/**
 * Fallback stub if the production react-dom cjs file cannot be resolved.
 * Prefer metro alias to react-dom/cjs/react-dom.production.js.
 */
function flushSync(fn) {
  return typeof fn === 'function' ? fn() : undefined;
}

function createPortal(children) {
  return children ?? null;
}

function unstable_batchedUpdates(fn, a) {
  return typeof fn === 'function' ? fn(a) : undefined;
}

const api = {
  createPortal,
  flushSync,
  unstable_batchedUpdates,
  version: '19.2.3',
  __DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: {
    d: {
      f: flushSync,
      r: flushSync,
      D: flushSync,
      C: flushSync,
      L: flushSync,
      m: flushSync,
      X: flushSync,
      S: flushSync,
      M: flushSync,
    },
    p: 0,
    findDOMNode: null,
  },
};

module.exports = api;
module.exports.default = api;
