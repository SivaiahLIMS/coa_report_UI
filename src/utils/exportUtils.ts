import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface ExportOptions {
  filename: string;
  productName: string;
  batchNumber?: string;
  storageCondition?: string;
  reportType: string;
  companyName?: string;
  branchName?: string;
  username?: string;
  ipAddress?: string;
}

// Get client IP address
export const getClientIPAddress = async (): Promise<string> => {
  try {
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip;
  } catch (error) {
    console.error('Failed to fetch IP address:', error);
    return 'Unknown';
  }
};

const addHeader = (pdf: jsPDF, options: ExportOptions, pageNumber: number) => {
  const pageWidth = pdf.internal.pageSize.getWidth();

  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.text(options.reportType, pageWidth / 2, 15, { align: 'center' });

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');

  let yPos = 25;
  if (options.companyName) {
    pdf.text(`Company: ${options.companyName}`, 15, yPos);
    yPos += 5;
  }
  if (options.branchName) {
    pdf.text(`Branch: ${options.branchName}`, 15, yPos);
    yPos += 5;
  }

  pdf.text(`Product: ${options.productName}`, 15, yPos);
  yPos += 5;

  if (options.batchNumber) {
    pdf.text(`Batch: ${options.batchNumber}`, 15, yPos);
    yPos += 5;
  }

  if (options.storageCondition) {
    pdf.text(`Storage Condition: ${options.storageCondition}`, 15, yPos);
    yPos += 5;
  }

  pdf.setFontSize(8);
  pdf.text(`Generated: ${new Date().toLocaleString()}`, 15, yPos);
  pdf.text(`Page ${pageNumber}`, pageWidth - 30, yPos);

  pdf.line(15, yPos + 3, pageWidth - 15, yPos + 3);

  return yPos + 8;
};

const addFooter = (pdf: jsPDF, options: ExportOptions) => {
  const pageHeight = pdf.internal.pageSize.getHeight();
  const pageWidth = pdf.internal.pageSize.getWidth();

  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 100, 100);

  let footerY = pageHeight - 20;
  pdf.line(15, footerY - 3, pageWidth - 15, footerY - 3);

  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'italic');
  pdf.setTextColor(80, 80, 80);
  const disclaimerText = 'This document is electronically generated and does not require a signature for validation.';
  pdf.text(disclaimerText, pageWidth / 2, footerY, { align: 'center' });
  footerY += 5;

  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 100, 100);

  if (options.username) {
    pdf.text(`Printed by: ${options.username}`, 15, footerY);
  }
  if (options.ipAddress) {
    pdf.text(`IP: ${options.ipAddress}`, pageWidth / 2, footerY, { align: 'center' });
  }
  pdf.text(`${new Date().toLocaleString()}`, pageWidth - 15, footerY, { align: 'right' });

  pdf.setTextColor(0, 0, 0);
};

export const exportToPDF = async (
  elementId: string,
  options: ExportOptions
): Promise<void> => {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('Element not found');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - 2 * margin;

  let currentPage = 1;
  let yPosition = addHeader(pdf, options, currentPage);

  const headerElement = element.querySelector('[data-export-header]');
  const tableElement = element.querySelector('table');
  const chartsContainer = element.querySelector('[data-charts-section]');

  if (tableElement) {
    const tableCanvas = await html2canvas(tableElement, {
      scale: 2,
      logging: false,
      useCORS: true,
      backgroundColor: '#ffffff',
    });

    const tableImgData = tableCanvas.toDataURL('image/png');
    const tableImgWidth = contentWidth;
    const tableImgHeight = (tableCanvas.height * contentWidth) / tableCanvas.width;

    if (yPosition + tableImgHeight > pageHeight - 30) {
      pdf.addPage();
      currentPage++;
      yPosition = addHeader(pdf, options, currentPage);
    }

    pdf.addImage(tableImgData, 'PNG', margin, yPosition, tableImgWidth, tableImgHeight);
    yPosition += tableImgHeight + 10;
  }

  if (chartsContainer) {
    const charts = chartsContainer.querySelectorAll('[data-chart]');

    for (let i = 0; i < charts.length; i++) {
      const chart = charts[i] as HTMLElement;

      pdf.addPage();
      currentPage++;
      yPosition = addHeader(pdf, options, currentPage);

      const chartCanvas = await html2canvas(chart, {
        scale: 2,
        logging: false,
        useCORS: true,
        backgroundColor: '#ffffff',
      });

      const chartImgData = chartCanvas.toDataURL('image/png');
      const chartImgWidth = contentWidth;
      const chartImgHeight = (chartCanvas.height * contentWidth) / chartCanvas.width;

      const availableHeight = pageHeight - yPosition - 30;
      const finalChartHeight = Math.min(chartImgHeight, availableHeight);

      pdf.addImage(chartImgData, 'PNG', margin, yPosition, chartImgWidth, finalChartHeight);
      yPosition += finalChartHeight + 10;
    }
  } else {
    const canvas = await html2canvas(element, {
      scale: 2,
      logging: false,
      useCORS: true,
      backgroundColor: '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');
    const imgWidth = contentWidth;
    const imgHeight = (canvas.height * contentWidth) / canvas.width;

    if (yPosition + imgHeight > pageHeight - 30) {
      const sectionsNeeded = Math.ceil(imgHeight / (pageHeight - yPosition - 30));

      for (let i = 0; i < sectionsNeeded; i++) {
        if (i > 0) {
          pdf.addPage();
          currentPage++;
          yPosition = addHeader(pdf, options, currentPage);
        }

        const sectionHeight = Math.min(imgHeight - (i * (pageHeight - yPosition - 30)), pageHeight - yPosition - 30);
        const sourceY = i * (pageHeight - yPosition - 30) * (canvas.height / imgHeight);
        const sourceHeight = sectionHeight * (canvas.height / imgHeight);

        pdf.addImage(
          imgData,
          'PNG',
          margin,
          yPosition,
          imgWidth,
          sectionHeight,
          undefined,
          'FAST',
          0,
          sourceY
        );
      }
    } else {
      pdf.addImage(imgData, 'PNG', margin, yPosition, imgWidth, imgHeight);
    }
  }

  // Add footer to all pages
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    addFooter(pdf, options);
  }

  pdf.save(options.filename);
};

