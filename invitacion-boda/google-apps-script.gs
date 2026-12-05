// Pega este código en Extensiones > Apps Script de tu hoja de Google Sheets
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (hoja.getLastRow() === 0) {
      hoja.appendRow(["Fecha", "Familia / Titular", "Respuesta", "Personas", "Nombres", "Mensaje"]);
      hoja.getRange("H1").setValue("TOTAL ASISTENTES");
      hoja.getRange("H2").setFormula("=SUM(D2:D)");
    }
    const d = JSON.parse(e.postData.contents);
    hoja.appendRow([new Date(), d.familia, d.asistencia, d.cantidad, d.nombres, d.mensaje]);
    return ContentService.createTextOutput("ok");
  } finally {
    lock.releaseLock();
  }
}
