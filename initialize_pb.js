const PocketBase = require('pocketbase/cjs');
const fs = require('fs');
const path = require('path');

async function initialize() {
    // Usar URL completa de variable de entorno o construirla con el puerto local
    const PB_URL = process.env.PB_URL || `http://127.0.0.1:${process.env.PORT_PB || '8093'}`;
    const pb = new PocketBase(PB_URL);

    // Credenciales de Admin de PocketBase
    const ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL || 'admin@certificados.com';
    const ADMIN_PASS = process.env.PB_ADMIN_PASS || 'admin123456';

    // Datos del Operador Inicial
    const OP_DNI = process.env.INITIAL_OPERADOR_DNI || '12345678';
    const OP_PASS = process.env.INITIAL_OPERADOR_PASS || 'admin123456';
    const OP_NOMBRE = process.env.INITIAL_OPERADOR_NOMBRE || 'ADMINISTRADOR SISTEMA';
    const OP_PERFIL = process.env.INITIAL_OPERADOR_PERFIL || 'ADMINISTRADOR';

    try {
        console.log(`Conectando a PocketBase en ${PB_URL}...`);
        
        console.log('Intentando autenticar como Admin...');
        let authRes = await fetch(`${pb.baseUrl}/api/admins/auth-with-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identity: ADMIN_EMAIL, password: ADMIN_PASS })
        });

        if (!authRes.ok) {
            console.log('Login de Admin falló. Intentando crear el primer administrador...');
            const createRes = await fetch(`${pb.baseUrl}/api/admins`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASS, passwordConfirm: ADMIN_PASS })
            });

            if (!createRes.ok) {
                const errorText = await createRes.text();
                throw new Error(`No se pudo crear ni autenticar el Admin: ${createRes.status} ${errorText}`);
            }
            
            console.log('Primer administrador creado con éxito.');
            // Re-autenticar
            authRes = await fetch(`${pb.baseUrl}/api/admins/auth-with-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identity: ADMIN_EMAIL, password: ADMIN_PASS })
            });
        }

        const authData = await authRes.json();
        pb.authStore.save(authData.token, authData.admin);
        
        console.log('Leyendo esquema...');
        const schemaPath = path.join(__dirname, 'pb_schema.json');
        if (!fs.existsSync(schemaPath)) {
            throw new Error(`No se encontró pb_schema.json en ${schemaPath}`);
        }
        const schemaData = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
        
        console.log('Sincronizando colecciones (preservando datos)...');
        await pb.collections.import(schemaData.collections, false);
        
        console.log(`Verificando operador con DNI: ${OP_DNI}...`);
        try {
            const existing = await pb.collection('operadores').getFirstListItem(`dni="${OP_DNI}"`);
            console.log(`Operador ${OP_DNI} ya existe.`);
        } catch (e) {
            try {
                console.log('Creando operador administrador por defecto...');
                await pb.collection('operadores').create({
                    username: OP_DNI,
                    dni: OP_DNI,
                    nombre: OP_NOMBRE,
                    password: OP_PASS,
                    passwordConfirm: OP_PASS,
                    perfil: OP_PERFIL,
                    emailVisibility: true
                });
                console.log(`Operador creado exitosamente: ${OP_DNI}`);
            } catch (err) {
                console.log('Operador ya estaba registrado o no requiere actualización.');
            }
        }
        
        console.log('Sincronizando credenciales iniciales (datos del Excel)...');
        const credencialesIniciales = [
            { dni: '01224199', nombre_apellidos: 'MAXIMO RAMON QUISPE TURPO', cargo: 'Sub Director de Licencias', periodo: '2026', celular: '990268455', direccion: 'Jr. Lima #994', codigo_uuid: 'c4b12a89-7e3f-4a0b-8d12-9876543210f1', estado: 'VIGENTE' },
            { dni: '01226573', nombre_apellidos: 'GUILLERMO APAZA POMA', cargo: 'Área de evaluación Técnica', periodo: '2026', celular: '951939695', direccion: 'Jr. Lima #994', codigo_uuid: 'c4b12a89-7e3f-4a0b-8d12-9876543210f2', estado: 'VIGENTE' },
            { dni: '01680300', nombre_apellidos: 'QUINTIN APAZA SONCCO', cargo: 'Control de Calidad', periodo: '2026', celular: '982 374 844', direccion: 'Jr. Lima #994', codigo_uuid: 'c4b12a89-7e3f-4a0b-8d12-9876543210f3', estado: 'VIGENTE' },
            { dni: '01223669', nombre_apellidos: 'CARLOS EDUARDO ATENCIO ARDILES', cargo: 'Sub Director de Estudios y Obras de arte', periodo: '2026', celular: '951628462', direccion: 'Jr. Lima #994', codigo_uuid: 'c4b12a89-7e3f-4a0b-8d12-9876543210f4', estado: 'VIGENTE' },
            { dni: '01230516', nombre_apellidos: 'GENOVEVA BARRIGA PATIÑO', cargo: 'SECRETARIA OFICINA DE ADMINISTRACIÓN', periodo: '2026', celular: '951767505', direccion: 'Jr. Lima #994', codigo_uuid: 'c4b12a89-7e3f-4a0b-8d12-9876543210f5', estado: 'VIGENTE' },
            { dni: '01280968', nombre_apellidos: 'EDGAR EDUARDO BURNEO GONZALES', cargo: 'Sub Director de Transporte', periodo: '2026', celular: '940369663', direccion: 'Jr. Lima #994', codigo_uuid: 'c4b12a89-7e3f-4a0b-8d12-9876543210f6', estado: 'VIGENTE' },
            { dni: '01862593', nombre_apellidos: 'MIGUEL ANGEL CACERES CRUZ', cargo: 'Sub Director de Fiscalización', periodo: '2026', celular: '951636571', direccion: 'Jr. Lima #994', codigo_uuid: 'c4b12a89-7e3f-4a0b-8d12-9876543210f7', estado: 'VIGENTE' }
        ];

        for (const cred of credencialesIniciales) {
            try {
                await pb.collection('credenciales').getFirstListItem(`dni="${cred.dni}"`);
            } catch (e) {
                await pb.collection('credenciales').create(cred);
                console.log(`Credencial creada para: ${cred.nombre_apellidos}`);
            }
        }

        console.log('¡PocketBase inicializado correctamente!');
    } catch (err) {
        console.error('Error durante la inicialización:', err.message);
        if (err.data) console.error('Detalles:', JSON.stringify(err.data));
        process.exit(1);
    }
}

initialize();
