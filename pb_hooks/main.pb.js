/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/force-password", (c) => {
    let authRecord = c.get("authRecord");
    if (!authRecord || authRecord.get("perfil") !== "ADMINISTRADOR") {
        throw new ForbiddenError("Acceso denegado: Se requiere ser Administrador del Sistema.");
    }
    
    let data = new DynamicModel({
        id: "",
        password: ""
    });
    c.bind(data);
    
    if (!data.id || !data.password) {
        throw new BadRequestError("Falta ID o contraseña");
    }
    
    let record = $app.dao().findRecordById("operadores", data.id);
    record.setPassword(data.password);
    $app.dao().saveRecord(record);
    
    return c.json(200, { success: true, message: "Contraseña reseteada exitosamente" });
});

routerAdd("POST", "/api/ensure-collections", (c) => {
    let collectionsCreated = [];

    // 1. Asegurar Colección 'credenciales'
    try {
        $app.dao().findCollectionByNameOrId("credenciales");
    } catch (e) {
        try {
            let credencialesColl = new Collection({
                id: "credenciales_coll",
                name: "credenciales",
                type: "base",
                schema: [
                    { name: "dni", type: "text", required: true },
                    { name: "nombre_apellidos", type: "text", required: true },
                    { name: "cargo", type: "text", required: true },
                    { name: "periodo", type: "text", required: true },
                    { name: "celular", type: "text" },
                    { name: "direccion", type: "text" },
                    { name: "codigo_uuid", type: "text", required: true },
                    { name: "foto", type: "file", options: { maxSelect: 1, maxSize: 5242880, mimeTypes: ["image/jpeg", "image/png", "image/webp"] } },
                    { name: "estado", type: "select", options: { values: ["VIGENTE", "EXPIRADO", "SUSPENDIDO", "INACTIVO"], maxSelect: 1 } },
                    { name: "fecha_emision", type: "date" },
                    { name: "fecha_vencimiento", type: "date" },
                    { name: "observaciones", type: "text" },
                    { name: "documento_designacion", type: "relation", options: { collectionId: "documentos_designacion_coll", cascadeDelete: false, minSelect: 0, maxSelect: 1 } },
                    { name: "oficina", type: "relation", options: { collectionId: "oficinas_coll", cascadeDelete: false, minSelect: 0, maxSelect: 1 } }
                ],
                indexes: [
                    "CREATE INDEX idx_credencial_dni ON credenciales (dni)",
                    "CREATE UNIQUE INDEX idx_credencial_uuid ON credenciales (codigo_uuid)"
                ],
                listRule: "",
                viewRule: "",
                createRule: "@request.auth.id != ''",
                updateRule: "@request.auth.id != ''",
                deleteRule: "@request.auth.perfil = 'ADMINISTRADOR'"
            });
            $app.dao().saveCollection(credencialesColl);
            collectionsCreated.push("credenciales");
        } catch (err) {
            console.log("Error creando credenciales coll:", err);
        }
    }

    // 2. Asegurar Colección 'eventos'
    try {
        $app.dao().findCollectionByNameOrId("eventos");
    } catch (e) {
        try {
            let eventosColl = new Collection({
                id: "eventos_coll_01",
                name: "eventos",
                type: "base",
                schema: [
                    { name: "nombre", type: "text", required: true },
                    { name: "descripcion", type: "text" },
                    { name: "fecha_evento", type: "date", required: true },
                    { name: "organizador", type: "text" },
                    { name: "horas_cronologicas", type: "number", options: { min: 0 } }
                ],
                listRule: "",
                viewRule: "",
                createRule: "@request.auth.id != ''",
                updateRule: "@request.auth.id != ''",
                deleteRule: "@request.auth.perfil = 'ADMINISTRADOR'"
            });
            $app.dao().saveCollection(eventosColl);
            collectionsCreated.push("eventos");
        } catch (err) {
            console.log("Error creando eventos coll:", err);
        }
    }

    // 3. Asegurar Colección 'certificados'
    try {
        $app.dao().findCollectionByNameOrId("certificados");
    } catch (e) {
        try {
            let certificadosColl = new Collection({
                id: "certificados_01",
                name: "certificados",
                type: "base",
                schema: [
                    { name: "dni", type: "text", required: true, options: { min: 8, max: 8 } },
                    { name: "nombre_completo", type: "text", required: true },
                    { name: "actividad", type: "text" },
                    { name: "fecha", type: "date", required: true },
                    { name: "numero", type: "text", required: true, unique: true },
                    { name: "archivo", type: "file", options: { maxSelect: 1, maxSize: 5242880, mimeTypes: ["application/pdf"] } },
                    { name: "url_externa", type: "url" },
                    { name: "tipo", type: "select", options: { values: ["ASISTENTE", "ORGANIZADOR", "PONENTE"], maxSelect: 1 } },
                    { name: "evento", type: "relation", required: true, options: { collectionId: "eventos_coll_01", cascadeDelete: false, minSelect: 1, maxSelect: 1 } }
                ],
                indexes: [
                    "CREATE INDEX idx_dni ON certificados (dni)",
                    "CREATE INDEX idx_evento ON certificados (evento)"
                ],
                listRule: "",
                viewRule: "",
                createRule: "@request.auth.id != ''",
                updateRule: "@request.auth.id != ''",
                deleteRule: "@request.auth.perfil = 'ADMINISTRADOR'"
            });
            $app.dao().saveCollection(certificadosColl);
            collectionsCreated.push("certificados");
        } catch (err) {
            console.log("Error creando certificados coll:", err);
        }
    }

    return c.json(200, {
        success: true,
        created: collectionsCreated,
        message: collectionsCreated.length > 0 ? "Colecciones creadas: " + collectionsCreated.join(", ") : "Todas las colecciones ya existen"
    });
});
