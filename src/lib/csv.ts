/**
 * Utilitas parser & validator CSV penjualan harian (tanpa dependency eksternal).
 * Mendukung:
 * - Pemisah koma (,) maupun titik koma (;) dari Excel lokal Indonesia.
 * - Penghapusan UTF-8 BOM (\uFEFF).
 * - Format tanggal ISO (YYYY-MM-DD / YYYY/MM/DD) maupun format simpan ulang
 *   Microsoft Excel (M/D/YYYY seperti 12/31/2026, 1/1/2027 atau D/M/YYYY),
 *   dengan auto-deteksi pola tanggal per file dan validasi kalender nyata.
 */

export interface ParsedSaleCsvRow {
  lineNumber: number;
  sku: string;
  sale_date: string; // Selalu dinormalkan ke format ISO: YYYY-MM-DD
  qty_sold: number;
  revenue: number | null;
}

export interface CsvParseResult {
  rows: ParsedSaleCsvRow[];
  errors: string[];
}

type SlashDateOrder = "MDY" | "DMY";

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];

    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }

  result.push(current.trim());
  return result;
}

function buildIsoDateIfValid(
  year: number,
  month: number,
  day: number
): string | null {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

/**
 * Memindai seluruh kolom tanggal berformat `A/B/YYYY` di dalam satu file CSV
 * untuk mendeteksi apakah Excel menyimpannya dalam urutan `M/D/YYYY` (US)
 * atau `D/M/YYYY` (ID/EU). Default: `MDY`.
 */
function detectSlashDateOrder(rawDates: string[]): SlashDateOrder {
  let dmyVotes = 0;
  let mdyVotes = 0;

  for (const raw of rawDates) {
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw.trim());
    if (!match) continue;
    const first = Number(match[1]);
    const second = Number(match[2]);

    if (first > 12 && second <= 12) {
      dmyVotes++;
    } else if (second > 12 && first <= 12) {
      mdyVotes++;
    }
  }

  return dmyVotes > mdyVotes ? "DMY" : "MDY";
}

/**
 * Memvalidasi & menormalkan string tanggal ke format ISO `YYYY-MM-DD`
 * agar aman dimasukkan ke kolom `DATE` PostgreSQL.
 */
export function normalizeSaleDate(
  rawValue: string,
  preferredSlashOrder: SlashDateOrder = "MDY"
): string | null {
  const value = rawValue.trim();

  // 1. Format ISO: YYYY-MM-DD atau YYYY/MM/DD
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(value);
  if (isoMatch) {
    return buildIsoDateIfValid(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3])
    );
  }

  // 2. Format simpan ulang Excel: M/D/YYYY atau D/M/YYYY
  const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);

    // Jika salah satu komponen jelas > 12, langsung gunakan urutan yang pasti
    if (first > 12 && second <= 12) {
      return buildIsoDateIfValid(year, second, first);
    }
    if (second > 12 && first <= 12) {
      return buildIsoDateIfValid(year, first, second);
    }

    // Jika keduanya <= 12, gunakan urutan hasil auto-deteksi file
    return preferredSlashOrder === "DMY"
      ? buildIsoDateIfValid(year, second, first)
      : buildIsoDateIfValid(year, first, second);
  }

  return null;
}

