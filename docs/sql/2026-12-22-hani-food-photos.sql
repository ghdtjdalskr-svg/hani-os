-- 맛집 사진 비공개 보관함. 기존 표, 기존 보관함, hani_state는 건드리지 않습니다.
-- 회장님 계정만 읽기/올리기/지우기 가능. 이미 있으면 아무것도 바꾸지 않고 멈춥니다.
-- 파일 경로: <계정 id>/<맛집 id>/<사진 id> (큰 사진), 끝에 -s가 붙으면 카드용 작은 사진.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hani-food-photos', 'hani-food-photos', false, 409600, array['image/webp', 'image/jpeg']);

create policy hani_food_photos_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'hani-food-photos' and (select auth.uid()) = 'e1c08077-6c94-4652-b017-3760f42aa1ad'::uuid
    and coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') = 'false'
    and name ~ '^e1c08077-6c94-4652-b017-3760f42aa1ad/[^/]+/[0-9a-f-]{36}(-s)?$');

create policy hani_food_photos_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'hani-food-photos' and (select auth.uid()) = 'e1c08077-6c94-4652-b017-3760f42aa1ad'::uuid
    and coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') = 'false'
    and name ~ '^e1c08077-6c94-4652-b017-3760f42aa1ad/[^/]+/[0-9a-f-]{36}(-s)?$');

create policy hani_food_photos_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'hani-food-photos' and (select auth.uid()) = 'e1c08077-6c94-4652-b017-3760f42aa1ad'::uuid
    and coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') = 'false'
    and name ~ '^e1c08077-6c94-4652-b017-3760f42aa1ad/[^/]+/[0-9a-f-]{36}(-s)?$');
-- UPDATE 정책 없음: 한 번 올린 사진은 덮어쓸 수 없습니다. anon 정책 없음.
commit;
