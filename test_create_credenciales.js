const PocketBase = require('pocketbase').default || require('pocketbase');

async function test() {
  const pb = new PocketBase('http://127.0.0.1:8093');

  try {
    console.log('1. Intentando autenticar como Admin...');
    try {
      await pb.admins.authWithPassword('admin@certificados.com', 'admin123456');
      console.log('Autenticado como admin OK via pb.admins');
    } catch(e) {
      await pb.collection('_superusers').authWithPassword('admin@certificados.com', 'admin123456');
      console.log('Autenticado como admin OK via _superusers');
    }

    console.log('2. Intentando eliminar colección credenciales previa si existe...');
    try {
      await pb.collections.delete('credenciales_coll');
    } catch(e) {}

    console.log('3. Intentando crear colección credenciales...');
    
    // Probar estructura de esquema
    const collectionData = {
      id: 'credenciales_coll',
      name: 'credenciales',
      type: 'base',
      schema: [
        { name: 'dni', type: 'text', required: true },
        { name: 'nombre_apellidos', type: 'text', required: true },
        { name: 'cargo', type: 'text', required: true },
        { name: 'periodo', type: 'text', required: true },
        { name: 'celular', type: 'text' },
        { name: 'direccion', type: 'text' },
        { name: 'codigo_uuid', type: 'text', required: true },
        { name: 'foto', type: 'file', options: { maxSelect: 1, maxSize: 5242880, mimeTypes: ['image/jpeg', 'image/png', 'image/webp'] } },
        { name: 'estado', type: 'select', options: { values: ['VIGENTE', 'EXPIRADO', 'SUSPENDIDO', 'INACTIVO'], maxSelect: 1 } },
        { name: 'fecha_emision', type: 'date' },
        { name: 'fecha_vencimiento', type: 'date' },
        { name: 'observaciones', type: 'text' }
      ],
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.perfil = 'ADMINISTRADOR'"
    };

    const res = await pb.collections.create(collectionData);
    console.log('¡ÉXITO TOTAL AL CREAR LA COLECCIÓN!', res.id, res.name);
  } catch (err) {
    console.error('ERROR AL CREAR COLECCIÓN:');
    if (err.data) {
      console.error(JSON.stringify(err.data, null, 2));
    } else {
      console.error(err);
    }
  }
}

test();
