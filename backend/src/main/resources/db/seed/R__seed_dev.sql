-- Dados de desenvolvimento e testes: 2 tenants de exemplo.
-- Migração repetível: tem de ser idempotente (ON CONFLICT DO NOTHING).

INSERT INTO tenant (id, name, tax_id, phone, plan, status)
VALUES ('11111111-1111-1111-1111-111111111111', 'Barbearia Estilo', '5000000001', '+244 923 000 001', 'MVP', 'ACTIVE'),
       ('22222222-2222-2222-2222-222222222222', 'Salão Beleza Kianda', '5000000002', '+244 923 000 002', 'MVP', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;
