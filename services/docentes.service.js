import { query } from "../db/mariadb.js";

function listarDocentes() {
  return query("SELECT * FROM docentes ORDER BY id_docente");
}

async function obtenerDocente(id) {
  const filas = await query("SELECT * FROM docentes WHERE id_docente = ?", [id]);
  return filas[0];
}

async function obtenerDocentePorEmail(email) {
  const filas = await query("SELECT * FROM docentes WHERE email = ?", [email]);
  return filas[0];
}

async function altaDocente(docente) {
  const resultado = await query(
    `INSERT INTO docentes
      (nombre, email, especialidad, telefono, foto, activo)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      docente.nombre, docente.email, docente.especialidad,
      docente.telefono, docente.foto, docente.activo
    ]
  );
  return Number(resultado.insertId);
}

function modificarDocente(id, docente) {
  return query(
    `UPDATE docentes
     SET nombre = ?, email = ?, especialidad = ?, telefono = ?, foto = ?, activo = ?
     WHERE id_docente = ?`,
    [
      docente.nombre, docente.email, docente.especialidad,
      docente.telefono, docente.foto, docente.activo, id
    ]
  );
}

function desactivarDocente(id) {
  return query("UPDATE docentes SET activo = 0 WHERE id_docente = ?", [id]);
}

async function contarCursosActivosDeDocente(id) {
  const filas = await query(
    "SELECT COUNT(*) AS total FROM cursos WHERE id_docente = ? AND estado = 'activo'",
    [id]
  );
  return Number(filas[0].total);
}

export {
  listarDocentes, obtenerDocente, obtenerDocentePorEmail, altaDocente, modificarDocente, desactivarDocente, contarCursosActivosDeDocente
};
