/// <reference path="../pb_data/types.d.ts" />

routerAdd("POST", "/api/force-password", (c) => {
    // 1. Obtener al usuario que hace la peticion (el logueado en Angular)
    let authRecord = c.get("authRecord");
    
    // 2. Verificar que exista y que su perfil sea ADMINISTRADOR
    if (!authRecord || authRecord.get("perfil") !== "ADMINISTRADOR") {
        throw new ForbiddenError("Acceso denegado: Se requiere ser Administrador del Sistema.");
    }
    
    // 3. Obtener el cuerpo de la petición: { "id": "...", "password": "..." }
    let data = new DynamicModel({
        id: "",
        password: ""
    });
    c.bind(data);
    
    if (!data.id || !data.password) {
        throw new BadRequestError("Falta ID o contraseña");
    }
    
    // 4. Buscar el operador a modificar
    let record = $app.dao().findRecordById("operadores", data.id);
    
    // 5. Aplicar la nueva contraseña de forma obligatoria (saltándose oldPassword)
    record.setPassword(data.password);
    
    // 6. Guardar en la base de datos
    $app.dao().saveRecord(record);
    
    return c.json(200, { success: true, message: "Contraseña reseteada exitosamente" });
});
