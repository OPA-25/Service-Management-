package com.servicemanagement.common;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Map;

@Service
public class ExportService {

    public ResponseEntity<byte[]> toExcel(String filename, String sheetName, List<String> headers, List<List<Object>> rows) {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet(sheetName != null ? sheetName : "Data");

            org.apache.poi.ss.usermodel.Font headerFont = wb.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            CellStyle headerStyle = wb.createCellStyle();
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            Row headerRow = sheet.createRow(0);
            for (int c = 0; c < headers.size(); c++) {
                Cell cell = headerRow.createCell(c);
                cell.setCellValue(headers.get(c));
                cell.setCellStyle(headerStyle);
            }

            for (int r = 0; r < rows.size(); r++) {
                Row row = sheet.createRow(r + 1);
                List<Object> vals = rows.get(r);
                for (int c = 0; c < headers.size(); c++) {
                    Object v = c < vals.size() ? vals.get(c) : "";
                    Cell cell = row.createCell(c);
                    if (v instanceof Number num) {
                        cell.setCellValue(num.doubleValue());
                    } else {
                        cell.setCellValue(v != null ? String.valueOf(v) : "");
                    }
                }
            }

            for (int c = 0; c < headers.size(); c++) {
                sheet.autoSizeColumn(c);
            }

            wb.write(out);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(out.toByteArray());
        } catch (Exception e) {
            throw ApiException.badRequest("Excel export failed: " + e.getMessage());
        }
    }

    public ResponseEntity<byte[]> toExcelFromMaps(String filename, String sheetName, List<String> headers, List<String> keys, List<Map<String, Object>> data) {
        List<List<Object>> rows = data.stream()
                .map(m -> keys.stream().map(k -> m.getOrDefault(k, "")).toList())
                .toList();
        return toExcel(filename, sheetName, headers, rows);
    }

    public ResponseEntity<byte[]> toBillPdf(String filename, String companyName, String title,
                                            Map<String, String> meta, List<String> itemHeaders,
                                            List<List<String>> itemRows, Map<String, String> totals) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(23, 59, 112));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, Color.DARK_GRAY);
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.BLACK);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);
            Font headCellFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);

            Paragraph pCompany = new Paragraph(companyName != null ? companyName : "Service Management System", titleFont);
            doc.add(pCompany);
            Paragraph pTitle = new Paragraph(title, subFont);
            pTitle.setSpacingAfter(10f);
            doc.add(pTitle);

            if (meta != null && !meta.isEmpty()) {
                PdfPTable metaTbl = new PdfPTable(2);
                metaTbl.setWidthPercentage(100);
                metaTbl.setSpacingAfter(12f);
                for (Map.Entry<String, String> e : meta.entrySet()) {
                    PdfPCell c1 = new PdfPCell(new Phrase(e.getKey(), boldFont));
                    c1.setBackgroundColor(new Color(241, 245, 249));
                    c1.setPadding(5f);
                    PdfPCell c2 = new PdfPCell(new Phrase(e.getValue() != null ? e.getValue() : "-", bodyFont));
                    c2.setPadding(5f);
                    metaTbl.addCell(c1);
                    metaTbl.addCell(c2);
                }
                doc.add(metaTbl);
            }

            PdfPTable tbl = new PdfPTable(itemHeaders.size());
            tbl.setWidthPercentage(100);
            tbl.setSpacingAfter(12f);
            for (String h : itemHeaders) {
                PdfPCell hc = new PdfPCell(new Phrase(h, headCellFont));
                hc.setBackgroundColor(new Color(23, 59, 112));
                hc.setPadding(6f);
                tbl.addCell(hc);
            }
            for (List<String> row : itemRows) {
                for (String val : row) {
                    PdfPCell dc = new PdfPCell(new Phrase(val != null ? val : "", bodyFont));
                    dc.setPadding(5f);
                    tbl.addCell(dc);
                }
            }
            doc.add(tbl);

            if (totals != null && !totals.isEmpty()) {
                PdfPTable totTbl = new PdfPTable(2);
                totTbl.setWidthPercentage(45);
                totTbl.setHorizontalAlignment(Element.ALIGN_RIGHT);
                for (Map.Entry<String, String> e : totals.entrySet()) {
                    PdfPCell c1 = new PdfPCell(new Phrase(e.getKey(), boldFont));
                    c1.setPadding(5f);
                    PdfPCell c2 = new PdfPCell(new Phrase(e.getValue(), boldFont));
                    c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
                    c2.setPadding(5f);
                    totTbl.addCell(c1);
                    totTbl.addCell(c2);
                }
                doc.add(totTbl);
            }

            doc.close();
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(out.toByteArray());
        } catch (Exception e) {
            throw ApiException.badRequest("PDF generation failed: " + e.getMessage());
        }
    }
}
