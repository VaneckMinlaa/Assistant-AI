/**
 * Native stub for react-dom/client — real client build is DOM-only and crashes Hermes.
 */
function createRoot() {
  return {
    render() {},
    unmount() {},
  };
}

function hydrateRoot() {
  return createRoot();
}

const api = {
  createRoot,
  hydrateRoot,
};

module.exports = api;
module.exports.default = api;
