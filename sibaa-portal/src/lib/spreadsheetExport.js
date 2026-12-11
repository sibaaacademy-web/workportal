function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Mengunduh file CSV dengan UTF-8 BOM agar kolom & karakter Indonesia langsung rapi di Excel / Google Sheets.
 */
export function downloadCsvSpreadsheet({ filename, headers, rows }) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  const csvContent = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Mengunduh file Spreadsheet Excel (.xls - XML Spreadsheet 2003) dengan styling header,
 * format angka/rupiah, dan dukungan multi-sheet.
 * sheets: Array<{ name: string, title?: string, subtitle?: string, headers: string[], rows: Array<Array<string|number>>, currencyCols?: number[], totalRow?: Array<string|number> }>
 */
export function downloadExcelSpreadsheet({ filename, sheets }) {
  const worksheetsXml = sheets
    .map((sheet) => {
      const safeName = escapeXml(String(sheet.name || "Sheet").slice(0, 31));
      const currencySet = new Set(sheet.currencyCols || []);
      const colCount = sheet.headers.length;

      const colsXml = sheet.headers
        .map((h, idx) => {
          const maxLen = Math.max(
            String(h || "").length,
            ...sheet.rows.map((r) => String(r[idx] ?? "").length),
            sheet.totalRow ? String(sheet.totalRow[idx] ?? "").length : 0
          );
          const width = Math.min(42, Math.max(13, maxLen + 4));
          return `<Column ss:AutoFitWidth="0" ss:Width="${width * 6.2}"/>`;
        })
        .join("");

      let titleRowsXml = "";
      if (sheet.title) {
        titleRowsXml += `<Row ss:Height="24"><Cell ss:MergeAcross="${Math.max(
          0,
          colCount - 1
        )}" ss:StyleID="TitleStyle"><Data ss:Type="String">${escapeXml(
          sheet.title
        )}</Data></Cell></Row>`;
      }
      if (sheet.subtitle) {
        titleRowsXml += `<Row ss:Height="18"><Cell ss:MergeAcross="${Math.max(
          0,
          colCount - 1
        )}" ss:StyleID="SubtitleStyle"><Data ss:Type="String">${escapeXml(
          sheet.subtitle
        )}</Data></Cell></Row><Row ss:Height="8"/>`;
      }

      const headerRowXml = `<Row ss:Height="24">${sheet.headers
        .map(
          (h) =>
            `<Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">${escapeXml(
              h
            )}</Data></Cell>`
        )
        .join("")}</Row>`;

      const dataRowsXml = sheet.rows
        .map((row, rIdx) => {
          const baseStyle = rIdx % 2 === 1 ? "AltCellStyle" : "CellStyle";
          const currStyle = rIdx % 2 === 1 ? "AltCurrencyStyle" : "CurrencyStyle";
          const cells = row
            .map((val, cIdx) => {
              const isNum = typeof val === "number" && !Number.isNaN(val);
              if (isNum) {
                const styleId = currencySet.has(cIdx) ? currStyle : baseStyle;
                return `<Cell ss:StyleID="${styleId}"><Data ss:Type="Number">${val}</Data></Cell>`;
              }
              return `<Cell ss:StyleID="${baseStyle}"><Data ss:Type="String">${escapeXml(
                val
              )}</Data></Cell>`;
            })
            .join("");
          return `<Row ss:Height="20">${cells}</Row>`;
        })
        .join("");

      let totalRowXml = "";
      if (sheet.totalRow && sheet.totalRow.length > 0) {
        totalRowXml = `<Row ss:Height="23">${sheet.totalRow
          .map((val, cIdx) => {
            const isNum = typeof val === "number" && !Number.isNaN(val);
            if (isNum) {
              const styleId = currencySet.has(cIdx)
                ? "TotalCurrencyStyle"
                : "TotalCellStyle";
              return `<Cell ss:StyleID="${styleId}"><Data ss:Type="Number">${val}</Data></Cell>`;
            }
            return `<Cell ss:StyleID="TotalCellStyle"><Data ss:Type="String">${escapeXml(
              val
            )}</Data></Cell>`;
          })
          .join("")}</Row>`;
      }

      return `<Worksheet ss:Name="${safeName}">
        <Table>
          ${colsXml}
          ${titleRowsXml}
          ${headerRowXml}
          ${dataRowsXml}
          ${totalRowXml}
        </Table>
      </Worksheet>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#1E293B"/>
    </Style>
    <Style ss:ID="TitleStyle">
      <Font ss:FontName="Calibri" ss:Size="13" ss:Bold="1" ss:Color="#1E293B"/>
    </Style>
    <Style ss:ID="SubtitleStyle">
      <Font ss:FontName="Calibri" ss:Size="10" ss:Italic="1" ss:Color="#475569"/>
    </Style>
    <Style ss:ID="HeaderStyle">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#5B8758" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#CBD5E1"/>
      </Borders>
    </Style>
    <Style ss:ID="CellStyle">
      <Alignment ss:Vertical="Center" ss:WrapText="1"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
    <Style ss:ID="AltCellStyle">
      <Alignment ss:Vertical="Center" ss:WrapText="1"/>
      <Interior ss:Color="#F8FAF8" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
    <Style ss:ID="CurrencyStyle">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <NumberFormat ss:Format="&quot;Rp &quot;#,##0"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
    <Style ss:ID="AltCurrencyStyle">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <Interior ss:Color="#F8FAF8" ss:Pattern="Solid"/>
      <NumberFormat ss:Format="&quot;Rp &quot;#,##0"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
    <Style ss:ID="TotalCellStyle">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#1E293B"/>
      <Interior ss:Color="#E2EFE1" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#73A270"/>
        <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="2" ss:Color="#73A270"/>
      </Borders>
    </Style>
    <Style ss:ID="TotalCurrencyStyle">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#1E293B"/>
      <Interior ss:Color="#E2EFE1" ss:Pattern="Solid"/>
      <NumberFormat ss:Format="&quot;Rp &quot;#,##0"/>
      <Borders>
        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#73A270"/>
        <Border ss:Position="Bottom" ss:LineStyle="Double" ss:Weight="2" ss:Color="#73A270"/>
      </Borders>
    </Style>
  </Styles>
  ${worksheetsXml}
</Workbook>`;

  const blob = new Blob([xml], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".xls") ? filename : `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
