const PocketBase = require('pocketbase/cjs');

async function repairAndSeedCertificados() {
    const PB_URL = process.env.PB_URL || 'http://161.132.42.78:8093';
    const pb = new PocketBase(PB_URL);

    const ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL || 'admin@certificados.com';
    const ADMIN_PASS = process.env.PB_ADMIN_PASS || 'admin123456';

    try {
        console.log(`Conectando a PocketBase en ${PB_URL}...`);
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

        // 1. Limpiar certificados sin DNI/Nombre
        console.log('Limpiando registros vacíos en certificados...');
        const certs = await pb.collection('certificados').getFullList();
        let eliminadosCount = 0;
        for (const cert of certs) {
            if (!cert.dni || !cert.nombre_completo) {
                await pb.collection('certificados').delete(cert.id);
                eliminadosCount++;
            }
        }
        console.log(`Se eliminaron ${eliminadosCount} registros vacíos de certificados.`);

        // 2. Limpiar eventos vacíos
        console.log('Limpiando eventos vacíos...');
        const eventos = await pb.collection('eventos').getFullList();
        for (const ev of eventos) {
            if (!ev.nombre) {
                await pb.collection('eventos').delete(ev.id);
            }
        }

        // 3. Crear evento de prueba si no existe
        console.log('Verificando evento principal...');
        let eventoId = '';
        const eventosRestantes = await pb.collection('eventos').getFullList();
        if (eventosRestantes.length === 0) {
            const newEv = await pb.collection('eventos').create({
                nombre: 'CURSO DE CAPACITACIÓN EN SEGURIDAD VIAL Y NORMATIVA DE TRANSPORTE 2026',
                descripcion: 'Organizado por la Dirección Regional de Transportes y Comunicaciones Puno',
                fecha_evento: '2026-03-15 10:00:00.000Z',
                organizador: 'DRTC PUNO',
                horas_cronologicas: 40
            });
            eventoId = newEv.id;
            console.log('Evento creado exitosamente:', eventoId);
        } else {
            eventoId = eventosRestantes[0].id;
            console.log('Evento existente usado:', eventoId);
        }

        // 4. Sembrar certificados de muestra
        console.log('Sembrando certificados de muestra...');
        const certificadosMuestra = [
            { dni: '01224199', nombre_completo: 'MAXIMO RAMON QUISPE TURPO', numero: 'CERT-2026-001', tipo: 'ASISTENTE', fecha: '2026-03-15 12:00:00.000Z', evento: eventoId },
            { dni: '01226573', nombre_completo: 'GUILLERMO APAZA POMA', numero: 'CERT-2026-002', tipo: 'ASISTENTE', fecha: '2026-03-15 12:00:00.000Z', evento: eventoId },
            { dni: '01680300', nombre_completo: 'QUINTIN APAZA SONCCO', numero: 'CERT-2026-003', tipo: 'PONENTE', fecha: '2026-03-15 12:00:00.000Z', evento: eventoId },
            { dni: '01223669', nombre_completo: 'CARLOS EDUARDO ATENCIO ARDILES', numero: 'CERT-2026-004', tipo: 'ORGANIZADOR', fecha: '2026-03-15 12:00:00.000Z', evento: eventoId },
            { dni: '01230516', nombre_completo: 'GENOVEVA BARRIGA PATIÑO', numero: 'CERT-2026-005', tipo: 'ASISTENTE', fecha: '2026-03-15 12:00:00.000Z', evento: eventoId }
        ];

        for (const c of certificadosMuestra) {
            try {
                await pb.collection('certificados').getFirstListItem(`numero="${c.numero}"`);
            } catch (e) {
                await pb.collection('certificados').create(c);
                console.log(`Certificado creado para ${c.nombre_completo} (N° ${c.numero})`);
            }
        }

        console.log('¡Proceso de restauración y siembra finalizado con éxito!');
    } catch (err) {
        console.error('Error durante el proceso:', err.message);
    }
}

repairAndSeedCertificados();
