-- v4.61.1 (applied to prod 2026-12-08, data only)
-- Movement gets its own permission so a groom/farrier with horse_care.* sees
-- the farrier list without the lameness log. Every role that had
-- horse_care.view keeps Movement through horse_movement.view.
insert into app_permissions(code,category,name_en,name_ar) values ('horse_movement.view','Horse Health','View movement / lameness log','عرض سجل الحركة والعرج') on conflict (code) do nothing;
insert into role_permissions(role_id,permission_code,allowed)
select rp.role_id,'horse_movement.view',true from role_permissions rp where rp.permission_code='horse_care.view' and rp.allowed
on conflict do nothing;
-- Lakh Singh (groom + farrier): schedule + farrier only, no health/medical/movement.
insert into user_permissions(user_id,permission_code,allowed) values
('fcdc280d-44ec-4105-99cf-b75aa00a704c','horse_movement.view',false),
('fcdc280d-44ec-4105-99cf-b75aa00a704c','horse_health.view',false),
('fcdc280d-44ec-4105-99cf-b75aa00a704c','horse_medical.view',false)
on conflict (user_id,permission_code) do update set allowed=excluded.allowed;
-- Rollback:
-- delete from user_permissions where user_id='fcdc280d-44ec-4105-99cf-b75aa00a704c' and permission_code in ('horse_movement.view','horse_health.view','horse_medical.view');
-- delete from role_permissions where permission_code='horse_movement.view';
-- delete from app_permissions where code='horse_movement.view';
