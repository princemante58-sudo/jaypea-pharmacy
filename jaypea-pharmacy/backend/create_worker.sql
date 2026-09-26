INSERT INTO users (username, email, password_hash, role_id, is_active)
VALUES (
  'ama',
  'ama@jaypeapharmacy.local',
  '$2b$12$vHhnipapvmN3R2gf3wToUOn3GLP.bM14.XSlLMILe/zqVGt0zu7N.',
  (SELECT id FROM roles WHERE name = 'WORKER'),
  true
);

INSERT INTO employees (user_id, first_name, last_name, position, status)
VALUES (
  (SELECT id FROM users WHERE username = 'ama'),
  'Ama', 'Worker', 'Sales Assistant', 'ACTIVE'
);
