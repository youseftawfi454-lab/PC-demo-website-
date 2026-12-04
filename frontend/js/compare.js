window.PCZ_COMPARE = (() => {
  const MAX_ITEMS = 3;
  let selectedIds = [];

  function toggle(productId) {
    const id = Number(productId);
    if (selectedIds.includes(id)) {
      selectedIds = selectedIds.filter((x) => x !== id);
    } else if (selectedIds.length < MAX_ITEMS) {
      selectedIds = [...selectedIds, id];
    }
    return [...selectedIds];
  }

  function getIds() {
    return [...selectedIds];
  }

  function clear() {
    selectedIds = [];
  }

  async function runComparison() {
    if (selectedIds.length < 2) {
      throw new Error('Select 2 or 3 products to compare');
    }
    return window.PCZ_API.request('/api/products/compare', {
      method: 'POST',
      body: JSON.stringify({ productIds: selectedIds }),
    });
  }

  function benchColorClass(score) {
    if (score >= 75) return 'bench-green';
    if (score >= 45) return 'bench-yellow';
    return 'bench-red';
  }

  return { toggle, getIds, clear, runComparison, benchColorClass };
})();
