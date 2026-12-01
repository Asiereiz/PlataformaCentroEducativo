import { Router } from "express";
import * as usuariosService from "../services/usuarios.service.js";

const router = Router();

router.post("/", async (req, res) => {
  const error = validarRegistro(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const email = String(req.body.email).trim().toLowerCase();

  try {
    if (await usuariosService.obtenerUsuarioPorEmail(email)) {
      return res.status(400).json({ error: "Ya existe un usuario con ese correo" });
    }

    const id_usuario = await usuariosService.altaUsuario({
      nombre: String(req.body.nombre).trim(),
      email,
      password: String(req.body.password),
      rol: esAdmin(req) ? req.body.rol || "alumno" : "alumno",
      activo: esAdmin(req) ? leerActivo(req.body.activo) : undefined
    });
    return res.status(201).json({ id_usuario });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Ya existe un usuario con ese correo" });
    }
    console.error("Error en BD:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.post("/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!email || !password) {
    return res.status(400).json({ error: "Faltan el correo o la contraseña" });
  }

  try {
    const usuario = await usuariosService.obtenerUsuarioPorEmail(email);

    if (!usuario || usuario.password !== password) {
      return res.status(401).json({ error: "Correo o contraseña incorrectos" });
    }

    if (Number(usuario.activo) !== 1) {
      return res.status(403).json({ error: "Tu cuenta está inactiva. Por favor, contacta con el administrador." });
    }

    const datos = {
      id_usuario: usuario.id_usuario,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol
    };

    req.session.regenerate(errorSesion => {
      if (errorSesion) {
        console.error("Error de sesión:", errorSesion);
        return res.status(500).json({ error: "Error interno del servidor" });
      }
      req.session.usuario = datos;
      return res.json(datos);
    });
  } catch (err) {
    console.error("Error en BD:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.get("/sesion", (req, res) => {
  if (!req.session.usuario) {
    return res.status(401).json({ error: "No has iniciado sesión" });
  }
  return res.json(req.session.usuario);
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ ok: true });
  });
});

router.get("/", async (req, res) => {
  const { rol } = req.query;
  if (rol !== undefined && !["admin", "alumno"].includes(rol)) {
    return res.status(400).json({ error: "El filtro rol debe ser admin o alumno" });
  }

  try {
    res.json(await usuariosService.listarUsuarios(rol));
  } catch (err) {
    console.error("Error en BD:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (validarId(id)) {
    return res.status(400).json({ error: validarId(id) });
  }

  try {
    const usuario = await usuariosService.obtenerUsuario(id);
    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }
    res.json(usuario);
  } catch (err) {
    console.error("Error en BD:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const error = validarId(id) || validarPerfil(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const email = String(req.body.email).trim().toLowerCase();

  try {
    const existente = await usuariosService.obtenerUsuario(id);
    if (!existente) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const activo = leerActivo(req.body.activo);
    if (activo === 0 && existente.rol === "admin") {
      return res.status(400).json({ error: "No se puede desactivar a un administrador" });
    }

    const rol = req.body.rol || undefined;
    if (rol === "alumno" && existente.rol === "admin" && (await usuariosService.contarAdministradoresActivos()) <= 1) {
      return res.status(400).json({ error: "No se puede quitar el rol al único administrador" });
    }

    const otro = await usuariosService.obtenerUsuarioPorEmail(email);
    if (otro && otro.id_usuario !== id) {
      return res.status(400).json({ error: "Ya existe un usuario con ese correo" });
    }

    await usuariosService.modificarUsuario(id, { nombre: String(req.body.nombre).trim(), email, rol, activo });
    if (req.body.password) {
      await usuariosService.actualizarPassword(id, String(req.body.password));
    }
    return res.json({ id_usuario: id });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Ya existe un usuario con ese correo" });
    }
    console.error("Error en BD:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (validarId(id)) {
    return res.status(400).json({ error: validarId(id) });
  }
  if (!req.body || leerActivo(req.body.activo) !== 0 || req.body.activo === "") {
    return res.status(400).json({ error: "Solo se puede desactivar un usuario (activo: 0)" });
  }

  try {
    const existente = await usuariosService.obtenerUsuario(id);
    if (!existente) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }
    if (existente.rol === "admin") {
      return res.status(400).json({ error: "No se puede desactivar a un administrador" });
    }

    await usuariosService.desactivarUsuario(id);
    return res.json({ id_usuario: id, activo: 0 });
  } catch (err) {
    console.error("Error en BD:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

export default router;

function esAdmin(req) {
  return req.session.usuario?.rol === "admin";
}

function validarId(id) {
  if (!Number.isSafeInteger(id) || id < 1) {
    return "El identificador del usuario no es válido";
  }
  return null;
}

function leerActivo(valor) {
  if (valor === undefined || valor === "") {
    return undefined;
  }
  return Number(valor);
}

function validarActivo(datos) {
  if (datos.activo !== undefined && !["0", "1"].includes(String(datos.activo))) {
    return "El campo activo debe ser 0 o 1";
  }
  return null;
}

function validarRol(datos) {
  if (datos.rol !== undefined && datos.rol !== "" && !["admin", "alumno"].includes(datos.rol)) {
    return "El rol debe ser admin o alumno";
  }
  return null;
}

function validarPerfil(datos) {
  if (!datos || !String(datos.nombre ?? "").trim() || !String(datos.email ?? "").trim()) {
    return "Faltan datos obligatorios del usuario";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(datos.email).trim())) {
    return "El correo electrónico no es válido";
  }
  if (datos.password && String(datos.password).length < 8) {
    return "La contraseña debe tener al menos 8 caracteres";
  }
  return validarActivo(datos) || validarRol(datos);
}

function validarRegistro(datos) {
  if (!datos || !String(datos.nombre ?? "").trim() || !String(datos.email ?? "").trim() || !datos.password) {
    return "Faltan datos obligatorios del usuario";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(datos.email).trim())) {
    return "El correo electrónico no es válido";
  }
  if (String(datos.password).length < 8) {
    return "La contraseña debe tener al menos 8 caracteres";
  }
  return validarActivo(datos) || validarRol(datos);
}
