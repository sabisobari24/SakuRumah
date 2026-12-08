import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateID, formatIDR } from './formatters';
import { CategoryAllocation, Transaction, TYPE_LABELS } from '../types/finance';

export interface ExportResult {
  ok: boolean;
  fileName: string;
  message: string;
}

export interface ReportExportPayload {
  familyName: string;
  periodTitle: string;
  periodSlug: string;
  periodSubtitle: string;
  income: number;
  expense: number;
  saving: number;
  investment: number;
  totalSavedAndInvested: number;
  netCashflow: number;
  savingRate: number;
  expenseBreakdown: CategoryAllocation[];
  incomeBreakdown: { category: string; amount: number; percentage: number }[];
  transactions: Transaction[];
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function sanitizeFileSegment(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'keluarga'
  );
}

async function deliverExportedFile(options: {
  fileName: string;
  blob: Blob;
  base64Data: string;
  shareTitle: string;
  shareText: string;
}): Promise<ExportResult> {
  const { fileName, blob, base64Data, shareTitle, shareText } = options;

  if (Capacitor.isNativePlatform()) {
    try {
      const writeRes = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache,
        recursive: true,
      });

      // Best-effort copy into Documents when permitted on Android
      try {
        await Filesystem.writeFile({
          path: `SakuRumah/${fileName}`,
          data: base64Data,
          directory: Directory.Documents,
          recursive: true,
        });
      } catch {
        // Ignore scoped-storage permission issues on Android; Cache + Share still succeeds
      }

      try {
        await Share.share({
          title: shareTitle,
          text: shareText,
          url: writeRes.uri,
          dialogTitle: shareTitle,
        });
      } catch (shareErr) {
        const msg = shareErr instanceof Error ? shareErr.message.toLowerCase() : '';
        if (!msg.includes('cancel')) {
          throw shareErr;
        }
      }

      return {
        ok: true,
        fileName,
        message: `File ${fileName} siap disimpan atau dibagikan.`,
      };
    } catch (err) {
      return {
        ok: false,
        fileName,
        message:
          err instanceof Error
            ? `Gagal menyimpan file di perangkat: ${err.message}`
            : 'Gagal menyimpan file di perangkat.',
      };
    }
  }

  // Web / Browser / PWA / Preview Iframe download flow
  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);

    return {
      ok: true,
      fileName,
      message: `Laporan ${fileName} berhasil diunduh.`,
    };
  } catch {
    return {
      ok: false,
      fileName,
      message: 'Browser memblokir unduhan otomatis. Coba izinkan unduhan untuk situs ini.',
    };
  }
}

export async function exportReportCSV(payload: ReportExportPayload): Promise<ExportResult> {
  const rows = [...payload.transactions].sort((a, b) => b.date.localeCompare(a.date));
  const safeFamily = sanitizeFileSegment(payload.familyName);
  const safePeriod = sanitizeFileSegment(payload.periodSlug);
  const fileName = `laporan-${safeFamily}-${safePeriod}.csv`;

  const metaHeader = [
    `"Laporan Keuangan SakuRumah - ${payload.familyName.replace(/"/g, '""')}"`,
    `"Periode","${payload.periodTitle.replace(/"/g, '""')} (${payload.periodSubtitle.replace(/"/g, '""')})"`,
    `"Total Pendapatan",${payload.income}`,
    `"Total Pengeluaran",${payload.expense}`,
    `"Tabungan + Investasi",${payload.totalSavedAndInvested}`,
    `"Arus Kas Bersih",${payload.netCashflow}`,
    '',
  ];

  const header = [
    'Tanggal',
    'Jenis',
    'Kategori',
    'Nominal (IDR)',
    'Anggota',
    'Sumber Dana',
    'Catatan',
  ];

  const csvLines = [
    ...metaHeader,
    header.join(','),
    ...rows.map((tx) =>
      [
        tx.date,
        TYPE_LABELS[tx.type],
        `"${tx.category.replace(/"/g, '""')}"`,
        String(tx.amount),
        `"${tx.memberName.replace(/"/g, '""')}"`,
        `"${tx.account.replace(/"/g, '""')}"`,
        `"${(tx.note || '').replace(/"/g, '""')}"`,
      ].join(',')
    ),
  ];

  const csvContent = '\uFEFF' + csvLines.join('\r\n');
  const bytes = new TextEncoder().encode(csvContent);
  const blob = new Blob([bytes], { type: 'text/csv;charset=utf-8;' });
  const base64Data = uint8ToBase64(bytes);

  return deliverExportedFile({
    fileName,
    blob,
    base64Data,
    shareTitle: `CSV ${payload.periodTitle} · ${payload.familyName}`,
    shareText: `Laporan keuangan CSV SakuRumah (${payload.periodTitle})`,
  });
}

