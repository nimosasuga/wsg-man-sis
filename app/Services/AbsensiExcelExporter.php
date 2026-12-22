<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Conditional;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AbsensiExcelExporter
{
    private const DAYS_ID = [
        0 => 'Minggu',
        1 => 'Senin',
        2 => 'Selasa',
        3 => 'Rabu',
        4 => 'Kamis',
        5 => 'Jumat',
        6 => 'Sabtu',
    ];

    private const DAYS_EN = [
        0 => 'Sunday',
        1 => 'Monday',
        2 => 'Tuesday',
        3 => 'Wednesday',
        4 => 'Thursday',
        5 => 'Friday',
        6 => 'Saturday',
    ];

    private const HEADERS_ID = [
        'No',
        'Tanggal',
        'Hari',
        'Nama Karyawan',
        'Jabatan',
        'Divisi / Proyek',
        'Area Kerja',
        'Nomor SI',
        'Email',
        'Jam Masuk',
        'Jam Pulang',
        'Total Jam Kerja',
        'Jam Lembur',
        'Keterangan Lembur',
        'Tarif Lembur',
        'Total Biaya Lembur',
        'Status Approval Lembur',
        'Status Kehadiran',
        'Catatan',
    ];

    private const HEADERS_EN = [
        'No',
        'Date',
        'Day',
        'Employee Name',
        'Position',
        'Division / Project',
        'Work Area',
        'SI Number',
        'Email',
        'Clock In',
        'Clock Out',
        'Total Work Hours',
        'Overtime Hours',
        'Overtime Label',
        'Overtime Rate',
        'Total Overtime Pay',
        'Overtime Approval Status',
        'Attendance Status',
        'Notes',
    ];

    /**
     * @var array<string, float>
     */
    private const COLUMN_WIDTHS = [
        'A' => 6,
        'B' => 13,
        'C' => 11,
        'D' => 26,
        'E' => 16,
        'F' => 18,
        'G' => 16,
        'H' => 15,
        'I' => 26,
        'J' => 11,
        'K' => 11,
        'L' => 14,
        'M' => 13,
        'N' => 18,
        'O' => 15,
        'P' => 18,
        'Q' => 21,
        'R' => 22,
        'S' => 30,
    ];

    public function buildSpreadsheet(
        Collection $rows,
        string $lang,
        string $periodLabel,
        ?string $filterSummary = null,
    ): Spreadsheet {
        $isEn = $lang === 'en';
        $headers = $isEn ? self::HEADERS_EN : self::HEADERS_ID;
        $lastCol = Coordinate::stringFromColumnIndex(count($headers));

        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle($isEn ? 'Attendance Report' : 'Laporan Absensi');

        $exportedAt = Carbon::now('Asia/Jakarta')->format('d/m/Y H:i').' WIB';
        $title = $isEn ? 'Employee Attendance Report' : 'Laporan Absensi Karyawan';
        $subtitle = ($isEn ? 'Period: ' : 'Periode: ').$periodLabel
            .'   |   '.($isEn ? 'Total Records: ' : 'Total Data: ').number_format($rows->count(), 0, ',', '.')
            .'   |   '.($isEn ? 'Exported: ' : 'Diekspor: ').$exportedAt;

        if ($filterSummary) {
            $subtitle .= '   |   '.($isEn ? 'Filters: ' : 'Filter: ').$filterSummary;
        }

        // Row 1: Title banner
        $sheet->mergeCells("A1:{$lastCol}1");
        $sheet->setCellValue('A1', $title);
        $sheet->getStyle("A1:{$lastCol}1")->applyFromArray([
            'font' => ['bold' => true, 'size' => 15, 'color' => ['rgb' => 'FFFFFF'], 'name' => 'Calibri'],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '312E81']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_LEFT, 'vertical' => Alignment::VERTICAL_CENTER, 'indent' => 1],
        ]);
        $sheet->getRowDimension(1)->setRowHeight(34);

        // Row 2: Subtitle metadata
        $sheet->mergeCells("A2:{$lastCol}2");
        $sheet->setCellValue('A2', $subtitle);
        $sheet->getStyle("A2:{$lastCol}2")->applyFromArray([
            'font' => ['italic' => true, 'size' => 9.5, 'color' => ['rgb' => '475569'], 'name' => 'Calibri'],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EEF2FF']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_LEFT, 'vertical' => Alignment::VERTICAL_CENTER, 'indent' => 1],
        ]);
        $sheet->getRowDimension(2)->setRowHeight(20);

        // Row 3: Spacer
        $sheet->getRowDimension(3)->setRowHeight(8);

        // Row 4: Table headers
        $headerRow = 4;
        $sheet->fromArray($headers, null, "A{$headerRow}");
        $sheet->getStyle("A{$headerRow}:{$lastCol}{$headerRow}")->applyFromArray([
            'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => 'FFFFFF'], 'name' => 'Calibri'],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '4F46E5']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER, 'wrapText' => true],
            'borders' => [
                'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => '3730A3']],
            ],
        ]);
        $sheet->getRowDimension($headerRow)->setRowHeight(28);

        // Data rows
        $startDataRow = $headerRow + 1;
        $tableData = [];
        $index = 1;

        foreach ($rows as $row) {
            $dateRaw = substr((string) ($row->tanggal ?? ''), 0, 10);
            $parsedDate = $this->parseDate($dateRaw);
            $dayLabel = $parsedDate
                ? ($isEn ? self::DAYS_EN[$parsedDate->dayOfWeek] : self::DAYS_ID[$parsedDate->dayOfWeek])
                : '-';
            $dateFormatted = $parsedDate ? $parsedDate->format('d/m/Y') : ($dateRaw ?: '-');

            $approvalRaw = $row->approval_ovt ?? null;
            $hasApproval = $approvalRaw !== null && trim((string) $approvalRaw) !== '';
            $approvalLabel = $hasApproval
                ? ($isEn
                    ? 'Approved ('.(float) $approvalRaw.' Hrs)'
                    : 'Approved ('.(float) $approvalRaw.' Jam)')
                : ($isEn ? 'Pending Approval' : 'Belum Approval');

            $tarifOvt = $this->parseNumber($row->tarif_ovt ?? null);
            $totalOvt = $this->parseNumber($row->total_ovt ?? null);
            $statusLabel = strtoupper(trim((string) ($row->status ?? ''))) ?: '-';

            $tableData[] = [
                $index++,
                $dateFormatted,
                $dayLabel,
                $this->cleanText($row->nama ?? null),
                $this->cleanText($row->jabatan ?? null),
                $this->cleanText($row->project ?? null),
                $this->cleanText($row->area ?? null),
                $this->cleanText($row->nomer_si ?? null),
                $this->cleanText($row->email ?? null),
                $this->formatTime($row->waktu_masuk ?? null),
                $this->formatTime($row->waktu_pulang ?? null),
                $this->formatDuration($row->total_waktu_kerja ?? null),
                $this->formatOvt($row->jam_overtime ?? null, $isEn),
                $this->cleanText($row->lembur ?? null),
                $tarifOvt,
                $totalOvt,
                $approvalLabel,
                $statusLabel,
                $this->cleanText($row->keterangan ?? null),
            ];
        }

        if ($tableData !== []) {
            $sheet->fromArray($tableData, null, "A{$startDataRow}", true);
        }

        $lastDataRow = $tableData !== [] ? $startDataRow + count($tableData) - 1 : $startDataRow;

        if ($tableData === []) {
            $sheet->mergeCells("A{$startDataRow}:{$lastCol}{$startDataRow}");
            $sheet->setCellValue(
                "A{$startDataRow}",
                $isEn ? 'No attendance records found for the selected filter.' : 'Tidak ada data absensi untuk filter yang dipilih.'
            );
            $sheet->getStyle("A{$startDataRow}")->applyFromArray([
                'font' => ['italic' => true, 'color' => ['rgb' => '64748B']],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
            ]);
            $sheet->getRowDimension($startDataRow)->setRowHeight(24);
        }

        // Table borders & base font (applied by range for speed on large exports)
        $sheet->getStyle("A{$startDataRow}:{$lastCol}{$lastDataRow}")->applyFromArray([
            'font' => ['size' => 10, 'color' => ['rgb' => '1E293B'], 'name' => 'Calibri'],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
            'borders' => [
                'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'CBD5E1']],
            ],
        ]);

        // Column alignments & number formats
        $sheet->getStyle("A{$startDataRow}:A{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $sheet->getStyle("B{$startDataRow}:C{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $sheet->getStyle("J{$startDataRow}:M{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $sheet->getStyle("Q{$startDataRow}:R{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $sheet->getStyle("O{$startDataRow}:P{$lastDataRow}")->getNumberFormat()->setFormatCode('"Rp "#,##0');
        $sheet->getStyle("S{$startDataRow}:S{$lastDataRow}")->getAlignment()->setWrapText(true);

        // Zebra striping via conditional formatting (fast even for 23k+ rows)
        if ($tableData !== []) {
            $zebra = new Conditional;
            $zebra->setConditionType(Conditional::CONDITION_EXPRESSION);
            $zebra->addCondition('MOD(ROW(),2)=0');
            $zebra->getStyle()->getFill()
                ->setFillType(Fill::FILL_SOLID)
                ->getStartColor()->setARGB('FFF8FAFC');

            $sheet->getStyle("A{$startDataRow}:{$lastCol}{$lastDataRow}")
                ->setConditionalStyles([$zebra]);

            // Status soft highlight rules on column R
            $sheet->getStyle("R{$startDataRow}:R{$lastDataRow}")
                ->setConditionalStyles($this->statusConditionalStyles());
        }

        // Summary row
        $summaryRow = $lastDataRow + 1;
        $sheet->mergeCells("A{$summaryRow}:O{$summaryRow}");
        $sheet->setCellValue(
            "A{$summaryRow}",
            ($isEn ? 'TOTAL OVERTIME PAY (' : 'TOTAL BIAYA LEMBUR (')
                .number_format($rows->count(), 0, ',', '.')
                .($isEn ? ' records)' : ' log)')
        );
        $sheet->setCellValue("P{$summaryRow}", $tableData !== [] ? "=SUM(P{$startDataRow}:P{$lastDataRow})" : 0);
        $sheet->mergeCells("Q{$summaryRow}:{$lastCol}{$summaryRow}");
        $sheet->getStyle("A{$summaryRow}:{$lastCol}{$summaryRow}")->applyFromArray([
            'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => '1E1B4B'], 'name' => 'Calibri'],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EEF2FF']],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
            'borders' => [
                'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'A5B4FC']],
                'top' => ['borderStyle' => Border::BORDER_MEDIUM, 'color' => ['rgb' => '4F46E5']],
            ],
        ]);
        $sheet->getStyle("A{$summaryRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
        $sheet->getStyle("P{$summaryRow}")->getNumberFormat()->setFormatCode('"Rp "#,##0');
        $sheet->getRowDimension($summaryRow)->setRowHeight(24);

        // Column widths
        foreach (self::COLUMN_WIDTHS as $column => $width) {
            $sheet->getColumnDimension($column)->setWidth($width);
        }

        // Freeze header & AutoFilter
        $sheet->freezePane("A{$startDataRow}");
        $sheet->setAutoFilter("A{$headerRow}:{$lastCol}{$lastDataRow}");

        // Print setup
        $sheet->getPageSetup()
            ->setOrientation(PageSetup::ORIENTATION_LANDSCAPE)
            ->setPaperSize(PageSetup::PAPERSIZE_A4)
            ->setFitToWidth(1)
            ->setFitToHeight(0)
            ->setRowsToRepeatAtTopByStartAndEnd(1, $headerRow);
        $sheet->getPageMargins()
            ->setTop(0.4)
            ->setRight(0.3)
            ->setLeft(0.3)
            ->setBottom(0.4);

        $spreadsheet->setActiveSheetIndex(0);

        return $spreadsheet;
    }

    public function download(
        Collection $rows,
        string $lang,
        string $periodLabel,
        string $filenameSlug,
        ?string $filterSummary = null,
    ): StreamedResponse {
        @set_time_limit(120);

        $spreadsheet = $this->buildSpreadsheet($rows, $lang, $periodLabel, $filterSummary);
        $prefix = $lang === 'en' ? 'Employee-Attendance-Report' : 'Laporan-Absensi-Karyawan';
        $timestamp = Carbon::now('Asia/Jakarta')->format('Ymd-Hi');
        $filename = "{$prefix}-{$filenameSlug}-{$timestamp}.xlsx";

        return response()->streamDownload(function () use ($spreadsheet) {
            $writer = new Xlsx($spreadsheet);
            $writer->setPreCalculateFormulas(false);
            $writer->save('php://output');
            $spreadsheet->disconnectWorksheets();
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'X-Accel-Buffering' => 'no',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * @return list<Conditional>
     */
    private function statusConditionalStyles(): array
    {
        $map = [
            'MASUK' => ['ECFDF5', '047857'],
            'BERANGKAT LUAR KOTA' => ['F0F9FF', '0369A1'],
            'PULANG DARI LUAR KOTA' => ['EEF2FF', '4338CA'],
            'IZIN' => ['FFFBEB', '92400E'],
            'SAKIT' => ['FFF1F2', 'BE123C'],
        ];

        $conditionals = [];
        foreach ($map as $label => [$bgHex, $textHex]) {
            $cond = new Conditional;
            $cond->setConditionType(Conditional::CONDITION_CELLIS);
            $cond->setOperatorType(Conditional::OPERATOR_EQUAL);
            $cond->addCondition("\"{$label}\"");
            $cond->getStyle()->applyFromArray([
                'font' => ['bold' => true, 'color' => ['rgb' => $textHex]],
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => $bgHex]],
            ]);
            $conditionals[] = $cond;
        }

        return $conditionals;
    }

    private function parseDate(string $value): ?Carbon
    {
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return null;
        }

        return Carbon::createFromFormat('Y-m-d', $value, 'Asia/Jakarta');
    }

    private function cleanText(mixed $value): string
    {
        $text = trim((string) ($value ?? ''));

        return $text !== '' ? $text : '-';
    }

    private function formatTime(mixed $value): string
    {
        $text = trim((string) ($value ?? ''));
        if ($text === '') {
            return '-';
        }
        if (preg_match('/(\d{2}:\d{2})/', $text, $match)) {
            return $match[1];
        }

        return $text;
    }

    private function formatDuration(mixed $value): string
    {
        $text = trim((string) ($value ?? ''));
        if ($text === '') {
            return '-';
        }

        return preg_replace('/\.\d+$/', '', $text) ?: '-';
    }

    private function formatOvt(mixed $value, bool $isEn): string
    {
        $text = trim((string) ($value ?? ''));
        if ($text === '' || $text === '0') {
            return '-';
        }
        if (preg_match('/jam|hrs?/i', $text)) {
            return strtoupper($text);
        }

        return $text.($isEn ? ' Hrs' : ' Jam');
    }

    private function parseNumber(mixed $value): float
    {
        $cleaned = preg_replace('/[^\d.-]/', '', (string) ($value ?? '0'));
        if ($cleaned === null || $cleaned === '' || ! is_numeric($cleaned)) {
            return 0.0;
        }

        return (float) $cleaned;
    }
}
