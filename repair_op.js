const PocketBase = require('pocketbase/cjs');

async function repairOperator() {
    const pb = new PocketBase('http://127.0.0.1:8093');
    
    const ADMIN_EMAIL = 'admin@certificados.com';
    const ADMIN_PASS = 'admin123456';
    
    const OP_DNI = '12345678';
    const OP_PASS = 'admin123456';

    try {
        console.log('Autenticando como Admin...');
        await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASS);
        console.log('Admin autenticado.');

        console.log(`Buscando operador ${OP_DNI}...`);
        const operator = await pb.collection('operadores').getFirstListItem(`dni="${OP_DNI}"`);
        console.log('Operador encontrado:', operator.id);

        console.log(`Actualizando contraseña y username para ${OP_DNI}...`);
        await pb.collection('operadores').update(operator.id, {
            username: OP_DNI,
            password: OP_PASS,
            passwordConfirm: OP_PASS
        });
        console.log('¡Reparación exitosa!');

    } catch (e) {
        console.error('Error:', e.message);
        if (e.data) console.error('Detalles:', JSON.stringify(e.data, null, 2));
    }
}

repairOperator();
