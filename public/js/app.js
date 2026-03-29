// public/js/app.js - FIXED VERSION

var allMedicines = [];
var allCustomers = [];
var allSuppliers = [];
var cartItems    = [];
var currentPage  = '';

document.addEventListener('DOMContentLoaded', function() {
  document.getElementById('topbarDate').textContent =
    new Date().toLocaleDateString('en-PK', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  navigate('dashboard');
});

async function navigate(page) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach(function(n) {
    n.classList.toggle('active', n.dataset.page === page);
  });
  var titles = {
    'dashboard':'Dashboard','billing':'Naya Bill','medicines':'Medicine Inventory',
    'purchases':'Purchase / Stock In','customers':'Customers','suppliers':'Suppliers',
    'sales':'Sales History','report-daily':'Daily Report','report-monthly':'Monthly Report',
    'report-stock':'Stock Report','report-expired':'Expired Medicines'
  };
  document.getElementById('pageTitle').textContent = titles[page] || page;
  document.getElementById('pageContent').innerHTML = '<div class="loader"><div class="spinner"></div></div>';
  try {
    if      (page==='dashboard')       await pageDashboard();
    else if (page==='billing')         await pageBilling();
    else if (page==='medicines')       await pageMedicines();
    else if (page==='purchases')       await pagePurchases();
    else if (page==='customers')       await pageCustomers();
    else if (page==='suppliers')       await pageSuppliers();
    else if (page==='sales')           await pageSales();
    else if (page==='report-daily')    await pageReportDaily();
    else if (page==='report-monthly')  await pageReportMonthly();
    else if (page==='report-stock')    await pageReportStock();
    else if (page==='report-expired')  await pageReportExpired();
  } catch(err) {
    document.getElementById('pageContent').innerHTML = '<div class="alert alert-danger">❌ '+err.message+'</div>';
    console.error(err);
  }
}

function setContent(h){ document.getElementById('pageContent').innerHTML = h; }
function rs(a){ return 'Rs.'+parseFloat(a||0).toFixed(0); }
function fmtDate(d){ return d ? new Date(d).toLocaleDateString('en-PK') : '-'; }
function fmtDateTime(d){ return d ? new Date(d).toLocaleString('en-PK') : '-'; }

function expiryChip(s){
  if(!s) return '<span class="chip chip-amber">N/A</span>';
  var diff=(new Date(s)-new Date())/86400000;
  if(diff<0)  return '<span class="chip chip-red">🚨 '+s+'</span>';
  if(diff<90) return '<span class="chip chip-amber">⚠️ '+s+'</span>';
  return '<span class="chip chip-green">'+s+'</span>';
}
function stockChip(q,m){
  if(q===0)   return '<span class="chip chip-red">Out of Stock</span>';
  if(q<=m)    return '<span class="chip chip-amber">'+q+' ⚠️</span>';
  return '<span class="chip chip-green">'+q+'</span>';
}
function statCard(icon,label,value,cls,sub){
  return '<div class="stat-card"><div class="stat-label">'+icon+' '+label+'</div><div class="stat-value '+cls+'">'+value+'</div><div class="stat-sub">'+sub+'</div></div>';
}
function miniStat(label,value,cls){
  return '<div><div style="font-size:11px;color:var(--text3);margin-bottom:4px">'+label+'</div><div class="stat-value '+cls+'" style="font-size:20px">'+value+'</div></div>';
}
function filterTableRows(el,tid){
  var q=el.value.toLowerCase();
  document.querySelectorAll('#'+tid+' tbody tr').forEach(function(r){ r.style.display=r.textContent.toLowerCase().includes(q)?'':'none'; });
}

// ─────────────── DASHBOARD ───────────────
async function pageDashboard(){
  var r=await api.reports.dashboard(); var d=r.data;
  var badge=document.getElementById('lowStockBadge');
  if(d.low_stock>0){badge.textContent=d.low_stock;badge.classList.remove('hidden');}else badge.classList.add('hidden');
  var maxW=Math.max.apply(null,d.week_sales.map(function(s){return s.total;}).concat([1]));
  var bars=d.week_sales.map(function(s){return '<div class="bar-chart-bar" style="height:'+Math.max((s.total/maxW)*60,4)+'px" title="'+s.date+': '+rs(s.total)+'"></div>';}).join('');
  var lbls=d.week_sales.map(function(s){return '<div class="bar-chart-label">'+s.date.slice(5)+'</div>';}).join('');
  setContent(
    '<div class="stat-grid">'+
    statCard('🧾','Aaj Ki Sale',rs(d.today_sale.total),'c-teal',d.today_sale.count+' bills')+
    statCard('📈','Maheene Ki Sale',rs(d.month_sale.total),'c-blue','Is maheene')+
    statCard('💊','Total Medicines',d.total_medicines,'c-green','Inventory')+
    statCard('⚠️','Low Stock',d.low_stock,d.low_stock>0?'c-red':'c-green','Refill karo')+
    statCard('📅','Jald Expire',d.expiring_soon,d.expiring_soon>0?'c-amber':'c-green','90 din')+
    statCard('👥',"Customers Baqi",rs(d.pending_balance),d.pending_balance>0?'c-red':'c-green','Lena hai')+
    statCard('🏭','Supplier Ko Dena',rs(d.supplier_balance),d.supplier_balance>0?'c-amber':'c-green','Pending')+
    statCard('🙍','Total Customers',d.total_customers,'c-blue','Registered')+
    '</div>'+
    '<div class="card"><div class="card-header"><div class="card-title">📊 Is Hafte Ki Sale</div></div><div class="card-body">'+
    (d.week_sales.length?'<div class="bar-chart-wrap">'+bars+'</div><div class="bar-chart-labels">'+lbls+'</div>':'<div class="empty-state"><div class="empty-icon">📊</div><div>Koi sale nahi</div></div>')+
    '</div></div>'+
    '<div class="flex gap-2 flex-wrap mt-4">'+
    '<button class="btn btn-primary" onclick="navigate(\'billing\')">🧾 Naya Bill</button>'+
    '<button class="btn btn-secondary" onclick="navigate(\'medicines\')">💊 Inventory</button>'+
    '<button class="btn btn-secondary" onclick="navigate(\'report-daily\')">📅 Aaj Ki Report</button>'+
    '</div>'
  );
}

