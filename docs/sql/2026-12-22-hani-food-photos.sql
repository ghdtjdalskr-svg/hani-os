-- 맛집 사진 비공개 보관함. 기존 표와 hani_state는 건드리지 않습니다.
-- 파일 경로: <계정 id>/<맛집 id>/<사진 id> (큰 사진), 끝에 -s가 붙으면 카드용 작은 사진.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hani-food-photos', 'hani-food-photos', false, 409600, array['image/webp', 'image/jpeg'])
on conflict (id) do nothing;

drop policy if exists hani_food_photos_select_own on storage.objects;
create policy hani_food_photos_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'hani-food-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists hani_food_photos_insert_own on storage.objects;
create policy hani_food_photos_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'hani-food-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists hani_food_photos_delete_own on storage.objects;
create policy hani_food_photos_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'hani-food-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- UPDATE 정책 없음: 한 번 올린 사진은 덮어쓸 수 없습니다. anon 정책 없음.
commit;

-- 확인용(읽기만):
-- select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'hani-food-photos';
-- select policyname, cmd, roles from pg_policies where schemaname = 'storage' and policyname like 'hani_food_photos_%';
