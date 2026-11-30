import { query } from "../db/mariadb.js";

async function obtenerUsuarioPorEmail(email) {
  const filas = await query("SELECT * FROM usuarios WHERE email = ?", [email]);
  return filas[0];
}

async function altaUsuario(usuario) {
  const resultado = await query(
    `INSERT INTO usuarios
      (nombre, email, password, rol, fecha_registro, activo)
     VALUES (?, ?, ?, ?, NOW(), ?)`,
    [usuario.nombre, usuario.email, usuario.password, usuario.rol, usuario.activo ?? 1]
  );
  return Number(resultado.insertId);
}

function listarUsuarios(rol) {
  const columnas = "id_usuario, nombre, email, rol, fecha_registro, activo";
  if (rol) {
    return query(`SELECT ${columnas} FROM usuarios WHERE rol = ? ORDER BY id_usuario`, [rol]);
  }
  return query(`SELECT ${columnas} FROM usuarios ORDER BY id_usuario`);
}

async function obtenerUsuario(id) {
  const filas = await query(
    "SELECT id_usuario, nombre, email, rol, fecha_registro, activo FROM usuarios WHERE id_usuario = ?",
    [id]
  );
  return filas[0];
}

function modificarUsuario(id, usuario) {
  return query(
    "UPDATE usuarios SET nombre = ?, email = ?, rol = COALESCE(?, rol), activo = COALESCE(?, activo) WHERE id_usuario = ?",
    [usuario.nombre, usuario.email, usuario.rol ?? null, usuario.activo ?? null, id]
  );
}

async function contarAdministradoresActivos() {
  const filas = await query("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'admin' AND activo = 1");
  return Number(filas[0].total);
}

function desactivarUsuario(id) {
  return query("UPDATE usuarios SET activo = 0 WHERE id_usuario = ?", [id]);
}

function actualizarPassword(id, password) {
  return query("UPDATE usuarios SET password = ? WHERE id_usuario = ?", [password, id]);
}

export {
  obtenerUsuarioPorEmail, altaUsuario, listarUsuarios, obtenerUsuario, modificarUsuario, contarAdministradoresActivos, desactivarUsuario, actualizarPassword
};
