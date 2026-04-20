var SHEET_ID = '1IluQYXeCSYwSmaL4ZtZrkHdsqssf7s7i7KUmqFpKiIQ';

var USERS = {
  '3651': {name: 'Thu', display: 'ตู (Thu)'},
  '3652': {name: 'Min', display: 'มิน (Min)'},
  '3653': {name: 'Soe', display: 'โซ (Soe)'},
  '3654': {name: 'Ju',  display: 'จู (Ju)'},
  '3655': {name: 'Arun', display: 'อรุน (Arun)'},
  '3656': {name: 'Bas', display: 'บาส (Bas)'},
  '3657': {name: 'New', display: 'นิว (New)'},
  '3658': {name: 'To',  display: 'ต่อ (To)'}
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('FK365 Daily')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function ss() { return SpreadsheetApp.openById(SHEET_ID); }

function today() {
  return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy');
}

function getSheet(name, headers) {
  var spreadsheet = ss();
  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
    if (headers) sheet.appendRow(headers);
  }
  return sheet;
}

function verifyPin(pin) {
  var user = USERS[String(pin)];
  if (user) return {ok: true, name: user.name, display: user.display};
  return {ok: false};
}

function getUserList() {
  return Object.values(USERS).map(function(u) { return u.name; });
}

function saveBudget(data) {
  var sheet = getSheet('budget', ['date','type','person','amount','notes']);
  var rows = sheet.getDataRange().getValues();
  var toDelete = [];
  for (var i = rows.length - 1; i >= 1; i--) {
    if (rows[i][0] === today()) toDelete.push(i + 1);
  }
  toDelete.forEach(function(r) { sheet.deleteRow(r); });

  var totalAlloc = 0;
  data.allocations.forEach(function(a) { totalAlloc += Number(a.amount); });
  var holderAmount = Number(data.totalBudget) - totalAlloc;

  sheet.appendRow([today(), 'holder', data.holder, holderAmount, data.notes || '']);
  data.allocations.forEach(function(a) {
    sheet.appendRow([today(), 'allocation', a.person, Number(a.amount), '']);
  });
  return {ok: true};
}

function getBudget() {
  var sheet = getSheet('budget', ['date','type','person','amount','notes']);
  var rows = sheet.getDataRange().getValues();
  var result = {holder: null, allocations: [], totalBudget: 0};
  var t = today();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] !== t) continue;
    if (rows[i][1] === 'holder') {
      result.holder = rows[i][2];
      result.holderAmount = Number(rows[i][3]);
      result.notes = rows[i][4];
    } else {
      result.allocations.push({person: rows[i][2], amount: Number(rows[i][3])});
    }
  }
  if (result.holder) {
    var sum = result.allocations.reduce(function(s, a) { return s + a.amount; }, 0);
    result.totalBudget = result.holderAmount + sum;
  }
  return result;
}

function savePhoto(base64, filename) {
  try {
    var folder;
    var folders = DriveApp.getFoldersByName('FK365_Bills');
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = DriveApp.createFolder('FK365_Bills');
    }
    var blob = Utilities.newBlob(Utilities.base64Decode(base64), 'image/jpeg', filename);
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return {ok: true, url: 'https://drive.google.com/uc?id=' + file.getId()};
  } catch(e) {
    return {ok: false, error: e.message};
  }
}

function savePurchase(data) {
  var sheet = getSheet('purchases', ['date','buyer','item_code','item_th','item_my','qty','unit','price','total','payment','photo_url','notes','timestamp']);
  sheet.appendRow([
    today(),
    data.buyer,
    data.item_code || '',
    data.item_th || data.item,
    data.item_my || '',
    Number(data.qty),
    data.unit || '',
    Number(data.price),
    Number(data.total),
    data.payment || 'cash',
    data.photo_url || '',
    data.notes || '',
    new Date().toISOString()
  ]);
  return {ok: true};
}

function getPurchases() {
  var sheet = getSheet('purchases', ['date','buyer','item_code','item_th','item_my','qty','unit','price','total','payment','photo_url','notes','timestamp']);
  var rows = sheet.getDataRange().getValues();
  var t = today();
  var result = [];
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] !== t) continue;
    result.push({
      rowIndex: i + 1,
      buyer: rows[i][1],
      item_code: rows[i][2],
      item_th: rows[i][3],
      item_my: rows[i][4],
      qty: rows[i][5],
      unit: rows[i][6],
      price: rows[i][7],
      total: rows[i][8],
      payment: rows[i][9],
      photo_url: rows[i][10],
      notes: rows[i][11]
    });
  }
  return result;
}

function deletePurchase(rowIndex) {
  var sheet = getSheet('purchases', []);
  sheet.deleteRow(rowIndex);
  return {ok: true};
}

function updatePurchase(data) {
  var sheet = getSheet('purchases', []);
  var row = data.rowIndex;
  sheet.getRange(row, 2).setValue(data.buyer);
  sheet.getRange(row, 3).setValue(data.item_code || '');
  sheet.getRange(row, 4).setValue(data.item_th || data.item);
  sheet.getRange(row, 5).setValue(data.item_my || '');
  sheet.getRange(row, 6).setValue(Number(data.qty));
  sheet.getRange(row, 7).setValue(data.unit || '');
  sheet.getRange(row, 8).setValue(Number(data.price));
  sheet.getRange(row, 9).setValue(Number(data.total));
  sheet.getRange(row, 10).setValue(data.payment || 'cash');
  sheet.getRange(row, 12).setValue(data.notes || '');
  return {ok: true};
}

function saveStock(data) {
  var sheet = getSheet('stocks', ['date','item','unit','carry_over','bought','ordered','remaining','notes']);
  sheet.appendRow([
    today(),
    data.item,
    data.unit || '',
    Number(data.carry_over || 0),
    Number(data.bought || 0),
    Number(data.ordered || 0),
    Number(data.remaining || 0),
    data.notes || ''
  ]);
  return {ok: true};
}

function getStocks() {
  var sheet = getSheet('stocks', ['date','item','unit','carry_over','bought','ordered','remaining','notes']);
  var rows = sheet.getDataRange().getValues();
  var t = today();
  var result = [];
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] !== t) continue;
    result.push({
      rowIndex: i + 1,
      item: rows[i][1],
      unit: rows[i][2],
      carry_over: rows[i][3],
      bought: rows[i][4],
      ordered: rows[i][5],
      remaining: rows[i][6],
      notes: rows[i][7]
    });
  }
  return result;
}

function deleteStock(rowIndex) {
  var sheet = getSheet('stocks', []);
  sheet.deleteRow(rowIndex);
  return {ok: true};
}

function getSummary() {
  var budget = getBudget();
  var purchases = getPurchases();
  var stocks = getStocks();

  var spentMap = {};
  var totalSpent = 0;
  purchases.forEach(function(p) {
    if (!spentMap[p.buyer]) spentMap[p.buyer] = 0;
    spentMap[p.buyer] += Number(p.total);
    totalSpent += Number(p.total);
  });

  var allPersons = {};
  if (budget.holder) {
    allPersons[budget.holder] = {
      person: budget.holder,
      allocated: budget.holderAmount,
      spent: spentMap[budget.holder] || 0
    };
  }
  budget.allocations.forEach(function(a) {
    if (!allPersons[a.person]) allPersons[a.person] = {person: a.person, allocated: 0, spent: 0};
    allPersons[a.person].allocated = a.amount;
    allPersons[a.person].spent = spentMap[a.person] || 0;
  });

  return {
    budget: budget,
    persons: Object.values(allPersons),
    purchases: purchases,
    stocks: stocks,
    totalSpent: totalSpent
  };
}