// ─────────────── BILLING ───────────────
async function pageBilling(){
  var mR=await api.medicines.getAll(); var cR=await api.customers.getAll();
  allMedicines=mR.data||[]; allCustomers=cR.data||[]; cartItems=[];
  var custOpts=allCustomers.map(function(c){return '<option value="'+c.id+'">'+c.name+' ('+c.customer_id+')</option>';}).join('');
  setContent(
    '<div class="billing-layout">'+
    '<div><div class="card mb-3"><div class="card-header"><div class="card-title">🔍 Medicine Search</div></div><div class="card-body">'+
    '<div class="search-box mb-3"><span>💊</span><input type="text" id="medSearchInput" placeholder="Naam ya barcode..." oninput="onMedSearch()" autocomplete="off"></div>'+
    '<div class="med-results-grid" id="medResults"></div></div></div></div>'+
    '<div><div class="card"><div class="card-header"><div class="card-title">🧾 Bill</div></div><div class="card-body">'+
    '<div class="form-group mb-3"><label class="form-label">Registered Customer</label><select class="form-control" id="billCustomerId"><option value="">— Walk-in —</option>'+custOpts+'</select></div>'+
    '<div class="form-group mb-3"><label class="form-label">Walk-in Naam</label><input class="form-control" id="walkInName" placeholder="Optional"></div>'+
    '<div id="cartContainer"><div class="empty-state" style="padding:20px"><div class="empty-icon">🛒</div><div>Medicine add karein</div></div></div>'+
    '<div id="billTotalsWrap" class="hidden">'+
    '<div class="bill-totals">'+
    '<div class="bill-total-row"><span>Subtotal:</span><span class="text-mono" id="bSubtotal">Rs.0</span></div>'+
    '<div class="bill-total-row"><span>Discount:</span><input type="number" id="bDiscount" class="form-control text-mono" style="width:100px;padding:5px 8px;text-align:right" value="0" min="0" oninput="recalcBill()"></div>'+
    '<div class="bill-total-row big"><span>NET TOTAL:</span><span class="text-mono" id="bNet">Rs.0</span></div>'+
    '<div class="bill-total-row"><span>Paid Amount:</span><input type="number" id="bPaid" class="form-control text-mono" style="width:110px;padding:5px 8px;text-align:right" value="0" min="0" oninput="recalcBill()"></div>'+
    '<div class="bill-total-row" style="color:var(--danger);font-weight:700"><span>Balance Due:</span><span class="text-mono" id="bBalance">Rs.0</span></div>'+
    '</div>'+
    '<div class="form-group mt-3"><label class="form-label">Payment</label><select class="form-control" id="paymentMethod"><option value="cash">💵 Cash</option><option value="card">💳 Card</option><option value="bank">🏦 Bank</option><option value="credit">📝 Credit</option></select></div>'+
    '<button class="btn btn-primary btn-full mt-3" onclick="submitBill()">🖨️ Bill Banayein & Print</button>'+
    '</div></div></div></div></div>'
  );
}

function onMedSearch(){
  var q=document.getElementById('medSearchInput').value.trim().toLowerCase();
  var el=document.getElementById('medResults');
  if(!q){el.innerHTML='';return;}
  var res=allMedicines.filter(function(m){return m.name.toLowerCase().includes(q)||(m.barcode||'').includes(q)||(m.generic_name||'').toLowerCase().includes(q);}).slice(0,12);
  el.innerHTML=res.length?res.map(function(m){return '<div class="med-card" onclick="addToCart('+m.id+')"><div class="med-card-name">'+m.name+'</div><div class="med-card-gen">'+(m.generic_name||'')+'</div><div class="med-card-foot"><span class="c-teal font-bold text-mono">'+rs(m.sale_price)+'</span>'+stockChip(m.quantity,m.min_stock)+'</div></div>';}).join(''):'<div style="color:var(--text3);padding:8px">Koi nahi mili</div>';
}

