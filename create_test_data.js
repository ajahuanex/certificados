const PocketBase = require('pocketbase/cjs');

async function main() {
    const PORT_PB = process.env.PORT_PB || '8093';
    const PB_URL = `http://127.0.0.1:${PORT_PB}`;
    const pb = new PocketBase(PB_URL);

    const ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL || 'admin@certificados.com';
    const ADMIN_PASS = process.env.PB_ADMIN_PASS || 'admin123456';

    try {
        console.log(`Conectando a ${PB_URL}...`);
        
        const authRes = await fetch(`${PB_URL}/api/admins/auth-with-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identity: ADMIN_EMAIL, password: ADMIN_PASS })
        });

        if (!authRes.ok) {
            throw new Error(`Login de Admin falló: ${authRes.statusText}`);
        }

        const authData = await authRes.json();
        pb.authStore.save(authData.token, authData.admin);
        
        console.log('Verificando eventos...');
        const result = await pb.collection('eventos').getList(1, 1);
        
        if (result.totalItems === 0) {
            console.log('Creando evento de prueba...');
            await pb.collection('eventos').create({
                nombre: 'CURSO DE CAPACITACIÓN VIAL 2026',
                fecha_evento: new Date().toISOString(),
                organizador: 'DRTC PUNO',
                horas_cronologicas: 40
            });
            console.log('Evento creado con éxito.');
        } else {
            console.log(`Ya existen ${result.totalItems} eventos.`);
        }
    } catch (err) {
        console.error('Error:', err.message);
    }
}

main();
