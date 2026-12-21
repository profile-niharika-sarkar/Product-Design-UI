-- Private buckets. Every object lives under "<user id>/...", and the policies
-- below only let a user touch their own folder. Nothing is publicly readable.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('master-resumes', 'master-resumes', false, 5242880, array['application/pdf','text/plain',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('generated-resumes', 'generated-resumes', false, 5242880, array['application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('exported-documents', 'exported-documents', false, 5242880, array['application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "resumeiq owner reads files" on storage.objects for select to authenticated
  using (bucket_id in ('master-resumes','generated-resumes','exported-documents')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumeiq owner adds files" on storage.objects for insert to authenticated
  with check (bucket_id in ('master-resumes','generated-resumes','exported-documents')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumeiq owner replaces files" on storage.objects for update to authenticated
  using (bucket_id in ('master-resumes','generated-resumes','exported-documents')
    and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('master-resumes','generated-resumes','exported-documents')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "resumeiq owner deletes files" on storage.objects for delete to authenticated
  using (bucket_id in ('master-resumes','generated-resumes','exported-documents')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
