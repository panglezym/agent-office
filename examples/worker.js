// Deterministic adapter fixture. Replace this trusted program with your own model adapter.
const input=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
const totals={paid:0,refund:0};
for(const order of input.orders){totals.paid+=order.paid;totals.refund+=order.refund;}
process.stdout.write(JSON.stringify(totals));
