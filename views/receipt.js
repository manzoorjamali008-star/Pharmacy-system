// views/receipt.js
// PDF Receipt generator - 80mm thermal printer ke liye
// PDFKit use karta hai

const PDFDocument = require('pdfkit');
const appCfg      = require('../config/app');

/**
 * sale object (items array ke saath) le kar PDF stream return karta hai
 */
function generateReceipt(sale, res) {
  const W   = appCfg.RECEIPT_WIDTH; // 226 points = ~80mm
  const doc = new PDFDocument({ size: [W, 700], margin: 10, autoFirstPage: true });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="receipt-${sale.bill_number}.pdf"`);
  doc.pipe(res);

  const centerOpts = { width: W - 20, align: 'center' };

  // ── Header ──────────────────────────────
  doc.fontSize(14).font('Helvetica-Bold')
     .text(appCfg.PHARMACY_NAME, 10, 12, centerOpts);

  doc.fontSize(8).font('Helvetica')
     .text(appCfg.PHARMACY_ADDRESS, 10, 30, centerOpts)
     .text(`Ph: ${appCfg.PHARMACY_PHONE}`, 10, 40, centerOpts);

  doc.moveTo(10, 54).lineTo(W - 10, 54).lineWidth(1).stroke();

  // ── Bill Info ───────────────────────────
  let y = 60;
  doc.fontSize(8).font('Helvetica');

  const row = (label, value) => {
    doc.text(label, 10, y);
    doc.text(value, 10, y, { width: W - 20, align: 'right' });
    y += 12;
  };

  row('Bill No:', sale.bill_number);
  row('Date:', new Date(sale.sale_date).toLocaleString('en-PK'));
  row('Customer:', sale.customer_full_name || sale.customer_name || 'Walk-in');
  if (sale.customer_phone) row('Phone:', sale.customer_phone);
  row('Payment:', sale.payment_method?.toUpperCase() || 'CASH');

  doc.moveTo(10, y + 2).lineTo(W - 10, y + 2).stroke();
  y += 8;

  // ── Items Header ────────────────────────
  doc.font('Helvetica-Bold').fontSize(7);
  doc.text('Medicine',  10, y, { width: 90 });
  doc.text('Qty',      100, y, { width: 25, align: 'center' });
  doc.text('Rate',     125, y, { width: 42, align: 'right' });
  doc.text('Total',    167, y, { width: W - 177, align: 'right' });
  y += 10;

  doc.moveTo(10, y).lineTo(W - 10, y).dash(2, { space: 2 }).stroke();
  doc.undash();
  y += 5;

  // ── Items ───────────────────────────────
  doc.font('Helvetica').fontSize(7);
  for (const item of sale.items || []) {
    doc.text(item.medicine_name, 10, y, { width: 88 });
    doc.text(String(item.quantity),      100, y, { width: 25, align: 'center' });
    doc.text(`Rs.${item.unit_price}`,    125, y, { width: 42, align: 'right' });
    doc.text(`Rs.${item.total_price.toFixed(0)}`, 167, y, { width: W - 177, align: 'right' });
    y += 14;
  }

  doc.moveTo(10, y).lineTo(W - 10, y).stroke();
  y += 6;

  // ── Totals ──────────────────────────────
  const totRow = (label, value, bold = false, color = null) => {
    if (color) doc.fillColor(color); else doc.fillColor('black');
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 9 : 8);
    doc.text(label, 10, y, { width: 120 });
    doc.text(value, 10, y, { width: W - 20, align: 'right' });
    doc.fillColor('black');
    y += bold ? 14 : 12;
  };

  totRow('Subtotal:', `Rs.${sale.total_amount.toFixed(0)}`);
  if (sale.discount > 0) totRow('Discount:', `-Rs.${sale.discount.toFixed(0)}`);
  totRow('NET TOTAL:', `Rs.${sale.net_amount.toFixed(0)}`, true);
  totRow('Paid:', `Rs.${sale.paid_amount.toFixed(0)}`);
  if (sale.balance > 0) totRow('Balance Due:', `Rs.${sale.balance.toFixed(0)}`, true, 'red');

  y += 4;
  doc.moveTo(10, y).lineTo(W - 10, y).stroke();
  y += 10;

  // ── Footer ──────────────────────────────
  doc.fontSize(7).font('Helvetica').fillColor('black');
  doc.text('Thank you for visiting Al-Shifa Pharmacy!', 10, y, centerOpts);
  y += 12;
  doc.text('Get well soon! صحت مند رہیں', 10, y, centerOpts);

  doc.end();
}

module.exports = { generateReceipt };
