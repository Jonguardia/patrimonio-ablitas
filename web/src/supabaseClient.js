// Configuracion de conexion a Supabase.
//
// Project URL y anon key se encuentran en Supabase:
//   Project Settings -> API Keys
//
// La "anon key" esta pensada para ser publica (va en el navegador de
// cualquiera que use la web): la proteccion real de los datos la da
// Row Level Security en la base de datos, no el secreto de esta clave.
// NUNCA pongas aqui la "service_role key" ni la contrasena de la base
// de datos: esas si son secretas de verdad.

export const SUPABASE_URL = "https://bjrnqjsxyeqbgrjjqpur.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_9To1eRceXx8F_FKxBzINuQ_JqR_jLKi";

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
