// Checks the cleaned dataset merge: node tests/imported.test.cjs  (run from UI_UX/)
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
function boot(preset){const data=new Map(Object.entries(preset||{}));
  const ctx=vm.createContext({localStorage:{getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}});
  vm.runInContext(fs.readFileSync('js/imported-products.js','utf8'),ctx);vm.runInContext(fs.readFileSync('js/store.js','utf8'),ctx);return {ctx,data,run:s=>vm.runInContext(s,ctx)};}
// fresh browser
let t=boot();const n=t.run('IMPORTED_PRODUCTS.length');
assert.ok(n>100);assert.equal(t.run('getProducts().length'),n);
assert.equal(t.run('getProduct(1)'),null);                             // legacy demo products removed
// every imported product is valid for the storefront
t.run('IMPORTED_PRODUCTS').forEach(p=>{
  assert.ok(Number.isInteger(p.id)&&p.id>=1001,'id');assert.ok(p.price>0,'price '+p.id);
  assert.ok(['Laptops','Phones','Audio','Wearables','Cameras'].includes(p.cat),'cat '+p.id);
  assert.ok(/^https:\/\//.test(p.imageUrl),'img '+p.id);assert.ok(p.name&&p.brand&&p.desc,'text '+p.id);
  assert.ok(p.old===0||p.old>p.price,'old '+p.id);assert.ok(p.stock>0,'stock '+p.id);});
assert.equal(new Set(t.run('getProducts()').map(p=>p.id)).size,n);      // no id collisions
// merge is idempotent
t.run('initDB()');assert.equal(t.run('getProducts().length'),n);
// existing browsers lose the legacy products, including after the import marker was set
const legacy=Array.from({length:13},(_,i)=>({id:i+1,name:'Demo '+(i+1)}));
const oldProducts=legacy.concat(t.run('IMPORTED_PRODUCTS'));
const t2=boot({tx_seeded_v1:'true',tx_imported_v1:'true',tx_products:JSON.stringify(oldProducts)});
assert.equal(t2.run('getProducts().length'),n);
assert.equal(t2.run('getProducts().some(p=>p.id<=13)'),false);
// browsers seeded before the imported dataset was added receive it during migration
const t3=boot({tx_seeded_v1:'true',tx_products:JSON.stringify(legacy)});
assert.equal(t3.run('getProducts().length'),n);
assert.equal(t3.run('getProducts().some(p=>p.id<=13)'),false);
// cart/checkout work with an imported product
assert.equal(t.run('addToCart(IMPORTED_PRODUCTS[0].id,1)'),true);
console.log('Imported-products assertions passed ('+n+' products).');
