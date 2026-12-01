import { Router } from "express";

const router = Router();

const paginas = [
  "index", "portal", "login", "registro", "contacto",
  "cursos", "docentes", "aulas", "mis_matriculas", "perfil", "accesibilidad",
  "admin/dashboard", "admin/g-aulas", "admin/g-cursos", "admin/g-docentes",
  "admin/g-matriculas", "admin/g-usuarios", "admin/importar"
];

paginas.forEach(pagina => {
  router.get(`/${pagina}.html`, (req, res) => {
    res.render(pagina);
  });
});

export default router;
