import { query } from "../db/mariadb.js";

function listarCursos() {
  return query("SELECT * FROM cursos ORDER BY id_curso");
}

async function obtenerCurso(id) {
  const filas = await query("SELECT * FROM cursos WHERE id_curso = ?", [id]);
  return filas[0];
}

async function altaCurso(curso) {
  const resultado = await query(
    `INSERT INTO cursos
      (nombre, descripcion, id_docente, id_aula, fecha_inicio, fecha_fin, horario, plazas, imagen, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      curso.nombre, curso.descripcion, curso.docente, curso.aula,
      curso.fecha_inicio, curso.fecha_fin, curso.horario,
      curso.max_plazas, curso.imagen, curso.estado
    ]
  );
  return Number(resultado.insertId);
}

function modificarCurso(id, curso) {
  return query(
    `UPDATE cursos
     SET nombre = ?, descripcion = ?, id_docente = ?, id_aula = ?, fecha_inicio = ?,
         fecha_fin = ?, horario = ?, plazas = ?, imagen = ?, estado = ?
     WHERE id_curso = ?`,
    [
      curso.nombre, curso.descripcion, curso.docente, curso.aula,
      curso.fecha_inicio, curso.fecha_fin, curso.horario,
      curso.max_plazas, curso.imagen, curso.estado, id
    ]
  );
}

function desactivarCurso(id) {
  return query("UPDATE cursos SET estado = 'inactivo' WHERE id_curso = ?", [id]);
}

export {
  listarCursos, obtenerCurso, altaCurso, modificarCurso, desactivarCurso
};
