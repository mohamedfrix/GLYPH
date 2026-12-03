-- GLYPH · initial schema · SurrealDB 4
DEFINE TABLE IF NOT EXISTS user SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS google_sub ON user TYPE string;
DEFINE FIELD IF NOT EXISTS email ON user TYPE string;
DEFINE FIELD IF NOT EXISTS name ON user TYPE string;
DEFINE FIELD IF NOT EXISTS avatar_url ON user TYPE option<string>;
DEFINE FIELD IF NOT EXISTS group_id ON user TYPE option<record<group>>;
DEFINE FIELD IF NOT EXISTS role ON user TYPE string DEFAULT "player";
DEFINE FIELD IF NOT EXISTS xp ON user TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS streak ON user TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS last_day ON user TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS created_at ON user TYPE datetime DEFAULT time::now();
DEFINE INDEX IF NOT EXISTS user_google ON user FIELDS google_sub UNIQUE;
DEFINE INDEX IF NOT EXISTS user_xp ON user FIELDS xp;

DEFINE TABLE IF NOT EXISTS group SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS name ON group TYPE string;
DEFINE FIELD IF NOT EXISTS code ON group TYPE string;
DEFINE FIELD IF NOT EXISTS color ON group TYPE string DEFAULT "yellow";

DEFINE TABLE IF NOT EXISTS campaign SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS slug ON campaign TYPE string;
DEFINE FIELD IF NOT EXISTS title ON campaign TYPE string;
DEFINE FIELD IF NOT EXISTS mode ON campaign TYPE string;
DEFINE FIELD IF NOT EXISTS style ON campaign TYPE option<string>;
DEFINE FIELD IF NOT EXISTS split ON campaign TYPE string DEFAULT "enrich";
DEFINE FIELD IF NOT EXISTS target_total ON campaign TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS starts_at ON campaign TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS ends_at ON campaign TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS status ON campaign TYPE string DEFAULT "draft";
DEFINE FIELD IF NOT EXISTS model_feedback ON campaign TYPE bool DEFAULT true;
DEFINE FIELD IF NOT EXISTS leaderboard ON campaign TYPE bool DEFAULT true;
DEFINE INDEX IF NOT EXISTS campaign_slug ON campaign FIELDS slug UNIQUE;

DEFINE TABLE IF NOT EXISTS round SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS user ON round TYPE record<user>;
DEFINE FIELD IF NOT EXISTS mode ON round TYPE string;
DEFINE FIELD IF NOT EXISTS campaign ON round TYPE option<record<campaign>>;
DEFINE FIELD IF NOT EXISTS started_at ON round TYPE datetime DEFAULT time::now();
DEFINE FIELD IF NOT EXISTS finished_at ON round TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS accepted ON round TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS skipped ON round TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS bonus ON round TYPE int DEFAULT 0;

DEFINE TABLE IF NOT EXISTS submission SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS user ON submission TYPE record<user>;
DEFINE FIELD IF NOT EXISTS round ON submission TYPE option<record<round>>;
DEFINE FIELD IF NOT EXISTS campaign ON submission TYPE option<record<campaign>>;
DEFINE FIELD IF NOT EXISTS label ON submission TYPE int;
DEFINE FIELD IF NOT EXISTS style ON submission TYPE option<string>;
DEFINE FIELD IF NOT EXISTS style_verified ON submission TYPE bool DEFAULT false;
DEFINE FIELD IF NOT EXISTS split ON submission TYPE string DEFAULT "enrich";
DEFINE FIELD IF NOT EXISTS strokes ON submission TYPE array DEFAULT [];
DEFINE FIELD IF NOT EXISTS ink_ratio ON submission TYPE float DEFAULT 0;
DEFINE FIELD IF NOT EXISTS bbox ON submission TYPE option<object>;
DEFINE FIELD IF NOT EXISTS skew_deg ON submission TYPE float DEFAULT 0;
DEFINE FIELD IF NOT EXISTS stroke_width_px ON submission TYPE float DEFAULT 0;
DEFINE FIELD IF NOT EXISTS components ON submission TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS key_28 ON submission TYPE option<string>;
DEFINE FIELD IF NOT EXISTS key_112 ON submission TYPE option<string>;
DEFINE FIELD IF NOT EXISTS phash ON submission TYPE option<string>;
DEFINE FIELD IF NOT EXISTS status ON submission TYPE string DEFAULT "pending";
DEFINE FIELD IF NOT EXISTS pointer_type ON submission TYPE option<string>;
DEFINE FIELD IF NOT EXISTS duration_ms ON submission TYPE int DEFAULT 0;
DEFINE FIELD IF NOT EXISTS created_at ON submission TYPE datetime DEFAULT time::now();
DEFINE INDEX IF NOT EXISTS submission_campaign_label ON submission FIELDS campaign, label;
DEFINE INDEX IF NOT EXISTS submission_user_created ON submission FIELDS user, created_at;
DEFINE INDEX IF NOT EXISTS submission_split_label ON submission FIELDS split, label;
DEFINE INDEX IF NOT EXISTS submission_phash ON submission FIELDS phash;

DEFINE TABLE IF NOT EXISTS vote SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS submission ON vote TYPE record<submission>;
DEFINE FIELD IF NOT EXISTS user ON vote TYPE record<user>;
DEFINE FIELD IF NOT EXISTS label ON vote TYPE int;
DEFINE FIELD IF NOT EXISTS created_at ON vote TYPE datetime DEFAULT time::now();

DEFINE TABLE IF NOT EXISTS boss_day SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS date ON boss_day TYPE string;
DEFINE FIELD IF NOT EXISTS target_digit ON boss_day TYPE int;
DEFINE FIELD IF NOT EXISTS model_version ON boss_day TYPE option<string>;
DEFINE FIELD IF NOT EXISTS threshold ON boss_day TYPE float DEFAULT 0.35;

DEFINE TABLE IF NOT EXISTS model_version SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS version ON model_version TYPE string;
DEFINE FIELD IF NOT EXISTS path ON model_version TYPE string;
DEFINE FIELD IF NOT EXISTS accuracy ON model_version TYPE option<float>;
DEFINE FIELD IF NOT EXISTS trained_at ON model_version TYPE option<datetime>;
DEFINE FIELD IF NOT EXISTS active ON model_version TYPE bool DEFAULT false;

DEFINE TABLE IF NOT EXISTS xp_event SCHEMAFULL;
DEFINE FIELD IF NOT EXISTS user ON xp_event TYPE record<user>;
DEFINE FIELD IF NOT EXISTS amount ON xp_event TYPE int;
DEFINE FIELD IF NOT EXISTS reason ON xp_event TYPE string;
DEFINE FIELD IF NOT EXISTS ref ON xp_event TYPE option<string>;
DEFINE FIELD IF NOT EXISTS created_at ON xp_event TYPE datetime DEFAULT time::now();