function addToCart(mid){
  var med=allMedicines.find(function(m){return m.id===mid;});
  if(!med||med.quantity===0){toast('Out of stock!','warning');return;}
  var ex=cartItems.find(function(i){return i.medicine_id===mid;});
  if(ex){if(ex.quantity>=med.quantity){toast('Sirf '+med.quantity+' available','warning');return;}ex.quantity++;}
  else cartItems.push({medicine_id:med.id,medicine_name:med.name,unit_price:med.sale_price,quantity:1,max:med.quantity});
  renderCart();
  document.getElementById('medSearchInput').value='';
  document.getElementById('medResults').innerHTML='';
}

function renderCart(){
  var wrap=document.getElementById('cartContainer');
  var tot=document.getElementById('billTotalsWrap');
  if(!cartItems.length){wrap.innerHTML='<div class="empty-state" style="padding:20px"><div class="empty-icon">🛒</div><div>Medicine add karein</div></div>';tot.classList.add('hidden');return;}
  tot.classList.remove('hidden');
  wrap.innerHTML='<div class="bill-items-wrap"><div class="bill-item bill-header"><span>Medicine</span><span>Qty</span><span>Rate</span><span>Total</span><span></span></div>'+
  cartItems.map(function(it,i){return '<div class="bill-item"><span style="font-size:12px">'+it.medicine_name+'</span><input type="number" class="form-control" style="padding:4px;width:60px" value="'+it.quantity+'" min="1" max="'+it.max+'" onchange="updateCartQty('+i+',this.value)"><span class="text-mono">'+rs(it.unit_price)+'</span><span class="text-mono font-bold">'+rs(it.quantity*it.unit_price)+'</span><button class="btn btn-danger btn-sm" onclick="removeCartItem('+i+')">✕</button></div>';}).join('')+'</div>';
  recalcBill();
}
function updateCartQty(i,v){cartItems[i].quantity=Math.min(Math.max(parseInt(v)||1,1),cartItems[i].max);renderCart();}
function removeCartItem(i){cartItems.splice(i,1);renderCart();}
function recalcBill(){
  var sub=cartItems.reduce(function(s,i){return s+i.quantity*i.unit_price;},0);
  var disc=parseFloat((document.getElementById('bDiscount')||{}).value)||0;
  var net=Math.max(0,sub-disc);
  var paid=parseFloat((document.getElementById('bPaid')||{}).value)||0;
  if(document.getElementById('bSubtotal'))document.getElementById('bSubtotal').textContent=rs(sub);
  if(document.getElementById('bNet'))document.getElementById('bNet').textContent=rs(net);
  if(document.getElementById('bBalance'))document.getElementById('bBalance').textContent=rs(Math.max(0,net-paid));
}
async function submitBill(){
  if(!cartItems.length){toast('Cart khali hai!','warning');return;}
  try{
    var r=await api.sales.create({customer_id:document.getElementById('billCustomerId').value||null,customer_name:document.getElementById('walkInName').value.trim()||'Walk-in Customer',items:cartItems,discount:parseFloat(document.getElementById('bDiscount').value)||0,paid_amount:parseFloat(document.getElementById('bPaid').value)||0,payment_method:document.getElementById('paymentMethod').value});
    window.open(api.pdfUrl(r.data.id),'_blank');
    toast('✅ Bill '+r.data.bill_number+' ban gaya!','success');
    cartItems=[];navigate('billing');
  }catch(err){toast(err.message,'danger');}
}

