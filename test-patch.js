(async()=>{
  const base = 'http://localhost:3000';
  const j = b => JSON.stringify(b);
  try {
    let r = await fetch(base + '/api/menus', { method: 'POST', headers: { 'content-type': 'application/json' }, body: j({ name: 'TF-Burger', price: 5.5 }) });
    console.log('menu1 status', r.status);
    const menu1 = await r.json();

    r = await fetch(base + '/api/menus', { method: 'POST', headers: { 'content-type': 'application/json' }, body: j({ name: 'TF-Salad', price: 3.25 }) });
    console.log('menu2 status', r.status);
    const menu2 = await r.json();

    r = await fetch(base + '/api/tables', { method: 'POST', headers: { 'content-type': 'application/json' }, body: j({ tableNumber: 999, capacity: 4 }) });
    console.log('table status', r.status);
    const table = await r.json();

    r = await fetch(base + '/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: j({ table: table._id, items: [{ menuItem: menu1._id, quantity: 1 }], status: 'pending', total: 5.5 }) });
    console.log('create order status', r.status);
    const order = await r.json();
    console.log('order id', order._id);

    r = await fetch(`${base}/api/orders/${order._id}/items`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: j({ action: 'inc', menuItem: menu2._id }) });
    console.log('patch status', r.status);
    const patched = await r.json();
    console.log('patched items:', patched.items.map(i => ({ name: i.menuItem.name, qty: i.quantity })));
  } catch (e) {
    console.error('ERR', e);
  }
})();
