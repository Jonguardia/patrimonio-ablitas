import { supabase } from "./supabaseClient.js";

// Comprueba que hay una sesion activa; si no, manda a login.html.
// Llamar al principio de cualquier pagina que requiera estar logueado.
export async function exigirSesion() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    window.location.href = "login.html";
    return null;
  }
  return session;
}

export async function cerrarSesion() {
  await supabase.auth.signOut();
  window.location.href = "login.html";
}
