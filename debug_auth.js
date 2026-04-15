const PocketBase = require('pocketbase/cjs');

async function debugAuth() {
    const pb = new PocketBase('http://127.0.0.1:8093');
    const adminEmail = 'admin@certificados.com';
    const adminPass = 'admin123456';
    
    const testDni = '87654321';
    const testPass = 'password123';

    try {
        console.log('1. Autenticando como Admin...');
        await pb.admins.authWithPassword(adminEmail, adminPass);
        console.log('Admin OK.');

        console.log(`2. Creando usuario de prueba: ${testDni}...`);
        try {
            await pb.collection('operadores').create({
                username: testDni,
                dni: testDni,
                nombre: 'TEST USER',
                password: testPass,
                passwordConfirm: testPass,
                perfil: 'CONSULTOR',
                verified: true
            });
            console.log('Usuario de prueba creado.');
        } catch (e) {
            console.log('Usuario de prueba ya existía o error al crear:', e.message);
        }

        console.log('3. Intentando autenticar al usuario de prueba...');
        pb.authStore.clear();
        const authData = await pb.collection('operadores').authWithPassword(testDni, testPass);
        console.log('¡AUTENTICACIÓN EXITOSA!');
        console.log('ID Usuario:', authData.record.id);

    } catch (e) {
        console.error('ERROR EN EL PROCESO:', e.message);
        if (e.data) console.error('Detalles:', JSON.stringify(e.data, null, 2));
    }
}

debugAuth();
