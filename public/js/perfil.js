document.addEventListener("DOMContentLoaded", () => {

    mostrarPerfil();

    const formulario = document.getElementById("editProfile");
    if (formulario) {
      formulario.addEventListener("submit", editarPerfil);
    }

});

const PREFIJO_DATOS_PERFIL = "perfil_usuario_";

function leerDatosPerfil(idUsuario) {
  try {
    const guardados = localStorage.getItem(PREFIJO_DATOS_PERFIL + idUsuario);
    return guardados ? JSON.parse(guardados) : {};
  } catch (error) {
    return {};
  }
}

function guardarDatosPerfil(idUsuario, datos) {
  try {
    localStorage.setItem(PREFIJO_DATOS_PERFIL + idUsuario, JSON.stringify(datos));
  } catch (error) {
    console.error("No se pudieron guardar los datos del perfil.", error);
  }
}

function unirNombre(nombre, apellidos) {
  return [nombre, apellidos].filter(texto => texto).join(" ");
}

function separarNombre(usuario) {
  const guardados = leerDatosPerfil(usuario.id_usuario);
  if (unirNombre(guardados.nombre, guardados.apellidos) === usuario.nombre) {
    return { nombre: guardados.nombre || "", apellidos: guardados.apellidos || "" };
  }

  const partes = String(usuario.nombre).trim().split(/\s+/);
  return { nombre: partes[0], apellidos: partes.slice(1).join(" ") };
}

function obtenerUsuarioActual() {
  const idUsuario = sessionStorage.getItem("idUsuario");
  if (!idUsuario) {
    return Promise.reject(new Error("No se encontró el usuario. Cierra sesión y vuelve a iniciar sesión."));
  }
  return peticionApi(`/api/usuarios/${encodeURIComponent(idUsuario)}`);
}

async function mostrarPerfil() {
  const tarjeta = document.getElementById("miperfil");
  if (!tarjeta) {
    return;
  }

  tarjeta.innerHTML = "";

  let usuario;
  try {
    usuario = await obtenerUsuarioActual();
  } catch (error) {
    console.error("No se pudo cargar el perfil.", error);
    tarjeta.textContent = error.message;
    return;
  }

  const { nombre, apellidos } = separarNombre(usuario);
  const telefono = leerDatosPerfil(usuario.id_usuario).telefono || "";

  const detalles = [
    `Nombre: ${nombre}`,
    `Apellidos: ${apellidos || "No indicados"}`,
    `Correo: ${usuario.email}`,
    `Teléfono: ${telefono || "No indicado"}`,
    `Fecha de registro: ${String(usuario.fecha_registro || "").slice(0, 10) || "No disponible"}`
  ];

  detalles.forEach(detalle => {
    const parrafo = document.createElement("p");
    parrafo.textContent = detalle;
    tarjeta.appendChild(parrafo);
  });

  document.getElementById("nombre_editar").value = nombre;
  document.getElementById("apellidos_editar").value = apellidos;
  document.getElementById("telefono_editar").value = telefono;
}

async function editarPerfil(event) {
  event.preventDefault();

  const formulario = document.getElementById("editProfile");
  if (!formulario.checkValidity()) {
    formulario.reportValidity();
    return;
  }

  const nuevaContraseña = document.getElementById("contraseña_editar").value;
  const confirmarContraseña = document.getElementById("confirmarContraseña_editar").value;
  if (nuevaContraseña !== confirmarContraseña) {
    alert("Las contraseñas no coinciden.");
    return;
  }

  if (!confirm("¿Seguro que quieres modificar tu perfil?")) {
    return;
  }

  const nombre = document.getElementById("nombre_editar").value.trim();
  const apellidos = document.getElementById("apellidos_editar").value.trim();
  const telefono = document.getElementById("telefono_editar").value.trim();

  try {
    const usuarioActual = await obtenerUsuarioActual();

    const cambios = {
      nombre: unirNombre(nombre, apellidos),
      email: usuarioActual.email
    };
    if (nuevaContraseña) {
      cambios.password = nuevaContraseña;
    }

    await peticionApi(`/api/usuarios/${encodeURIComponent(usuarioActual.id_usuario)}`, "PUT", cambios);

    guardarDatosPerfil(usuarioActual.id_usuario, { nombre, apellidos, telefono });
    sessionStorage.setItem("usuarioActual", cambios.nombre);
    formulario.reset();
    await mostrarPerfil();
    alert("Perfil actualizado correctamente.");
  } catch (error) {
    console.error("No se pudo actualizar el perfil.", error);
    alert(`No se pudo actualizar el perfil: ${error.message}`);
  }
}
