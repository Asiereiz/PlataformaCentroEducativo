import { query } from "../db/mariadb.js";

const SELECT_MATRICULAS = `
  SELECT m.id_matricula, m.id_usuario, m.id_curso, m.fecha_matricula, m.estado,
         u.nombre AS nombre_alumno, c.nombre AS nombre_curso, c.descripcion AS descripcion_curso
  FROM matriculas m
  JOIN usuarios u ON u.id_usuario = m.id_usuario
  JOIN cursos c ON c.id_curso = m.id_curso`;

function listarMatriculas(filtros = {}) {
  const condiciones = [];
  const parametros = [];
  if (filtros.usuario) {
    condiciones.push("m.id_usuario = ?");
    parametros.push(filtros.usuario);
  }
  if (filtros.curso) {
    condiciones.push("m.id_curso = ?");
    parametros.push(filtros.curso);
  }
  if (filtros.estado) {
    condiciones.push("m.estado = ?");
    parametros.push(filtros.estado);
  }
  const where = condiciones.length > 0 ? " WHERE " + condiciones.join(" AND ") : "";
  return query(`${SELECT_MATRICULAS}${where} ORDER BY m.id_matricula`, parametros);
}

async function obtenerMatricula(id) {
  const filas = await query(`${SELECT_MATRICULAS} WHERE m.id_matricula = ?`, [id]);
  return filas[0];
}

async function contarMatriculasActivas(idCurso, excluirId = 0) {
  const filas = await query(
    "SELECT COUNT(*) AS total FROM matriculas WHERE id_curso = ? AND estado = 'activa' AND id_matricula <> ?",
    [idCurso, excluirId]
  );
  return Number(filas[0].total);
}

async function existeMatriculaActiva(idUsuario, idCurso, excluirId = 0) {
  const filas = await query(
    `SELECT id_matricula FROM matriculas
     WHERE id_usuario = ? AND id_curso = ? AND estado = 'activa' AND id_matricula <> ?`,
    [idUsuario, idCurso, excluirId]
  );
  return filas.length > 0;
}

async function altaMatricula(matricula) {
  const resultado = await query(
    `INSERT INTO matriculas (id_usuario, id_curso, fecha_matricula, estado)
     VALUES (?, ?, COALESCE(?, NOW()), ?)
     ON DUPLICATE KEY UPDATE
       id_matricula = LAST_INSERT_ID(id_matricula),
       fecha_matricula = VALUES(fecha_matricula),
       estado = VALUES(estado)`,
    [matricula.id_usuario, matricula.id_curso, matricula.fecha_matricula, matricula.estado]
  );
  return Number(resultado.insertId);
}

function modificarMatricula(id, matricula) {
  return query(
    `UPDATE matriculas
     SET id_usuario = ?, id_curso = ?, fecha_matricula = COALESCE(?, fecha_matricula), estado = ?
     WHERE id_matricula = ?`,
    [matricula.id_usuario, matricula.id_curso, matricula.fecha_matricula, matricula.estado, id]
  );
}

function cancelarMatricula(id) {
  return query("UPDATE matriculas SET estado = 'cancelada' WHERE id_matricula = ?", [id]);
}

function reactivarMatricula(id) {
  return query("UPDATE matriculas SET estado = 'activa' WHERE id_matricula = ?", [id]);
}

export {
  listarMatriculas, obtenerMatricula, contarMatriculasActivas, existeMatriculaActiva, altaMatricula, modificarMatricula, cancelarMatricula, reactivarMatricula
};
