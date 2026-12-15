/* Play English — teacher tracker. Paste into Extensions → Apps Script of a Google Sheet, then Deploy → Web app. */
var HEAD = ['Time', 'Student', 'Event', 'Episode', 'Game', 'Question', 'Answer given', 'Correct?', 'Attempt', 'Score %', 'Stars', 'Mistake'];

function doPost(e) {
  var d = {};
  try { d = JSON.parse(e.postData.contents); } catch (x) { return ContentService.createTextOutput('bad'); }
  var lock = LockService.getScriptLock(); lock.tryLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName('Answers');
    if (!sh) { sh = ss.insertSheet('Answers'); sh.appendRow(HEAD); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold'); setupSummary_(ss); }
    var ok = d.ok === true ? '✔' : (d.ok === false ? '✘' : '');
    sh.appendRow([new Date(), d.name || '', d.type || '', d.unit || '', d.act || '', d.q || '', d.given || '', ok,
      d.attempt || '', d.score == null ? '' : d.score, d.stars == null ? '' : d.stars, d.ok === false ? 1 : 0]);
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}

function doGet() { return ContentService.createTextOutput('Play English tracker is running'); }

function setupSummary_(ss) {
  var st = ss.getSheetByName('Students') || ss.insertSheet('Students', 0);
  st.clear();
  st.getRange('A1').setValue('Students').setFontWeight('bold').setFontSize(14);
  st.getRange('A3').setFormula('=IFERROR(QUERY(Answers!A:L,"select B, count(B), sum(L), max(A) where C=\'answer\' group by B order by max(A) desc label B \'Student\', count(B) \'Answers\', sum(L) \'Mistakes\', max(A) \'Last seen\'",1),"No answers yet")');
  st.getRange('G1').setValue('Hardest questions (most mistakes)').setFontWeight('bold').setFontSize(14);
  st.getRange('G3').setFormula('=IFERROR(QUERY(Answers!A:L,"select D, F, sum(L), count(F) where C=\'answer\' group by D, F order by sum(L) desc limit 20 label D \'Episode\', F \'Question\', sum(L) \'Mistakes\', count(F) \'Answers\'",1),"No answers yet")');
  st.getRange('A3:D3').setFontWeight('bold'); st.getRange('G3:J3').setFontWeight('bold');
  st.setColumnWidth(1, 180); st.setColumnWidth(4, 160); st.setColumnWidth(7, 150); st.setColumnWidth(8, 460);
}

// Optional: run once by hand to create the summary tab before the first student arrives.
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Answers');
  if (!sh) { sh = ss.insertSheet('Answers'); sh.appendRow(HEAD); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold'); }
  setupSummary_(ss);
}
