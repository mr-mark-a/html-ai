const http = require('http');

let lastExportTime = 0;
const TWENTY_EIGHT_DAYS_MS = 28 * 24 * 60 * 60 * 1000;

// 1. FETCH YOUR PRODUCTS
// Replace the sample list below with your real database or API call.
// Every product object just needs: barcode, name, and rating.
async function getNewProducts() {
  return [
    { barcode: '012345678901', name: 'Sample Product A', rating: '4.8' },
    { barcode: '098765432109', name: 'Sample Product B', rating: '4.5' },
  ];
}

// 2. FORMAT EACH PRODUCT ON ITS OWN LINE
// Turns each product into: [barcode] - [name] - [rating]
function formatProducts(products) {
  return products
    .map((p) => `${p.barcode} - ${p.name} - ${p.rating}`)
    .join('\n');
}

// 3. SEND TO ONEDRIVE
// Sends the formatted text to your Power Automate / Make webhook URL
// (saved in Render's Environment Variables as ONEDRIVE_WEBHOOK_URL).
async function uploadToOneDrive(textContent) {
  if (!process.env.ONEDRIVE_WEBHOOK_URL) {
    throw new Error('Missing ONEDRIVE_WEBHOOK_URL environment variable.');
  }

  const res = await fetch(process.env.ONEDRIVE_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: textContent }),
  });

  if (!res.ok) {
    throw new Error(`OneDrive webhook failed with status: ${res.status}`);
  }
}

// 4. WEB SERVER
const server = http.createServer(async (req, res) => {
  // Allow your website to call this endpoint from the browser
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  // Health check: lets you visit the URL in a browser to see if it's alive
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end('Export server is running.');
  }

  // Export endpoint: your site calls POST /export-products once a month
  if (req.method === 'POST' && req.url === '/export-products') {
    if (Date.now() - lastExportTime < TWENTY_EIGHT_DAYS_MS) {
      res.writeHead(429, { 'Content-Type': 'text/plain' });
      return res.end('Already exported this month.');
    }

    try {
      const products = await getNewProducts();
      if (!products.length) {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end('No new products to export.');
      }

      const formatted = formatProducts(products);
      await uploadToOneDrive(formatted);
      lastExportTime = Date.now();

      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end(`Exported ${products.length} products.`);
    } catch (err) {
      console.error('Export error:', err);
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      return res.end('Export failed.');
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

// Render automatically sets process.env.PORT
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Listening on port ${PORT}`));
