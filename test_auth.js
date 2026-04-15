const PocketBase = require('pocketbase/cjs');

async function testAuth() {
    const pb = new PocketBase('http://127.0.0.1:8093');
    
    const identity = '12345678';
    const password = 'admin123456';
    
    console.log(`Intentando autenticar ${identity} en http://127.0.0.1:8093...`);
    
    try {
        const authData = await pb.collection('operadores').authWithPassword(identity, password);
        console.log('¡Autenticación exitosa!');
        console.log('Usuario:', JSON.stringify(authData.record, null, 2));
    } catch (e) {
        console.error('Error de autenticación:', e.message);
        if (e.data) console.error('Detalles del error:', JSON.stringify(e.data, null, 2));
    }
}

testAuth();
