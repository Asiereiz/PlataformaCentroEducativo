import { Router } from "express";
import * as cursosService from "../services/cursos.service.js";
import * as matriculasService from "../services/matriculas.service.js";
import * as usuariosService from "../services/usuarios.service.js";

const router = Router();

const ESTADOS = ["activa", "cancelada"];

router.get("/", async (req, res) => {
  const { usuario, curso, estado } = req.query;

  if (usuario !== undefined && validarId(Number(usuario))) {
    return res.status(400).json({ error: "El filtro usuario no es válido" });
  }
  if (curso !== undefined && validarId(Number(curso))) {
    return res.status(400).json({ error: "El filtro curso no es válido" });
  }
  if (estado !== undefined && !ESTADOS.includes(estado)) {
    return res.status(400).json({ error: "El filtro estado debe ser activa o cancelada" });
  }

  try {
    const matriculas = await matriculasService.listarMatriculas({
      usuario: usuario !== undefined ? Number(usuario) : undefined,
      curso: curso !== undefined ? Number(curso) : undefined,
      estado
    });
    res.json(matriculas);
  } catch (err) {
    console.error("Error en BD:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.post("/", async (req, res) => {
  const error = validarMatricula(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const matricula = datosMatricula(req.body);
  try {
    const incumple = await comprobarReglas(matricula);
    if (incumple) {
      return res.status(400).json({ error: incumple });
    }

    const id_matricula = await matriculasService.altaMatricula(matricula);
    return res.status(201).json({ id_matricula });
  } catch (err) {
    console.error("Error en BD:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const error = validarId(id) || validarMatricula(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const matricula = datosMatricula(req.body);
  try {
    if (!(await matriculasService.obtenerMatricula(id))) {
      return res.status(404).json({ error: "Matrícula no encontrada" });
    }

    const incumple = await comprobarReglas(matricula, id);
    if (incumple) {
      return res.status(400).json({ error: incumple });
    }

    await matriculasService.modificarMatricula(id, matricula);
    return res.json({ id_matricula: id });
  } catch (err) {
    console.error("Error en BD:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (validarId(id)) {
    return res.status(400).json({ error: validarId(id) });
  }
  if (!req.body || !ESTADOS.includes(req.body.estado)) {
    return res.status(400).json({ error: "El estado de la matrícula debe ser activa o cancelada" });
  }

  try {
    const existente = await matriculasService.obtenerMatricula(id);
    if (!existente) {
      return res.status(404).json({ error: "Matrícula no encontrada" });
    }

    if (req.body.estado === "activa") {
      if (existente.estado === "activa") {
        return res.status(400).json({ error: "La matrícula ya está activa" });
      }

      const incumple = await comprobarReglas({
        id_usuario: existente.id_usuario,
        id_curso: existente.id_curso,
        estado: "activa"
      }, id);
      if (incumple) {
        return res.status(400).json({ error: incumple });
      }

      await matriculasService.reactivarMatricula(id);
      return res.json({ id_matricula: id, estado: "activa" });
    }

    await matriculasService.cancelarMatricula(id);
    return res.json({ id_matricula: id, estado: "cancelada" });
  } catch (err) {
    console.error("Error en BD:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

export default router;

function validarId(id) {
  if (!Number.isSafeInteger(id) || id < 1) {
    return "El identificador no es válido";
  }
  return null;
}

function validarMatricula(datos) {
  if (!datos || datos.id_usuario === undefined || datos.id_curso === undefined) {
    return "Faltan datos obligatorios de la matrícula";
  }
  if (validarId(Number(datos.id_usuario)) || validarId(Number(datos.id_curso))) {
    return "El alumno o el curso no son válidos";
  }
  if (datos.estado !== undefined && !ESTADOS.includes(datos.estado)) {
    return "El estado debe ser activa o cancelada";
  }
  if (datos.fecha_matricula !== undefined && datos.fecha_matricula !== "" && !esFecha(datos.fecha_matricula)) {
    return "La fecha de matrícula debe tener el formato AAAA-MM-DD";
  }
  return null;
}

function esFecha(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return false;
  }
  const fecha = new Date(texto + "T00:00:00Z");
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
}

function datosMatricula(datos) {
  return {
    id_usuario: Number(datos.id_usuario),
    id_curso: Number(datos.id_curso),
    fecha_matricula: datos.fecha_matricula ? datos.fecha_matricula : null,
    estado: datos.estado || "activa"
  };
}

async function comprobarReglas(matricula, idActual = 0) {
  const usuario = await usuariosService.obtenerUsuario(matricula.id_usuario);
  if (!usuario) {
    return "Selecciona un alumno válido.";
  }

  const curso = await cursosService.obtenerCurso(matricula.id_curso);
  if (!curso) {
    return "Selecciona un curso válido.";
  }

  if (matricula.estado !== "activa") {
    return null;
  }

  if (curso.estado !== "activo") {
    return "Selecciona un curso activo.";
  }

  if (await matriculasService.existeMatriculaActiva(matricula.id_usuario, matricula.id_curso, idActual)) {
    return "Este usuario ya está matriculado en este curso.";
  }

  const ocupadas = await matriculasService.contarMatriculasActivas(matricula.id_curso, idActual);
  if (ocupadas >= Number(curso.plazas)) {
    return "El curso ya ha alcanzado el número máximo de plazas.";
  }

  return null;
}
