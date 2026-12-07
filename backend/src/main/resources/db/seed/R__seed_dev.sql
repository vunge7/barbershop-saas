-- Dados de desenvolvimento e testes: 2 tenants de exemplo.
-- Migração repetível: tem de ser idempotente (ON CONFLICT DO NOTHING).

INSERT INTO tenant (id, name, tax_id, phone, plan, status)
VALUES ('11111111-1111-1111-1111-111111111111', 'Barbearia Estilo', '5000000001', '+244 923 000 001', 'MVP', 'ACTIVE'),
       ('22222222-2222-2222-2222-222222222222', 'Salão Beleza Kianda', '5000000002', '+244 923 000 002', 'MVP', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

-- Utilizadores de teste (o id coincide com o id do utilizador no realm Keycloak)
INSERT INTO app_user (id, tenant_id, auth_id, name, email)
VALUES ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'António Mendes', 'socio1@estilo.ao'),
       ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000002', 'Bruno Neto', 'socio2@estilo.ao'),
       ('aaaaaaaa-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000003', 'Carla Domingos', 'gerente@estilo.ao'),
       ('aaaaaaaa-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000004', 'Delfina Sousa', 'caixa@estilo.ao'),
       ('aaaaaaaa-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000005', 'Edson Paulo', 'barbeiro@estilo.ao'),
       ('bbbbbbbb-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-000000000001', 'Filomena Quissanga', 'socio1@kianda.ao'),
       ('bbbbbbbb-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-000000000002', 'Gaspar Lukamba', 'socio2@kianda.ao'),
       ('bbbbbbbb-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-000000000003', 'Helena Tavares', 'gerente@kianda.ao'),
       ('bbbbbbbb-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-000000000004', 'Inês Cardoso', 'caixa@kianda.ao'),
       ('bbbbbbbb-0000-0000-0000-000000000005', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-000000000005', 'Joana Muondo', 'cabeleireira@kianda.ao')
ON CONFLICT (id) DO NOTHING;

INSERT INTO user_role (user_id, role)
VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'PARTNER'),
       ('aaaaaaaa-0000-0000-0000-000000000002', 'PARTNER'),
       ('aaaaaaaa-0000-0000-0000-000000000003', 'MANAGER'),
       ('aaaaaaaa-0000-0000-0000-000000000004', 'CASHIER'),
       ('aaaaaaaa-0000-0000-0000-000000000005', 'PROFESSIONAL'),
       ('bbbbbbbb-0000-0000-0000-000000000001', 'PARTNER'),
       ('bbbbbbbb-0000-0000-0000-000000000002', 'PARTNER'),
       ('bbbbbbbb-0000-0000-0000-000000000003', 'MANAGER'),
       ('bbbbbbbb-0000-0000-0000-000000000004', 'CASHIER'),
       ('bbbbbbbb-0000-0000-0000-000000000005', 'PROFESSIONAL')
ON CONFLICT DO NOTHING;
