const PocketBase = require('pocketbase').default || require('pocketbase');

async function test() {
  const pb = new PocketBase('https://certificados.transportespuno.gob.pe');

  try {
    console.log('1. Autenticando operador 12345678...');
    try {
      await pb.collection('operadores').authWithPassword('12345678', 'admin123');
      console.log('Operador autenticado con admin123');
    } catch(e) {
      await pb.collection('operadores').authWithPassword('12345678', 'admin123456');
      console.log('Operador autenticado con admin123456');
    }

    console.log('2. Probando getList(1, 15) como operador autenticado...');
    const res = await pb.collection('credenciales').getList(1, 15);
    console.log('¡ÉXITO LISTANDO CREDENCIALES COMO OPERADOR!', res.totalItems);
  } catch (err) {
    console.error('ERROR AL LISTAR CREDENCIALES COMO OPERADOR:');
    console.error('Status:', err.status);
    console.error('Message:', err.message);
    if (err.data) {
      console.error('Data:', JSON.stringify(err.data, null, 2));
    }
  }
}

test();
