// Opens a clean print window with ONLY the receipt content, so printing
// never includes the app UI, sidebar, or quiet zone.
export const printReceipt = () => {
  const receipt = document.getElementById('receipt');
  if (!receipt) return;

  let win: Window | null = null;
  try {
    win = window.open('', '_blank', 'width=400,height=650');
  } catch {
    win = null;
  }

  // Popups blocked: fall back to printing the page.
  if (!win) {
    window.print();
    return;
  }

  win.document.write(
    '<!doctype html><html><head><meta charset="utf-8"><title>Receipt</title>' +
      '<style>' +
      '@page { margin: 4mm; }' +
      'body { background:#fff; margin:0; padding:16px; }' +
      '#receipt-root { width: 300px; margin: 0 auto; }' +
      '</style>' +
      '</head><body><div id="receipt-root"></div></body></html>'
  );
  win.document.close();

  const root = win.document.getElementById('receipt-root');
  if (root) root.innerHTML = receipt.innerHTML;

  // Copy the app styles so Tailwind classes on the receipt still apply.
  document.querySelectorAll('style').forEach((s) => {
    win!.document.head.appendChild(s.cloneNode(true));
  });

  win.focus();
  setTimeout(() => {
    win!.print();
  }, 350);
};