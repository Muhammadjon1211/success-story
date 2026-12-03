import pg from 'pg'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set (see .env.example)')
  process.exit(1)
}

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 8 })

// return DATE columns as plain YYYY-MM-DD strings, never shifted by timezone
pg.types.setTypeParser(1082, (v) => v)

/** Creates the tables on first start; safe to run every time. */
export async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      full_name          text NOT NULL,
      nickname           text NOT NULL,
      group_name         text NOT NULL,
      birth_year         int  CHECK (birth_year BETWEEN 1900 AND 2100),
      city               text,
      photo              text,
      interviews         int  CHECK (interviews >= 0),
      offers             int  CHECK (offers >= 0 AND offers <= interviews),
      course_finished_at date,
      hired_at           date NOT NULL,
      company            text,
      role               text,
      telegram           text,
      instagram          text,
      linkedin           text,
      youtube            text,
      gender             text CHECK (gender IN ('male', 'female')),
      created_at         timestamptz NOT NULL DEFAULT now(),
      updated_at         timestamptz NOT NULL DEFAULT now(),
      UNIQUE (group_name, nickname)
    );
    CREATE INDEX IF NOT EXISTS students_hired_at_idx ON students (hired_at);

    -- empty gender = guessed from the name (server/gender.ts)
    ALTER TABLE students ADD COLUMN IF NOT EXISTS gender text CHECK (gender IN ('male', 'female'));

    -- the city used to be where someone was born; it is now the city they work in (values kept)
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = current_schema() AND table_name = 'students' AND column_name = 'birth_city') THEN
        ALTER TABLE students RENAME COLUMN birth_city TO city;
      END IF;
    END $$;

    -- these may be unknown ("No data yet"); empty means unknown
    ALTER TABLE students
      ALTER COLUMN city DROP NOT NULL,
      ALTER COLUMN interviews DROP NOT NULL, ALTER COLUMN interviews DROP DEFAULT,
      ALTER COLUMN offers DROP NOT NULL, ALTER COLUMN offers DROP DEFAULT,
      ALTER COLUMN course_finished_at DROP NOT NULL;

    -- age used to be stored; it is now worked out from birth_year
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = current_schema() AND table_name = 'students' AND column_name = 'age') THEN
        ALTER TABLE students ADD COLUMN IF NOT EXISTS birth_year int;
        UPDATE students SET birth_year = extract(year FROM now())::int - age WHERE birth_year IS NULL;
        ALTER TABLE students ADD CONSTRAINT students_birth_year_check CHECK (birth_year BETWEEN 1900 AND 2100);
        ALTER TABLE students DROP COLUMN age;
      END IF;
    END $$;
    ALTER TABLE students ALTER COLUMN birth_year DROP NOT NULL;

    CREATE TABLE IF NOT EXISTS admins (
      id            serial PRIMARY KEY,
      nickname      text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      created_at    timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash text PRIMARY KEY,
      admin_id   int NOT NULL REFERENCES admins (id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL
    );
  `)
}