export function parseSalesCsv(rawText: string): CsvParseResult {
  // Hapus UTF-8 BOM jika file diekspor dari Excel
  const cleaned = rawText.replace(/^\uFEFF/, "");
  const rawLines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines.length < 2) {
    return {
      rows: [],
      errors: [
        "File CSV kosong atau hanya berisi header. Tambahkan minimal 1 baris data penjualan.",
      ],
    };
  }

  // Deteksi pemisah kolom: koma (,) atau titik koma (;)
  const headerLine = rawLines[0];
  const delimiter =
    headerLine.includes(";") && !headerLine.includes(",") ? ";" : ",";

  const headers = splitCsvLine(headerLine, delimiter).map((h) =>
    h.toLowerCase().trim()
  );

  const skuIdx = headers.indexOf("sku");
  const dateIdx = headers.indexOf("sale_date");
  const qtyIdx = headers.indexOf("qty_sold");
  const revenueIdx = headers.indexOf("revenue");

  const missingHeaders: string[] = [];
  if (skuIdx === -1) missingHeaders.push("sku");
  if (dateIdx === -1) missingHeaders.push("sale_date");
  if (qtyIdx === -1) missingHeaders.push("qty_sold");

  if (missingHeaders.length > 0) {
    return {
      rows: [],
      errors: [
        `Header wajib tidak ditemukan: ${missingHeaders.join(", ")}. Format header yang benar: sku,sale_date,qty_sold (kolom revenue opsional).`,
      ],
    };
  }

  // Parse semua kolom dulu agar bisa mendeteksi format tanggal Excel per file
  const parsedLines = rawLines.slice(1).map((line, index) => ({
    lineNumber: index + 2,
    cols: splitCsvLine(line, delimiter),
  }));

  const slashOrder = detectSlashDateOrder(
    parsedLines.map((entry) => entry.cols[dateIdx] ?? "")
  );

  const rows: ParsedSaleCsvRow[] = [];
  const errors: string[] = [];

  for (const { lineNumber, cols } of parsedLines) {
    const sku = (cols[skuIdx] ?? "").trim().toUpperCase();
    const rawSaleDate = (cols[dateIdx] ?? "").trim();
    const rawQty = (cols[qtyIdx] ?? "").trim();
    const rawRevenue =
      revenueIdx !== -1 ? (cols[revenueIdx] ?? "").trim() : "";

    if (!sku) {
      errors.push(`Baris ${lineNumber}: kode SKU kosong.`);
      continue;
    }

    const normalizedDate = normalizeSaleDate(rawSaleDate, slashOrder);
    if (!normalizedDate) {
      errors.push(
        `Baris ${lineNumber}: tanggal "${rawSaleDate}" tidak valid (gunakan YYYY-MM-DD atau format Excel M/D/YYYY, contoh: 2026-12-30 atau 12/30/2026).`
      );
      continue;
    }

    const qtySold = Number(rawQty);
    if (rawQty === "" || !Number.isInteger(qtySold) || qtySold < 0) {
      errors.push(
        `Baris ${lineNumber}: qty_sold "${rawQty}" harus berupa bilangan bulat minimal 0.`
      );
      continue;
    }

    let revenue: number | null = null;
    if (rawRevenue !== "") {
      const parsedRev = Number(rawRevenue);
      if (!Number.isFinite(parsedRev) || parsedRev < 0) {
        errors.push(
          `Baris ${lineNumber}: revenue "${rawRevenue}" harus berupa angka minimal 0.`
        );
        continue;
      }
      revenue = Math.round(parsedRev * 100) / 100;
    }

    rows.push({
      lineNumber,
      sku,
      sale_date: normalizedDate,
      qty_sold: qtySold,
      revenue,
    });
  }

  return { rows, errors };
}

/**
 * Membuat isi file contoh CSV siap uji berdasarkan daftar SKU aktif di database.
 */
export function buildSampleSalesCsv(skus: string[]): string {
  const sampleSkus =
    skus.length >= 3
      ? skus.slice(0, 3)
      : ["SKU-VS-001", "SKU-CF-001", "SKU-CP-001"];

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const fmt = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const todayStr = fmt(today);
  const yesterdayStr = fmt(yesterday);

  const lines = [
    "sku,sale_date,qty_sold",
    `${sampleSkus[0]},${yesterdayStr},26`,
    `${sampleSkus[1]},${yesterdayStr},38`,
    `${sampleSkus[2]},${yesterdayStr},20`,
    `${sampleSkus[0]},${todayStr},30`,
    `${sampleSkus[1]},${todayStr},42`,
    `${sampleSkus[2]},${todayStr},22`,
  ];

  return lines.join("\n");
}
