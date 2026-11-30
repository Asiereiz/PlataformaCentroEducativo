import { query } from "../db/mariadb.js";

function listarAulas() {
  return query("SELECT * FROM aulas ORDER BY id_aula");
}

async function obtenerAula(id) {
  const filas = await query("SELECT * FROM aulas WHERE id_aula = ?", [id]);
  return filas[0];
}

async function altaAula(aula) {
  const resultado = await query(
    `INSERT INTO aulas
      (nombre, edificio, planta, capacidad, equipamiento, estado)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [aula.nombre, aula.edificio, aula.planta, aula.capacidad, aula.equipamiento, aula.estado]
  );
  return Number(resultado.insertId);
}

function modificarAula(id, aula) {
  return query(
    `UPDATE aulas
     SET nombre = ?, edificio = ?, planta = ?, capacidad = ?, equipamiento = ?, estado = ?
     WHERE id_aula = ?`,
    [aula.nombre, aula.edificio, aula.planta, aula.capacidad, aula.equipamiento, aula.estado, id]
  );
}

function desactivarAula(id) {
  return query("UPDATE aulas SET estado = 'inactiva' WHERE id_aula = ?", [id]);
}

async function contarCursosActivosEnAula(id) {
  const filas = await query(
    "SELECT COUNT(*) AS total FROM cursos WHERE id_aula = ? AND estado = 'activo'",
    [id]
  );
  return Number(filas[0].total);
}

export {
  listarAulas, obtenerAula, altaAula, modificarAula, desactivarAula, contarCursosActivosEnAula
};
