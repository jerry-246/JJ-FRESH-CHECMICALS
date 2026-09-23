// ============================================
// Report Export Utilities
// Native browser-based exports - no external libraries needed
// ============================================

export interface ReportColumn {
  header: string;
  key: string;
  format?: (value: any) => string;
}

export interface ReportCompany {
  businessName: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  logoUrl?: string;
  receiptFooter?: string;
}

export interface ReportData {
  title: string;
  subtitle?: string;
  dateRange?: string;
  branch?: string;
  company?: ReportCompany;
  columns: ReportColumn[];
  rows: Record<string, any>[];
  summary?: { label: string; value: string }[];
}

// ============================================
// CSV / EXCEL EXPORT
// ============================================
export function exportToExcel(report: ReportData): void {
  const c = report.company;
  const businessName = c?.businessName || 'JJ Fresh Chemicals';

  // Build CSV content
  const lines: string[] = [];

  // Header info - full company details first
  lines.push(`"${businessName}"`);
  const contact = [c?.businessAddress, c?.businessPhone, c?.businessEmail]
    .filter(Boolean)
    .join('  |  ');
  if (contact) lines.push(`"${contact}"`);
  lines.push(`"${report.title}"`);
  if (report.subtitle) lines.push(`"${report.subtitle}"`);
  if (report.dateRange) lines.push(`"Period: ${report.dateRange}"`);
  if (report.branch) lines.push(`"Branch: ${report.branch}"`);
  lines.push(`"Generated: ${new Date().toLocaleString()}"`);
  lines.push(''); // Empty line
  
  // Column headers
  lines.push(report.columns.map((c) => `"${c.header}"`).join(','));
  
  // Data rows
  report.rows.forEach((row) => {
    const values = report.columns.map((col) => {
      let value = row[col.key];
      if (col.format && value !== undefined) {
        value = col.format(value);
      }
      // Escape quotes in CSV
      const stringValue = String(value ?? '').replace(/"/g, '""');
      return `"${stringValue}"`;
    });
    lines.push(values.join(','));
  });
  
  // Summary section
  if (report.summary && report.summary.length > 0) {
    lines.push('');
    lines.push('"SUMMARY"');
    report.summary.forEach((s) => {
      lines.push(`"${s.label}","${s.value}"`);
    });
  }
  
  const csv = lines.join('\n');
  
  // Add UTF-8 BOM for proper Excel encoding
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const filename = `${report.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================
// PDF EXPORT (using print-to-PDF via browser)
// ============================================
export function exportToPDF(report: ReportData): void {
  const c = report.company;
  const businessName = c?.businessName || 'JJ Fresh Chemicals';
  const contact = [c?.businessAddress, c?.businessPhone, c?.businessEmail].filter(Boolean).join('   |   ');
  const companyHTML = `
    <div class="header">
      ${c?.logoUrl ? `<img class="business-logo" src="${c.logoUrl}" alt="${businessName} logo" />` : ''}
      <div class="business-name">${businessName}</div>
      ${contact ? `<div class="business-contact">${contact}</div>` : ''}
      <div class="report-title">${report.title}</div>
      ${report.subtitle ? `<div class="subtitle">${report.subtitle}</div>` : ''}
    </div>`;

  const tableRows = report.rows.map((row) => {
    const cells = report.columns.map((col) => {
      let value = row[col.key];
      if (col.format && value !== undefined) {
        value = col.format(value);
      }
      return `<td>${value ?? ''}</td>`;
    }).join('');
    return `<tr>${cells}</tr>`;
  }).join('');
  
  const tableHeader = report.columns.map((c) => `<th>${c.header}</th>`).join('');
  
  const summaryHTML = report.summary && report.summary.length > 0
    ? `
      <div class="summary">
        <h3>Summary</h3>
        <table class="summary-table">
          ${report.summary.map((s) => `
            <tr>
              <td class="label">${s.label}</td>
              <td class="value">${s.value}</td>
            </tr>
          `).join('')}
        </table>
      </div>
    `
    : '';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${report.title}</title>
      <style>
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        body {
          font-family: 'Segoe UI', Arial, sans-serif;
          color: #1e293b;
          padding: 30px;
          background: white;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 3px solid #10b981;
          padding-bottom: 20px;
        }
        .business-logo {
          max-height: 70px;
          max-width: 220px;
          object-fit: contain;
          margin-bottom: 10px;
        }
        .business-name {
          font-size: 28px;
          font-weight: bold;
          color: #10b981;
          margin-bottom: 4px;
        }
        .business-contact {
          font-size: 12px;
          color: #64748b;
          margin-bottom: 10px;
        }
        .report-title {
          font-size: 22px;
          font-weight: 600;
          color: #1e293b;
          margin-bottom: 8px;
        }
        .subtitle {
          font-size: 14px;
          color: #64748b;
          margin-bottom: 4px;
        }
        .meta {
          display: flex;
          justify-content: space-between;
          margin-bottom: 20px;
          flex-wrap: wrap;
          gap: 10px;
          padding: 12px;
          background: #f8fafc;
          border-radius: 6px;
        }
        .meta-item {
          font-size: 13px;
          color: #475569;
        }
        .meta-item strong {
          color: #1e293b;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          font-size: 13px;
        }
        th {
          background: #10b981;
          color: white;
          padding: 12px 8px;
          text-align: left;
          font-weight: 600;
          border: 1px solid #059669;
        }
        td {
          padding: 10px 8px;
          border: 1px solid #e2e8f0;
        }
        tbody tr:nth-child(even) {
          background: #f8fafc;
        }
        tbody tr:hover {
          background: #f0fdf4;
        }
        .summary {
          margin-top: 30px;
          padding: 20px;
          background: #f0fdf4;
          border-radius: 8px;
          border-left: 4px solid #10b981;
        }
        .summary h3 {
          color: #10b981;
          margin-bottom: 12px;
          font-size: 16px;
        }
        .summary-table {
          width: auto;
          min-width: 50%;
        }
        .summary-table td {
          border: none;
          padding: 8px 12px;
        }
        .summary-table .label {
          color: #475569;
          font-weight: 500;
        }
        .summary-table .value {
          font-weight: bold;
          color: #1e293b;
          text-align: right;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
          text-align: center;
          font-size: 11px;
          color: #94a3b8;
        }
        @media print {
          body { padding: 15px; }
          .no-print { display: none; }
          @page { 
            size: A4; 
            margin: 1cm;
          }
        }
        .print-button {
          position: fixed;
          top: 20px;
          right: 20px;
          padding: 10px 20px;
          background: #10b981;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .print-button:hover {
          background: #059669;
        }
      </style>
    </head>
    <body>
      <button class="print-button no-print" onclick="window.print()">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -2px; margin-right: 6px;"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        Save as PDF / Print
      </button>
      
      ${companyHTML}
      
      <div class="meta">
        ${report.dateRange ? `<div class="meta-item"><strong>Period:</strong> ${report.dateRange}</div>` : ''}
        ${report.branch ? `<div class="meta-item"><strong>Branch:</strong> ${report.branch}</div>` : ''}
        <div class="meta-item"><strong>Generated:</strong> ${new Date().toLocaleString()}</div>
        <div class="meta-item"><strong>Records:</strong> ${report.rows.length}</div>
      </div>
      
      <table>
        <thead>
          <tr>${tableHeader}</tr>
        </thead>
        <tbody>
          ${tableRows || `<tr><td colspan="${report.columns.length}" style="text-align: center; padding: 30px; color: #94a3b8;">No data available</td></tr>`}
        </tbody>
      </table>
      
      ${summaryHTML}
      
      <div class="footer">
        ${c?.receiptFooter ? `<p>${c.receiptFooter}</p>` : ''}
        <p>© ${new Date().getFullYear()} ${businessName}. This report was automatically generated by the POS system.</p>
      </div>
      
      <script>
        // Auto-trigger print dialog after a short delay
        window.addEventListener('load', function() {
          setTimeout(function() {
            window.print();
          }, 500);
        });
      </script>
    </body>
    </html>
  `;
  
  // Open in a new window for printing/saving as PDF
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
  } else {
    alert('Please allow popups to download the PDF report');
  }
}

// ============================================
// HELPER: Format currency for exports
// ============================================
export function formatCurrencyExport(amount: number): string {
  return new Intl.NumberFormat('en-UG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
