# SOLUTION DESIGN DOCUMENT (SDD) — App de Gestión y Gala de Premios de Equipo de Fútbol

## 1. Visión General y Stack Tecnológico
Aplicación web full-stack responsive para gestionar las estadísticas anuales de un equipo de fútbol amateur y realizar una gala de premiación/votación en vivo estilo **Kahoot** (pantalla proyectada + celulares de los jugadores).

- **Framework:** Next.js (App Router, TypeScript).
- **Estilos y Animaciones:** Tailwind CSS + `lucide-react` + `framer-motion` + `canvas-confetti`.
- **Base de Datos:** PostgreSQL en **Neon** (`@neondatabase/serverless`). Priorizar SQL parametrizado limpio o Drizzle ORM ligero para mínimo overhead en serverless.
- **QR en Vivo:** `qrcode.react`.
- **Despliegue:** Vercel (`DATABASE_URL` y `ADMIN_PIN` como variables de entorno).

---

## 2. Dirección de Arte, UI/UX y Animaciones
- **Estética ("Broadcast Deportivo Nocturno"):**
  - Tema oscuro (*Dark Mode* por defecto): fondo `slate-950` / `#090D16`, tarjetas con *glassmorphism* sutil (`bg-slate-900/70 backdrop-blur-md border-slate-800`).
  - Paleta de acentos: Verde cancha (`#10B981` / `emerald-500`) para acciones principales y goles; Dorado (`#F59E0B` / `amber-400`) para MVP y podios; Rojo/Naranja (`#EF4444`) para tarjetas y categoría "Bidón"; Cian (`#06B6D4`) para "Revelación".
  - Tipografía: `Plus Jakarta Sans` o `Inter` para interfaz, y `Oswald` o `Barlow Condensed` con `tabular-nums` para dorsales, marcadores y métricas grandes.
- **Animaciones Clave (`framer-motion`):**
  - **Cards de Jugadores (Estilo FIFA/FC Ultimate Team):** Brillo sutil al interactuar y contadores animados de goles/partidos al abrir el perfil.
  - **Transiciones en Votación (`AnimatePresence`):** Transición elástica automática en los celulares cuando el Admin cambia el estado o la categoría de la gala.
  - **Pantalla Proyectada (`/proyectar`):**
    - Chips de participantes que entran al lobby con efecto *spring*.
    - Barra de progreso en vivo de votos recibidos (`X / Y votos`) con brillo dinámico.
    - **Revelación de ganadores:** Cuenta regresiva `3... 2... 1...`, barras que crecen escalonadamente y disparo de `canvas-confetti` al anunciar el 1.º puesto.
  - **Selector Top 5 Penales:** Reordenamiento animado (`layout` animations) al asignar puestos del 1.º al 5.º.

---

## 3. Esquema de Base de Datos (PostgreSQL - Neon)

```sql
CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  nickname VARCHAR(60),
  number INT,
  position VARCHAR(30), -- 'Arquero' | 'Defensor' | 'Mediocampista' | 'Delantero'
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  match_date DATE NOT NULL,
  opponent VARCHAR(100) NOT NULL,
  goals_for INT NOT NULL DEFAULT 0,
  goals_against INT NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_stats (
  id SERIAL PRIMARY KEY,
  match_id INT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id INT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  played BOOLEAN NOT NULL DEFAULT TRUE,
  goals INT NOT NULL DEFAULT 0,
  assists INT NOT NULL DEFAULT 0,
  yellow_cards INT NOT NULL DEFAULT 0,
  red_cards INT NOT NULL DEFAULT 0,
  UNIQUE(match_id, player_id)
);

CREATE TABLE IF NOT EXISTS voting_sessions (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  title VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'LOBBY', -- 'LOBBY' | 'VOTING' | 'RESULTS' | 'FINISHED'
  current_category VARCHAR(30) DEFAULT 'MVP', -- 'MVP' | 'BIDON' | 'REVELACION' | 'PENALES'
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS session_participants (
  id SERIAL PRIMARY KEY,
  session_id INT NOT NULL REFERENCES voting_sessions(id) ON DELETE CASCADE,
  voter_token VARCHAR(100) NOT NULL,
  display_name VARCHAR(60) NOT NULL,
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(session_id, voter_token)
);

CREATE TABLE IF NOT EXISTS votes (
  id SERIAL PRIMARY KEY,
  session_id INT NOT NULL REFERENCES voting_sessions(id) ON DELETE CASCADE,
  category VARCHAR(30) NOT NULL, -- 'MVP' | 'BIDON' | 'REVELACION' | 'PENALES'
  voter_token VARCHAR(100) NOT NULL, -- Anónimo: NO cruzar con display_name en resultados
  player_id INT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  points INT NOT NULL DEFAULT 1, -- 1 para voto simple; 5, 4, 3, 2, 1 para PENALES
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(session_id, category, voter_token, points)
);