// ─────────────── MEDICINES ───────────────
async function pageMedicines(){
  var r=await api.medicines.getAll(); var meds=r.data||[]; allMedicines=meds;
  setContent('<div class="card"><div class="card-header"><div class="card-title">💊 Medicine Inventory ('+meds.length+')</div><div class="card-actions"><div class="search-box"><span>🔍</span><input type="text" placeholder="Search..." oninput="filterTableRows(this,\'medTable\')"></div><button class="btn btn-warning btn-sm" onclick="filterLowStock()">⚠️ Low Stock</button><button class="btn btn-primary" onclick="openMedicineModal()">+ Add</button></div></div>'+
  '<div class="table-scroll"><table id="medTable"><thead><tr><th>Medicine</th><th>Generic</th><th>Category</th><th>Batch</th><th>Expiry</th><th>Purchase</th><th>Sale</th><th>Stock</th><th>Actions</th></tr></thead><tbody>'+
  meds.map(function(m){return '<tr><td><strong>'+m.name+'</strong></td><td class="c-muted text-sm">'+(m.generic_name||'-')+'</td><td>'+(m.category?'<span class="chip chip-blue">'+m.category+'</span>':'-')+'</td><td class="text-mono text-sm">'+(m.batch_number||'-')+'</td><td>'+expiryChip(m.expiry_date)+'</td><td class="text-mono">'+rs(m.purchase_price)+'</td><td class="text-mono c-teal font-bold">'+rs(m.sale_price)+'</td><td>'+stockChip(m.quantity,m.min_stock)+'</td><td><div class="td-actions"><button class="btn btn-secondary btn-sm" onclick=\'openMedicineModal('+JSON.stringify(m)+')\'>✏️</button><button class="btn btn-danger btn-sm" onclick="deleteMedicine('+m.id+',\''+m.name.replace(/'/g,"\\'")+'\')">🗑</button></div></td></tr>';}).join('')+
  '</tbody></table></div></div>');
}
function filterLowStock(){document.querySelectorAll('#medTable tbody tr').forEach(function(r){r.style.display=r.querySelector('.chip-red,.chip-amber')?'':'none';});}

// ─────────────── PURCHASES ───────────────
async function pagePurchases(){
  var mR=await api.medicines.getAll(); var sR=await api.suppliers.getAll();
  allMedicines=mR.data||[]; allSuppliers=sR.data||[];
  var purcCart=[];
  setContent('<div class="card"><div class="card-header"><div class="card-title">📦 Naya Purchase</div></div><div class="card-body">'+
  '<div class="form-grid mb-4"><div class="form-group"><label class="form-label">Supplier *</label><select class="form-control" id="purcSupplier">'+allSuppliers.map(function(s){return '<option value="'+s.id+'">'+s.name+'</option>';}).join('')+'</select></div>'+
  '<div class="form-group"><label class="form-label">Paid Amount</label><input type="number" class="form-control" id="purcPaid" value="0"></div>'+
  '<div class="form-group full"><label class="form-label">Notes</label><input class="form-control" id="purcNotes" placeholder="Optional"></div></div>'+
  '<div class="flex gap-2 mb-3 items-center"><select class="form-control flex-1" id="purcMedSel">'+allMedicines.map(function(m){return '<option value="'+m.id+'">'+m.name+' — Stock: '+m.quantity+'</option>';}).join('')+'</select><button class="btn btn-secondary" onclick="addPurcItem()">+ Add</button></div>'+
  '<div id="purcItems"></div><button class="btn btn-primary mt-4" onclick="savePurchase()">💾 Save</button></div></div>');

  window.addPurcItem=function(){
    var mid=parseInt(document.getElementById('purcMedSel').value);
    var med=allMedicines.find(function(m){return m.id===mid;});if(!med)return;
    var ex=purcCart.find(function(i){return i.medicine_id===mid;});
    if(ex)ex.quantity++;else purcCart.push({medicine_id:med.id,medicine_name:med.name,quantity:1,unit_price:med.purchase_price});
    renderPurc();
  };
  function renderPurc(){
    document.getElementById('purcItems').innerHTML=purcCart.length?purcCart.map(function(it,i){return '<div class="flex gap-2 items-center mb-2" style="background:var(--surface2);padding:10px;border-radius:8px"><span class="flex-1">'+it.medicine_name+'</span><input type="number" class="form-control" style="width:80px" value="'+it.quantity+'" min="1" onchange="purcCart['+i+'].quantity=parseInt(this.value)||1"><input type="number" class="form-control" style="width:100px" value="'+it.unit_price+'" step="0.01" onchange="purcCart['+i+'].unit_price=parseFloat(this.value)||0"><button class="btn btn-danger btn-sm" onclick="purcCart.splice('+i+',1);renderPurc ? renderPurc():null">✕</button></div>';}).join(''):'<div class="empty-state" style="padding:12px">Koi item nahi</div>';
  }
  window.savePurchase=async function(){
    if(!purcCart.length){toast('Koi item nahi!','warning');return;}
    try{
      var r=await api.suppliers.purchase(document.getElementById('purcSupplier').value,{items:purcCart,paid_amount:document.getElementById('purcPaid').value,notes:document.getElementById('purcNotes').value});
      toast('✅ Purchase record ho gaya!','success');purcCart=[];renderPurc();
    }catch(err){toast(err.message,'danger');}
  };
}

// ─────────────── CUSTOMERS ───────────────
async function pageCustomers(){
  var r=await api.customers.getAll(); var custs=r.data||[];
  setContent('<div class="card"><div class="card-header"><div class="card-title">👥 Customers ('+custs.length+')</div><div class="card-actions"><div class="search-box"><span>🔍</span><input type="text" placeholder="Search..." oninput="filterTableRows(this,\'custTable\')"></div><button class="btn btn-primary" onclick="openCustomerModal()">+ Add</button></div></div>'+
  '<div class="table-scroll"><table id="custTable"><thead><tr><th>ID</th><th>Naam</th><th>Phone</th><th>Total Purchase</th><th>Balance Due</th><th>Actions</th></tr></thead><tbody>'+
  custs.map(function(c){return '<tr><td class="text-mono c-teal">'+c.customer_id+'</td><td><strong>'+c.name+'</strong></td><td>'+(c.phone||'-')+'</td><td class="text-mono c-green">'+rs(c.total_purchased)+'</td><td>'+(c.balance_due>0?'<span class="chip chip-red">'+rs(c.balance_due)+'</span>':'<span class="chip chip-green">✓ Clear</span>')+'</td><td><div class="td-actions"><button class="btn btn-secondary btn-sm" onclick="viewCustomerHistory('+c.id+')">👁 History</button><button class="btn btn-secondary btn-sm" onclick=\'openCustomerModal('+JSON.stringify(c)+')\'>✏️</button>'+(c.balance_due>0?'<button class="btn btn-success btn-sm" onclick="openCustomerPayment('+c.id+',\''+c.name.replace(/'/g,"\\'")+'\','+c.balance_due+')">💰</button>':'')+'</div></td></tr>';}).join('')+
  '</tbody></table></div></div>');
}

// ─────────────── SUPPLIERS ───────────────
async function pageSuppliers(){
  var r=await api.suppliers.getAll(); var sups=r.data||[];
  setContent('<div class="card"><div class="card-header"><div class="card-title">🏭 Suppliers ('+sups.length+')</div><div class="card-actions"><button class="btn btn-primary" onclick="openSupplierModal()">+ Add</button></div></div>'+
  '<div class="table-scroll"><table><thead><tr><th>Naam</th><th>Phone</th><th>Total Purchase</th><th>Balance</th><th>Actions</th></tr></thead><tbody>'+
  sups.map(function(s){return '<tr><td><strong>'+s.name+'</strong></td><td>'+(s.phone||'-')+'</td><td class="text-mono">'+rs(s.total_purchased)+'</td><td>'+(s.balance_due>0?'<span class="chip chip-amber">'+rs(s.balance_due)+'</span>':'<span class="chip chip-green">✓</span>')+'</td><td><div class="td-actions"><button class="btn btn-secondary btn-sm" onclick="viewSupplierHistory('+s.id+')">👁 History</button>'+(s.balance_due>0?'<button class="btn btn-success btn-sm" onclick="openSupplierPayment('+s.id+',\''+s.name.replace(/'/g,"\\'")+'\','+s.balance_due+')">💰</button>':'')+'</div></td></tr>';}).join('')+
  '</tbody></table></div></div>');
}

// ─────────────── SALES ───────────────
async function pageSales(){
  var today=new Date().toISOString().slice(0,10);
  var r=await api.sales.getAll('date='+today);
  setContent('<div class="card"><div class="card-header"><div class="card-title">📋 Sales History</div><div class="card-actions"><input type="date" class="form-control" value="'+today+'" onchange="reloadSales(this.value)"><div class="search-box"><span>🔍</span><input type="text" placeholder="Search..." oninput="filterTableRows(this,\'salesTable\')"></div></div></div>'+
  '<div class="table-scroll"><table id="salesTable"><thead><tr><th>Bill No</th><th>Customer</th><th>Total</th><th>Discount</th><th>Net</th><th>Paid</th><th>Balance</th><th>Waqt</th><th>Print</th></tr></thead><tbody id="salesBody">'+renderSaleRows(r.data||[])+'</tbody></table></div></div>');
}
async function reloadSales(date){var r=await api.sales.getAll('date='+date);document.getElementById('salesBody').innerHTML=renderSaleRows(r.data||[]);}
function renderSaleRows(sales){
  if(!sales.length)return '<tr><td colspan="9" class="text-center" style="padding:24px;color:var(--text3)">Koi sale nahi</td></tr>';
  return sales.map(function(s){return '<tr><td class="text-mono c-teal">'+s.bill_number+'</td><td>'+(s.customer_name||'Walk-in')+'</td><td class="text-mono">'+rs(s.total_amount)+'</td><td class="text-mono c-amber">'+(s.discount>0?rs(s.discount):'-')+'</td><td class="text-mono c-green font-bold">'+rs(s.net_amount)+'</td><td class="text-mono">'+rs(s.paid_amount)+'</td><td class="text-mono '+(s.balance>0?'c-red':'')+'">'+( s.balance>0?rs(s.balance):'✓')+'</td><td class="text-sm">'+fmtDateTime(s.sale_date)+'</td><td><a href="'+api.pdfUrl(s.id)+'" target="_blank" class="btn btn-secondary btn-sm">🖨</a></td></tr>';}).join('');
}

// ─────────────── REPORTS ───────────────
async function pageReportDaily(){
  var today=new Date().toISOString().slice(0,10);
  var r=await api.reports.daily(today);
  setContent('<div class="card"><div class="card-header"><div class="card-title">📅 Daily Report</div><div class="card-actions"><input type="date" class="form-control" value="'+today+'" onchange="reloadDaily(this.value)"></div></div><div id="dailyContent">'+renderDailyContent(r.data)+'</div></div>');
}
async function reloadDaily(d){var r=await api.reports.daily(d);document.getElementById('dailyContent').innerHTML=renderDailyContent(r.data);}
function renderDailyContent(d){
  var s=d.summary||{};
  return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px;padding:16px;border-bottom:1px solid var(--border)">'+miniStat('Gross',rs(s.gross),'c-teal')+miniStat('Discount',rs(s.discount),'c-amber')+miniStat('Net',rs(s.net),'c-green')+miniStat('Collected',rs(s.collected),'c-blue')+miniStat('Pending',rs(s.pending),s.pending>0?'c-red':'c-green')+miniStat('Bills',s.bills||0,'')+
  '</div><div class="table-scroll"><table><thead><tr><th>Bill No</th><th>Customer</th><th>Net</th><th>Paid</th><th>Balance</th><th>Print</th></tr></thead><tbody>'+
  ((d.sales||[]).length?d.sales.map(function(s){return '<tr><td class="text-mono c-teal">'+s.bill_number+'</td><td>'+(s.customer_name||'Walk-in')+'</td><td class="text-mono c-green">'+rs(s.net_amount)+'</td><td class="text-mono">'+rs(s.paid_amount)+'</td><td class="text-mono '+(s.balance>0?'c-red':'')+'">'+( s.balance>0?rs(s.balance):'✓')+'</td><td><a href="'+api.pdfUrl(s.id)+'" target="_blank" class="btn btn-secondary btn-sm">🖨</a></td></tr>';}).join(''):'<tr><td colspan="6" class="text-center" style="padding:20px;color:var(--text3)">Koi sale nahi</td></tr>')+
  '</tbody></table></div>';
}

async function pageReportMonthly(){
  var month=new Date().toISOString().slice(0,7);
  var r=await api.reports.monthly(month);
  setContent('<div class="card"><div class="card-header"><div class="card-title">📈 Monthly Report</div><div class="card-actions"><input type="month" class="form-control" value="'+month+'" onchange="reloadMonthly(this.value)"></div></div><div id="monthlyContent">'+renderMonthlyContent(r.data)+'</div></div>');
}
async function reloadMonthly(m){var r=await api.reports.monthly(m);document.getElementById('monthlyContent').innerHTML=renderMonthlyContent(r.data);}
function renderMonthlyContent(d){
  var s=d.summary||{};
  return '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:16px;border-bottom:1px solid var(--border)">'+miniStat('Revenue',rs(s.revenue),'c-teal')+miniStat('Profit',rs(d.profit),'c-green')+miniStat('Bills',s.bills||0,'c-blue')+'</div>'+
  '<div style="padding:16px"><div class="font-bold mb-3">🏆 Top Selling</div>'+
  ((d.top_medicines||[]).length?d.top_medicines.map(function(m,i){return '<div class="flex justify-between items-center" style="padding:8px 0;border-bottom:1px solid var(--border)"><span>'+(i+1)+'. '+m.medicine_name+'</span><span class="flex gap-2 items-center"><span class="chip chip-blue">'+m.qty_sold+' units</span><span class="text-mono">'+rs(m.revenue)+'</span></span></div>';}).join(''):'<div class="empty-state" style="padding:20px">Koi data nahi</div>')+
  '</div>';
}

async function pageReportStock(){
  var r=await api.reports.stock(); var d=r.data||{};
  setContent('<div class="stat-grid">'+statCard('📦','Purchase Value',rs(d.total_purchase_value),'c-blue','Cost')+statCard('💰','Sale Value',rs(d.total_sale_value),'c-teal','Potential')+statCard('⚠️','Low Stock',(d.low_stock||[]).length,(d.low_stock||[]).length?'c-red':'c-green','Refill')+statCard('🚫','Out of Stock',(d.out_of_stock||[]).length,(d.out_of_stock||[]).length?'c-red':'c-green','Khatam')+'</div>'+
  '<div class="card"><div class="card-header"><div class="card-title">📦 Full Inventory</div><div class="card-actions"><div class="search-box"><span>🔍</span><input type="text" placeholder="Search..." oninput="filterTableRows(this,\'stockTable\')"></div></div></div>'+
  '<div class="table-scroll"><table id="stockTable"><thead><tr><th>Medicine</th><th>Category</th><th>Expiry</th><th>Purchase</th><th>Sale</th><th>Qty</th><th>Value</th></tr></thead><tbody>'+
  (d.medicines||[]).map(function(m){return '<tr><td><strong>'+m.name+'</strong><br><span class="text-sm c-muted">'+(m.generic_name||'')+'</span></td><td>'+(m.category?'<span class="chip chip-blue">'+m.category+'</span>':'-')+'</td><td>'+expiryChip(m.expiry_date)+'</td><td class="text-mono">'+rs(m.purchase_price)+'</td><td class="text-mono c-teal">'+rs(m.sale_price)+'</td><td>'+stockChip(m.quantity,m.min_stock)+'</td><td class="text-mono">'+rs(m.purchase_price*m.quantity)+'</td></tr>';}).join('')+
  '</tbody></table></div></div>');
}

async function pageReportExpired(){
  var r=await api.reports.expired(); var d=r.data||{};
  setContent((d.expired&&d.expired.length?'<div class="alert alert-danger">🚨 '+d.expired.length+' medicines expire ho chuki hain!</div>':'')+
  (d.expiring_soon&&d.expiring_soon.length?'<div class="alert alert-warning">⚠️ '+d.expiring_soon.length+' medicines 90 din mein expire ho jayengi.</div>':'')+
  '<div class="card mb-4"><div class="card-header"><div class="card-title">🚨 Expired</div></div><div class="table-scroll"><table><thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Stock</th><th>Loss</th></tr></thead><tbody>'+
  ((d.expired||[]).length?d.expired.map(function(m){return '<tr><td>'+m.name+'</td><td class="text-mono">'+(m.batch_number||'-')+'</td><td><span class="chip chip-red">🚨 '+m.expiry_date+'</span></td><td>'+m.quantity+'</td><td class="text-mono c-red">'+rs(m.purchase_price*m.quantity)+'</td></tr>';}).join(''):'<tr><td colspan="5" class="text-center" style="padding:20px;color:var(--text3)">✅ Koi nahi</td></tr>')+
  '</tbody></table></div></div>'+
  '<div class="card"><div class="card-header"><div class="card-title">⚠️ Jald Expire (90 Din)</div></div><div class="table-scroll"><table><thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Stock</th></tr></thead><tbody>'+
  ((d.expiring_soon||[]).length?d.expiring_soon.map(function(m){return '<tr><td>'+m.name+'</td><td class="text-mono">'+(m.batch_number||'-')+'</td><td>'+expiryChip(m.expiry_date)+'</td><td>'+m.quantity+'</td></tr>';}).join(''):'<tr><td colspan="4" class="text-center" style="padding:20px;color:var(--text3)">✅ Koi nahi</td></tr>')+
  '</tbody></table></div></div>');
}

// ─────────────── MODALS ───────────────
async function openMedicineModal(med){
  var isEdit=!!med;
  var sR=await api.suppliers.getAll(); var cR=await api.medicines.categories();
  var sups=sR.data||[]; var cats=cR.data||[];
  showModal({size:'md',title:isEdit?'✏️ Medicine Edit':'+ Nai Medicine',
  body:'<div class="form-grid">'+
    '<div class="form-group"><label class="form-label">Naam *</label><input class="form-control" id="mName" value="'+(med?med.name:'')+'" placeholder="Panadol 500mg"></div>'+
    '<div class="form-group"><label class="form-label">Generic</label><input class="form-control" id="mGeneric" value="'+(med?(med.generic_name||''):'')+'"></div>'+
    '<div class="form-group"><label class="form-label">Category</label><input class="form-control" id="mCategory" list="catList" value="'+(med?(med.category||''):'')+'" placeholder="Analgesic"><datalist id="catList">'+cats.map(function(c){return '<option value="'+c+'">';}).join('')+'</datalist></div>'+
    '<div class="form-group"><label class="form-label">Batch No</label><input class="form-control" id="mBatch" value="'+(med?(med.batch_number||''):'')+'"></div>'+
    '<div class="form-group"><label class="form-label">Expiry Date</label><input type="date" class="form-control" id="mExpiry" value="'+(med?(med.expiry_date||''):'')+'"></div>'+
    '<div class="form-group"><label class="form-label">Barcode</label><input class="form-control" id="mBarcode" value="'+(med?(med.barcode||''):'')+'"></div>'+
    '<div class="form-group"><label class="form-label">Purchase Price *</label><input type="number" class="form-control" id="mPurchase" value="'+(med?med.purchase_price:'')+'" step="0.01"></div>'+
    '<div class="form-group"><label class="form-label">Sale Price *</label><input type="number" class="form-control" id="mSale" value="'+(med?med.sale_price:'')+'" step="0.01"></div>'+
    '<div class="form-group"><label class="form-label">Quantity</label><input type="number" class="form-control" id="mQty" value="'+(med?med.quantity:0)+'" min="0"></div>'+
    '<div class="form-group"><label class="form-label">Min Stock</label><input type="number" class="form-control" id="mMin" value="'+(med?med.min_stock:10)+'" min="0"></div>'+
    '<div class="form-group"><label class="form-label">Supplier</label><select class="form-control" id="mSupplier"><option value="">— Select —</option>'+sups.map(function(s){return '<option value="'+s.id+'"'+(med&&s.id==med.supplier_id?' selected':'')+'>'+s.name+'</option>';}).join('')+'</select></div>'+
  '</div>',
  onSave:async function(){
    var p={name:document.getElementById('mName').value,generic_name:document.getElementById('mGeneric').value,category:document.getElementById('mCategory').value,batch_number:document.getElementById('mBatch').value,expiry_date:document.getElementById('mExpiry').value,barcode:document.getElementById('mBarcode').value,purchase_price:document.getElementById('mPurchase').value,sale_price:document.getElementById('mSale').value,quantity:document.getElementById('mQty').value,min_stock:document.getElementById('mMin').value,supplier_id:document.getElementById('mSupplier').value||null};
    if(isEdit)await api.medicines.update(med.id,p);else await api.medicines.create(p);
    toast('✅ Medicine '+(isEdit?'update':'add')+' ho gayi','success');return true;
  },onClose:function(){navigate('medicines');}});
}

async function deleteMedicine(id,name){
  if(!(await confirmDialog('"'+name+'" delete karna chahte hain?')))return;
  try{await api.medicines.delete(id);toast('Deleted','success');navigate('medicines');}catch(err){toast(err.message,'danger');}
}

function openCustomerModal(cust){
  var isEdit=!!cust;
  showModal({size:'sm',title:isEdit?'✏️ Customer Edit':'+ Naya Customer',
  body:'<div class="form-grid"><div class="form-group"><label class="form-label">Naam *</label><input class="form-control" id="cName" value="'+(cust?cust.name:'')+'"></div><div class="form-group"><label class="form-label">Phone</label><input class="form-control" id="cPhone" value="'+(cust?(cust.phone||''):'')+'"></div><div class="form-group full"><label class="form-label">Address</label><input class="form-control" id="cAddr" value="'+(cust?(cust.address||''):'')+'"></div></div>',
  onSave:async function(){var d={name:document.getElementById('cName').value,phone:document.getElementById('cPhone').value,address:document.getElementById('cAddr').value};if(isEdit)await api.customers.update(cust.id,d);else await api.customers.create(d);toast('Customer save ho gaya','success');return true;},
  onClose:function(){navigate('customers');}});
}

async function viewCustomerHistory(id){
  var r=await api.customers.getById(id); var c=r.data||{};
  showModal({size:'lg',title:'👥 '+c.name+' — History',
  body:'<div class="form-grid form-grid-2 mb-4"><div><div class="form-label">ID</div><div class="c-teal text-mono">'+c.customer_id+'</div></div><div><div class="form-label">Phone</div><div>'+(c.phone||'-')+'</div></div><div><div class="form-label">Total</div><div class="c-green text-mono">'+rs(c.total_purchased)+'</div></div><div><div class="form-label">Balance</div><div class="c-red text-mono">'+rs(c.balance_due)+'</div></div></div>'+
  '<div class="table-scroll"><table><thead><tr><th>Bill No</th><th>Net</th><th>Paid</th><th>Balance</th><th>Date</th><th>Print</th></tr></thead><tbody>'+
  ((c.sales||[]).length?c.sales.map(function(s){return '<tr><td class="text-mono c-teal">'+s.bill_number+'</td><td class="text-mono">'+rs(s.net_amount)+'</td><td class="text-mono">'+rs(s.paid_amount)+'</td><td class="text-mono '+(s.balance>0?'c-red':'')+'">'+( s.balance>0?rs(s.balance):'✓')+'</td><td class="text-sm">'+fmtDate(s.sale_date)+'</td><td><a href="'+api.pdfUrl(s.id)+'" target="_blank" class="btn btn-secondary btn-sm">🖨</a></td></tr>';}).join(''):'<tr><td colspan="6" class="text-center" style="padding:16px;color:var(--text3)">Koi purchase nahi</td></tr>')+
  '</tbody></table></div>'});
}

function openCustomerPayment(id,name,balance){
  showModal({size:'sm',title:'💰 '+name+' — Payment',
  body:'<div class="alert alert-warning mb-3">Balance: <strong>'+rs(balance)+'</strong></div><div class="form-group mb-3"><label class="form-label">Amount *</label><input type="number" class="form-control" id="payAmt" placeholder="0"></div><div class="form-group"><label class="form-label">Notes</label><input class="form-control" id="payNotes"></div>',
  onSave:async function(){var a=parseFloat(document.getElementById('payAmt').value);if(!a||a<=0)throw new Error('Amount sahi nahi');await api.customers.payment(id,{amount:a,notes:document.getElementById('payNotes').value});toast('✅ Payment record ho gayi','success');return true;},
  onClose:function(){navigate('customers');}});
}

function openSupplierModal(sup){
  showModal({size:'sm',title:sup?'✏️ Supplier Edit':'+ Naya Supplier',
  body:'<div class="form-grid"><div class="form-group"><label class="form-label">Naam *</label><input class="form-control" id="sName" value="'+(sup?sup.name:'')+'"></div><div class="form-group"><label class="form-label">Phone</label><input class="form-control" id="sPhone" value="'+(sup?(sup.phone||''):'')+'"></div><div class="form-group full"><label class="form-label">Address</label><input class="form-control" id="sAddr" value="'+(sup?(sup.address||''):'')+'"></div></div>',
  onSave:async function(){var d={name:document.getElementById('sName').value,phone:document.getElementById('sPhone').value,address:document.getElementById('sAddr').value};if(sup)await api.suppliers.update(sup.id,d);else await api.suppliers.create(d);toast('Supplier save ho gaya','success');return true;},
  onClose:function(){navigate('suppliers');}});
}

async function viewSupplierHistory(id){
  var r=await api.suppliers.getById(id); var s=r.data||{};
  showModal({size:'lg',title:'🏭 '+s.name+' — History',
  body:'<div class="form-grid form-grid-2 mb-4"><div><div class="form-label">Phone</div><div>'+(s.phone||'-')+'</div></div><div><div class="form-label">Total</div><div class="text-mono">'+rs(s.total_purchased)+'</div></div><div><div class="form-label">Balance</div><div class="c-amber text-mono">'+rs(s.balance_due)+'</div></div></div>'+
  '<div class="table-scroll"><table><thead><tr><th>PO No</th><th>Total</th><th>Paid</th><th>Balance</th><th>Date</th></tr></thead><tbody>'+
  ((s.purchases||[]).length?s.purchases.map(function(p){return '<tr><td class="text-mono c-teal">'+p.purchase_number+'</td><td class="text-mono">'+rs(p.total_amount)+'</td><td class="text-mono">'+rs(p.paid_amount)+'</td><td class="text-mono '+(p.balance>0?'c-amber':'')+'">'+( p.balance>0?rs(p.balance):'✓')+'</td><td class="text-sm">'+fmtDate(p.purchase_date)+'</td></tr>';}).join(''):'<tr><td colspan="5" class="text-center" style="padding:16px;color:var(--text3)">Koi purchase nahi</td></tr>')+
  '</tbody></table></div>'});
}

function openSupplierPayment(id,name,balance){
  showModal({size:'sm',title:'💰 '+name+' — Payment',
  body:'<div class="alert alert-warning mb-3">Balance: <strong>'+rs(balance)+'</strong></div><div class="form-group"><label class="form-label">Amount *</label><input type="number" class="form-control" id="supPayAmt" placeholder="0"></div>',
  onSave:async function(){var a=parseFloat(document.getElementById('supPayAmt').value);if(!a||a<=0)throw new Error('Amount sahi nahi');await api.suppliers.payment(id,{amount:a});toast('✅ Payment ho gayi','success');return true;},
  onClose:function(){navigate('suppliers');}});
}
