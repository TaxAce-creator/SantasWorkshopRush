CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS game_state (
 id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id=1), rnd INTEGER NOT NULL DEFAULT 0 CHECK (rnd BETWEEN 0 AND 5),
 phase TEXT NOT NULL DEFAULT 'intro' CHECK (phase IN ('intro','ready','drawing','voting','results','ended')),
 opened_at TIMESTAMPTZ, expires_at TIMESTAMPTZ,
 round_seconds INTEGER NOT NULL DEFAULT 300 CHECK (round_seconds BETWEEN 60 AND 900),
 awarded BOOLEAN NOT NULL DEFAULT FALSE,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO game_state(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS players(name TEXT PRIMARY KEY, team INTEGER NOT NULL CHECK(team BETWEEN 1 AND 3), pin_hash TEXT NOT NULL);
-- One row per unlock question: round, item position, accepted answers separated by |
CREATE TABLE IF NOT EXISTS unlock_answers(rnd INTEGER NOT NULL, idx INTEGER NOT NULL, answer TEXT NOT NULL, PRIMARY KEY(rnd,idx));
-- How many items each team has unlocked in each round
CREATE TABLE IF NOT EXISTS team_progress(rnd INTEGER NOT NULL, team INTEGER NOT NULL CHECK(team BETWEEN 1 AND 3), unlocked INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(rnd,team));
CREATE TABLE IF NOT EXISTS unlock_log(
 id BIGSERIAL PRIMARY KEY, rnd INTEGER NOT NULL, team INTEGER NOT NULL, idx INTEGER NOT NULL, name TEXT NOT NULL,
 answer TEXT NOT NULL, correct BOOLEAN NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS unlock_log_idx ON unlock_log(rnd,id);
CREATE TABLE IF NOT EXISTS strokes(
 id BIGSERIAL PRIMARY KEY, rnd INTEGER NOT NULL, team INTEGER NOT NULL CHECK(team BETWEEN 1 AND 3), name TEXT NOT NULL,
 cid TEXT NOT NULL, data JSONB NOT NULL, deleted BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS strokes_idx ON strokes(rnd,team,id);
CREATE TABLE IF NOT EXISTS votes(rnd INTEGER NOT NULL, voter TEXT NOT NULL REFERENCES players(name), team INTEGER NOT NULL CHECK(team BETWEEN 1 AND 3), PRIMARY KEY(rnd,voter));
CREATE TABLE IF NOT EXISTS awards(rnd INTEGER NOT NULL, team INTEGER NOT NULL CHECK(team BETWEEN 1 AND 3), points INTEGER NOT NULL, PRIMARY KEY(rnd,team));

-- Atomic answer check: the team row lock means two teammates answering together unlock only one item.
CREATE OR REPLACE FUNCTION submit_unlock(p_name TEXT,p_idx INTEGER,p_answer TEXT) RETURNS JSONB LANGUAGE plpgsql AS $$
DECLARE g game_state%ROWTYPE; p players%ROWTYPE; tp team_progress%ROWTYPE; expected TEXT; norm TEXT; ok BOOLEAN; total INTEGER;
BEGIN
 SELECT * INTO g FROM game_state WHERE id=1;
 IF g.phase <> 'drawing' THEN RETURN jsonb_build_object('ok',false,'message','The workshop is not open. Wait for the Game Master.'); END IF;
 IF clock_timestamp() >= g.expires_at THEN RETURN jsonb_build_object('ok',false,'message','Time is up.'); END IF;
 SELECT * INTO p FROM players WHERE name=p_name;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'message','Unrecognized participant.'); END IF;
 INSERT INTO team_progress(rnd,team) VALUES(g.rnd,p.team) ON CONFLICT DO NOTHING;
 SELECT * INTO tp FROM team_progress WHERE rnd=g.rnd AND team=p.team FOR UPDATE;
 SELECT COUNT(*) INTO total FROM unlock_answers WHERE rnd=g.rnd;
 IF tp.unlocked >= total THEN RETURN jsonb_build_object('ok',false,'stale',true,'message','Everything is unlocked. Keep drawing!'); END IF;
 IF p_idx IS DISTINCT FROM tp.unlocked THEN RETURN jsonb_build_object('ok',false,'stale',true,'message','A teammate already solved that one. Try the next question!'); END IF;
 SELECT answer INTO expected FROM unlock_answers WHERE rnd=g.rnd AND idx=tp.unlocked;
 norm := upper(regexp_replace(coalesce(p_answer,''),'[^a-zA-Z0-9]','','g'));
 ok := norm <> '' AND EXISTS (SELECT 1 FROM unnest(string_to_array(expected,'|')) a WHERE upper(regexp_replace(a,'[^a-zA-Z0-9]','','g')) = norm);
 INSERT INTO unlock_log(rnd,team,idx,name,answer,correct) VALUES(g.rnd,p.team,tp.unlocked,p.name,left(coalesce(p_answer,''),100),ok);
 IF NOT ok THEN RETURN jsonb_build_object('ok',false,'message','Not quite. Try again!'); END IF;
 UPDATE team_progress SET unlocked=unlocked+1 WHERE rnd=g.rnd AND team=p.team;
 RETURN jsonb_build_object('ok',true,'message','Unlocked! Your whole team can use it now.');
END $$;

CREATE OR REPLACE FUNCTION reset_workshop() RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM game_state WHERE id=1 FOR UPDATE;
  DELETE FROM awards; DELETE FROM votes; DELETE FROM strokes; DELETE FROM unlock_log; DELETE FROM team_progress;
  UPDATE game_state SET rnd=0,phase='intro',opened_at=NULL,expires_at=NULL,awarded=FALSE,updated_at=NOW() WHERE id=1;
END $$;
