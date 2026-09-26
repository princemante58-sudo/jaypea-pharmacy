-- Roles
INSERT INTO roles (name, description) VALUES
('BOSS', 'Full management access'),
('WORKER', 'Daily pharmacy operations');

-- Core permissions
INSERT INTO permissions (code, description) VALUES
('VIEW_PROFIT', 'View profit reports'),
('MANAGE_WORKERS', 'Create/disable worker accounts'),
('EDIT_PRICE', 'Change medicine prices'),
('VIEW_AUDIT_LOGS', 'View audit logs'),
('MANAGE_SETTINGS', 'Manage pharmacy settings');

-- Grant boss all permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT (SELECT id FROM roles WHERE name = 'BOSS'), id FROM permissions;

-- Default pharmacy settings
INSERT INTO pharmacy_settings (pharmacy_name, phone, email, address)
VALUES ('JAYPEA PHARMACY', '', '', '');

-- Default BOSS account
-- Username: boss | Password: ChangeMe123! (hashed with bcrypt below)
-- ⚠️ CHANGE THIS PASSWORD BEFORE PRODUCTION — see README notes.
INSERT INTO users (username, email, password_hash, role_id, is_active)
VALUES (
  'boss',
  'boss@jaypeapharmacy.local',
  '$2b$12$8K1p/a0dURXAmgH5uNu.k.XQwn4/YT4K9X4o5w0kv0y8u1i9r6b3S', -- placeholder, regenerate — see note below
  (SELECT id FROM roles WHERE name = 'BOSS'),
  true
);

INSERT INTO employees (user_id, first_name, last_name, position, status)
VALUES ((SELECT id FROM users WHERE username = 'boss'), 'Pharmacy', 'Owner', 'Owner', 'ACTIVE');