export const printChart = (elementId: string, options?: Partial<ExportOptions>): void => {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('Element not found');
  }

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to print');
    return;
  }

  const styles = Array.from(document.styleSheets)
    .map((styleSheet) => {
      try {
        return Array.from(styleSheet.cssRules)
          .map((rule) => rule.cssText)
          .join('\n');
      } catch (e) {
        return '';
      }
    })
    .join('\n');

  const footerHTML = options
    ? `
    <div class="print-footer">
      <div class="footer-disclaimer">This document is electronically generated and does not require a signature for validation.</div>
      <div class="footer-content">
        <span>${options.username ? `Printed by: ${options.username}` : ''}</span>
        <span>${options.ipAddress ? `IP: ${options.ipAddress}` : ''}</span>
        <span>${new Date().toLocaleString()}</span>
      </div>
    </div>
  `
    : '';

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print Report</title>
        <style>
          ${styles}
          body {
            margin: 20px;
            font-family: Arial, sans-serif;
          }
          .print-footer {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            padding: 10px 20px;
            background: white;
            border-top: 1px solid #ccc;
            font-size: 10px;
            color: #666;
          }
          .footer-disclaimer {
            text-align: center;
            font-style: italic;
            font-size: 9px;
            color: #555;
            margin-bottom: 5px;
          }
          .footer-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          @media print {
            body { margin: 0; padding: 15mm; padding-bottom: 25mm; }
            @page {
              size: A4;
              margin: 15mm;
            }

            [data-chart] {
              page-break-before: always;
              page-break-inside: avoid;
            }

            [data-chart]:first-of-type {
              page-break-before: always;
            }

            table {
              page-break-inside: avoid;
            }

            .print-footer {
              position: fixed;
              bottom: 10mm;
            }
          }
        </style>
      </head>
      <body>
        ${element.innerHTML}
        ${footerHTML}
      </body>
    </html>
  `);

  printWindow.document.close();

  setTimeout(() => {
    printWindow.print();
  }, 500);
};

export const printSingleChart = async (
  chartElement: HTMLElement,
  testName: string,
  specification: string,
  options?: Partial<ExportOptions>
): Promise<void> => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to print');
    return;
  }

  const canvas = await html2canvas(chartElement, {
    scale: 2,
    logging: false,
    useCORS: true,
    backgroundColor: '#ffffff',
  });

  const imgData = canvas.toDataURL('image/png');

  const footerHTML = options
    ? `
    <div class="print-footer">
      <div class="footer-disclaimer">This document is electronically generated and does not require a signature for validation.</div>
      <div class="footer-content">
        <span>${options.username ? `Printed by: ${options.username}` : ''}</span>
        <span>${options.ipAddress ? `IP: ${options.ipAddress}` : ''}</span>
        <span>${new Date().toLocaleString()}</span>
      </div>
    </div>
  `
    : '';

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print Chart - ${testName}</title>
        <style>
          body {
            margin: 0;
            padding: 20px;
            font-family: Arial, sans-serif;
          }
          .chart-header {
            text-align: center;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #333;
          }
          .chart-title {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
          }
          .chart-specification {
            font-size: 14px;
            color: #666;
            font-style: italic;
          }
          .chart-image {
            width: 100%;
            max-width: 800px;
            margin: 0 auto;
            display: block;
          }
          .print-footer {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            padding: 10px 20px;
            background: white;
            border-top: 1px solid #ccc;
            font-size: 10px;
            color: #666;
          }
          .footer-disclaimer {
            text-align: center;
            font-style: italic;
            font-size: 9px;
            color: #555;
            margin-bottom: 5px;
          }
          .footer-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          @media print {
            body { padding: 15mm; }
            @page {
              size: A4;
              margin: 15mm;
            }
            .print-footer {
              position: fixed;
              bottom: 10mm;
            }
          }
        </style>
      </head>
      <body>
        <div class="chart-header">
          <div class="chart-title">${testName}</div>
          <div class="chart-specification">Specification: ${specification}</div>
        </div>
        <img src="${imgData}" class="chart-image" />
        ${footerHTML}
      </body>
    </html>
  `);

  printWindow.document.close();

  setTimeout(() => {
    printWindow.print();
  }, 500);
};

export const formatTimestamp = (): string => {
  return new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};
