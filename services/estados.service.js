import { query } from "../db/mariadb.js";

function comprobarBaseDatos() {
  return query("SELECT 1");
}

export { comprobarBaseDatos };
