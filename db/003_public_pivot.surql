-- Public AI-lab pivot: provenance, avatars, model runs, remove groups.
DEFINE FIELD IF NOT EXISTS source ON submission TYPE string DEFAULT "public";
DEFINE FIELD IF NOT EXISTS session_type ON submission TYPE string DEFAULT "home";
DEFINE FIELD IF NOT EXISTS consent_version ON submission TYPE option<string>;

DEFINE FIELD IF NOT EXISTS avatar_seed ON user TYPE option<string>;
DEFINE FIELD IF NOT EXISTS avatar_config ON user TYPE option<string>;
DEFINE FIELD IF NOT EXISTS locale ON user TYPE option<string>;

DEFINE TABLE IF NOT EXISTS model_run SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS user ON model_run TYPE record<user>;
DEFINE FIELD IF NOT EXISTS name ON model_run TYPE string;
DEFINE FIELD IF NOT EXISTS preset ON model_run TYPE string;
DEFINE FIELD IF NOT EXISTS params ON model_run TYPE int;
DEFINE FIELD IF NOT EXISTS dataset_size ON model_run TYPE int;
DEFINE FIELD IF NOT EXISTS accuracy ON model_run TYPE float;
DEFINE FIELD IF NOT EXISTS created_at ON model_run TYPE datetime DEFAULT time::now();
DEFINE INDEX IF NOT EXISTS model_run_accuracy ON model_run FIELDS accuracy;
DEFINE INDEX IF NOT EXISTS model_run_user ON model_run FIELDS user, created_at;

REMOVE FIELD IF EXISTS group_id ON user;
REMOVE FIELD IF EXISTS group_code ON user;
REMOVE TABLE IF EXISTS group;
