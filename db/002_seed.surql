UPSERT campaign:classic SET slug = 'classic-baseline', title = 'Classic baseline', mode = 'classic', split = 'enrich', target_total = 2000, status = 'active', model_feedback = true, leaderboard = true;
UPSERT campaign:italic SET slug = 'italic-week1', title = 'Italic week 1', mode = 'daily', style = 'italic', split = 'enrich', target_total = 500, status = 'active';
UPSERT campaign:tiny SET slug = 'tiny-week1', title = 'Tiny week 1', mode = 'daily', style = 'tiny', split = 'enrich', target_total = 500, status = 'active';
UPSERT campaign:boss SET slug = 'boss-hard-negatives', title = 'Boss · hard negatives', mode = 'boss', split = 'enrich', target_total = 200, status = 'active';
UPSERT campaign:test1 SET slug = 'test-set-1', title = 'Test set 1', mode = 'classic', split = 'test1', target_total = 300, status = 'closed', model_feedback = false, leaderboard = false;
UPSERT campaign:test2 SET slug = 'test-set-2', title = 'Test set 2 · final', mode = 'classic', split = 'test2', target_total = 300, status = 'scheduled', model_feedback = false, leaderboard = false;
UPSERT model_version:v1 SET version = 'v1', path = '/models/v1', accuracy = 0.0, active = true;
