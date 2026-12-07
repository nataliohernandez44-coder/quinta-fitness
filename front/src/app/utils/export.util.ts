import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export type CeldaExport = string | number | boolean | null | undefined;

export function exportarExcel(
  nombreArchivo: string,
  nombreHoja: string,
  encabezados: string[],
  filas: CeldaExport[][]
): void {
  const data = [
    encabezados,
    ...filas.map((fila) => fila.map((celda) => (celda === null || celda === undefined ? '' : celda))),
  ];
  const hoja = XLSX.utils.aoa_to_sheet(data);
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, nombreHoja.slice(0, 31));
  const archivo = nombreArchivo.endsWith('.xlsx') ? nombreArchivo : `${nombreArchivo}.xlsx`;
  XLSX.writeFile(libro, archivo);
}

export function exportarPdf(
  nombreArchivo: string,
  titulo: string,
  encabezados: string[],
  filas: CeldaExport[][]
): void {
  const doc = new jsPDF({ orientation: encabezados.length > 6 ? 'landscape' : 'portrait' });

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(`Quinta Fitness — ${titulo}`, 14, 16);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generado el ${new Date().toLocaleString('es-MX')}`, 14, 22);

  autoTable(doc, {
    startY: 28,
    head: [encabezados],
    body: filas.map((fila) =>
      fila.map((celda) => (celda === null || celda === undefined ? '—' : String(celda)))
    ),
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [248, 250, 252],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const archivo = nombreArchivo.endsWith('.pdf') ? nombreArchivo : `${nombreArchivo}.pdf`;
  doc.save(archivo);
}