export async function exportReportPDF(payload: ReportExportPayload): Promise<ExportResult> {
  const safeFamily = sanitizeFileSegment(payload.familyName);
  const safePeriod = sanitizeFileSegment(payload.periodSlug);
  const fileName = `laporan-${safeFamily}-${safePeriod}.pdf`;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Branded Header Banner
  doc.setFillColor(0, 82, 204);
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('SakuRumah — Laporan Keuangan Keluarga', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${payload.familyName}  |  ${payload.periodTitle} (${payload.periodSubtitle})`, 14, 21);
  doc.setFontSize(8.5);
  doc.setTextColor(219, 234, 254);
  doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`, 14, 27);

  // Summary Table
  autoTable(doc, {
    startY: 38,
    head: [['Ringkasan Keuangan', 'Nominal', 'Keterangan']],
    body: [
      ['Total Pendapatan', formatIDR(payload.income), 'Seluruh pemasukan periode ini'],
      ['Total Pengeluaran', formatIDR(payload.expense), 'Kebutuhan & keinginan keluarga'],
      [
        'Tabungan & Investasi',
        formatIDR(payload.totalSavedAndInvested),
        `Tabungan ${formatIDR(payload.saving)} · Inv ${formatIDR(payload.investment)}`,
      ],
      [
        'Sisa / Arus Kas Bersih',
        formatIDR(payload.netCashflow),
        `Rasio Simpan ${payload.savingRate.toFixed(1)}% · ${payload.transactions.length} transaksi`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [0, 82, 204], textColor: 255, fontStyle: 'bold', fontSize: 9.5 },
    bodyStyles: { fontSize: 9, textColor: [15, 23, 42] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  let cursorY = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 80) + 7;

  // Expense Category Breakdown
  if (payload.expenseBreakdown.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Rincian Pos Pengeluaran', 14, cursorY);

    autoTable(doc, {
      startY: cursorY + 2.5,
      head: [['Kategori Pengeluaran', 'Kelompok', 'Nominal', 'Porsi']],
      body: payload.expenseBreakdown.map((item) => [
        item.category,
        item.group === 'needs' ? 'Kebutuhan' : 'Keinginan',
        formatIDR(item.amount),
        `${item.percentage.toFixed(1)}%`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [245, 158, 11], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      columnStyles: {
        2: { halign: 'right', fontStyle: 'bold' },
        3: { halign: 'right' },
      },
      margin: { left: 14, right: 14 },
    });

    cursorY = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY + 20) + 7;
  }

  // Income Source Breakdown
  if (payload.incomeBreakdown.length > 0) {
    if (cursorY > 245) {
      doc.addPage();
      cursorY = 16;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Sumber Pendapatan', 14, cursorY);

    autoTable(doc, {
      startY: cursorY + 2.5,
      head: [['Sumber Pendapatan', 'Nominal', 'Porsi']],
      body: payload.incomeBreakdown.map((item) => [
        item.category,
        formatIDR(item.amount),
        `${item.percentage.toFixed(1)}%`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [22, 163, 74], textColor: 255, fontStyle: 'bold', fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      columnStyles: {
        1: { halign: 'right', fontStyle: 'bold' },
        2: { halign: 'right' },
      },
      margin: { left: 14, right: 14 },
    });

    cursorY = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY + 20) + 7;
  }

  // Transactions Ledger
  const sortedTxs = [...payload.transactions].sort((a, b) => b.date.localeCompare(a.date));
  if (cursorY > 240) {
    doc.addPage();
    cursorY = 16;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Daftar Transaksi (${sortedTxs.length})`, 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 2.5,
    head: [['Tanggal', 'Jenis', 'Kategori', 'Anggota', 'Sumber', 'Nominal']],
    body:
      sortedTxs.length > 0
        ? sortedTxs.map((tx) => [
            formatDateID(tx.date),
            TYPE_LABELS[tx.type],
            tx.note ? `${tx.category} (${tx.note})` : tx.category,
            tx.memberName,
            tx.account,
            formatIDR(tx.amount),
          ])
        : [['-', '-', 'Belum ada transaksi pada periode ini', '-', '-', 'Rp 0']],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    columnStyles: {
      5: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `SakuRumah · Keuangan Keluarga   |   Halaman ${p} dari ${totalPages}`,
      105,
      290,
      { align: 'center' }
    );
  }

  const arrayBuffer = doc.output('arraybuffer');
  const bytes = new Uint8Array(arrayBuffer);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const base64Data = uint8ToBase64(bytes);

  return deliverExportedFile({
    fileName,
    blob,
    base64Data,
    shareTitle: `Laporan PDF ${payload.periodTitle} · ${payload.familyName}`,
    shareText: `Laporan keuangan PDF SakuRumah (${payload.periodTitle})`,
  });
}
