-- Multi-table writes run as functions so each one is a single transaction.
-- They are SECURITY INVOKER (the default) unless noted: RLS still applies.

create function public.save_master_resume(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  uid uuid := auth.uid();
  rid uuid;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;

  insert into public.master_resumes as m
    (user_id, contact, headline, summary, custom_sections, section_order, source_file_path, source_file_name)
  values (uid, coalesce(p -> 'contact', '{}'), coalesce(p ->> 'headline', ''), coalesce(p ->> 'summary', ''),
    coalesce(p -> 'customSections', '[]'), coalesce(p -> 'sectionOrder', '[]'),
    p ->> 'sourceFilePath', p ->> 'sourceFileName')
  on conflict (user_id) do update set
    contact = excluded.contact, headline = excluded.headline, summary = excluded.summary,
    custom_sections = excluded.custom_sections, section_order = excluded.section_order,
    source_file_path = coalesce(excluded.source_file_path, m.source_file_path),
    source_file_name = coalesce(excluded.source_file_name, m.source_file_name)
  returning id into rid;

  delete from public.work_experiences where user_id = uid;
  insert into public.work_experiences (id, user_id, master_resume_id, company, title, location, start_date,
    end_date, is_current, responsibilities, achievements, position)
  select (e ->> 'id')::uuid, uid, rid, e ->> 'company', e ->> 'title', e ->> 'location', e ->> 'startDate',
    e ->> 'endDate', (e ->> 'isCurrent')::boolean,
    array(select jsonb_array_elements_text(e -> 'responsibilities')),
    array(select jsonb_array_elements_text(e -> 'achievements')), n
  from jsonb_array_elements(coalesce(p -> 'experiences', '[]')) with ordinality as x(e, n);

  delete from public.education where user_id = uid;
  insert into public.education (id, user_id, master_resume_id, institution, degree, field, start_date, end_date,
    details, position)
  select (e ->> 'id')::uuid, uid, rid, e ->> 'institution', e ->> 'degree', e ->> 'field', e ->> 'startDate',
    e ->> 'endDate', e ->> 'details', n
  from jsonb_array_elements(coalesce(p -> 'education', '[]')) with ordinality as x(e, n);

  delete from public.skills where user_id = uid;
  insert into public.skills (id, user_id, master_resume_id, name, category, position)
  select (e ->> 'id')::uuid, uid, rid, e ->> 'name', e ->> 'category', n
  from jsonb_array_elements(coalesce(p -> 'skills', '[]')) with ordinality as x(e, n);

  delete from public.projects where user_id = uid;
  insert into public.projects (id, user_id, master_resume_id, name, role, url, description, technologies,
    bullets, position)
  select (e ->> 'id')::uuid, uid, rid, e ->> 'name', e ->> 'role', e ->> 'url', e ->> 'description',
    array(select jsonb_array_elements_text(e -> 'technologies')),
    array(select jsonb_array_elements_text(e -> 'bullets')), n
  from jsonb_array_elements(coalesce(p -> 'projects', '[]')) with ordinality as x(e, n);

  delete from public.certifications where user_id = uid;
  insert into public.certifications (id, user_id, master_resume_id, name, issuer, issue_date, expiry_date, url,
    position)
  select (e ->> 'id')::uuid, uid, rid, e ->> 'name', e ->> 'issuer', e ->> 'issueDate', e ->> 'expiryDate',
    e ->> 'url', n
  from jsonb_array_elements(coalesce(p -> 'certifications', '[]')) with ordinality as x(e, n);

  return rid;
end $$;

-- Saves an approved resume with its first version, ATS analysis and application row.
create function public.save_tailored_resume(p jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare
  uid uuid := auth.uid();
  rid uuid;
  jid uuid := nullif(p ->> 'jobDescriptionId', '')::uuid;
  score int := (p -> 'ats' ->> 'overall')::int;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;

  -- First resume for this job: file the job description in the user's history too.
  if jid is null then
    insert into public.job_descriptions (user_id, job_title, company, url, description, analysis)
    values (uid, p -> 'jobSnapshot' ->> 'jobTitle', p -> 'jobSnapshot' ->> 'company', p -> 'jobSnapshot' ->> 'url',
      p -> 'jobSnapshot' ->> 'description', p -> 'jobSnapshot' -> 'analysis')
    returning id into jid;
  end if;

  insert into public.tailored_resumes (user_id, job_description_id, name, target_company, target_title,
    job_snapshot, career_profile, template, content, confirmed_skills, ats_score)
  values (uid, jid, p ->> 'name', p ->> 'targetCompany', p ->> 'targetTitle', p -> 'jobSnapshot',
    p ->> 'careerProfile', p ->> 'template', p -> 'content', coalesce(p -> 'confirmedSkills', '[]'), score)
  returning id into rid;

  insert into public.resume_versions (user_id, resume_id, version_number, label, template, content, ats_score)
  values (uid, rid, 1, p ->> 'versionLabel', p ->> 'template', p -> 'content', score);

  if score is not null then
    insert into public.ats_analyses (user_id, resume_id, overall_score, result) values (uid, rid, score, p -> 'ats');
  end if;

  if coalesce((p ->> 'trackApplication')::boolean, false) then
    -- Reuse the row created when the job was saved, if it has no resume yet.
    update public.applications set resume_id = rid
    where id = (select id from public.applications
      where user_id = uid and job_description_id = jid and resume_id is null
      order by created_at limit 1);
    if not found then
      insert into public.applications (user_id, job_description_id, resume_id, company, job_title, url)
      values (uid, jid, rid, p ->> 'targetCompany', p ->> 'targetTitle',
        coalesce((select url from public.job_descriptions where id = jid), ''));
    end if;
  end if;
  return rid;
end $$;

-- Snapshots the current state of a resume as its next version.
create function public.create_resume_version(p_resume_id uuid, p_label text) returns public.resume_versions
language plpgsql set search_path = '' as $$
declare
  r public.tailored_resumes;
  v public.resume_versions;
begin
  select * into r from public.tailored_resumes where id = p_resume_id and user_id = auth.uid() for update;
  if not found then raise exception 'resume not found' using errcode = 'P0002'; end if;
  insert into public.resume_versions (user_id, resume_id, version_number, label, template, content, ats_score)
  values (r.user_id, r.id,
    (select coalesce(max(version_number), 0) + 1 from public.resume_versions where resume_id = r.id),
    left(coalesce(p_label, ''), 200), r.template, r.content, r.ats_score)
  returning * into v;
  return v;
end $$;

create function public.dashboard_stats() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'totalResumes', (select count(*) from public.tailored_resumes),
    'totalApplications', (select count(*) from public.applications),
    'averageAtsScore', (select round(avg(ats_score)) from public.tailored_resumes),
    'savedVersions', (select count(*) from public.resume_versions),
    'applicationsByStatus', (select coalesce(jsonb_object_agg(status, n), '{}')
      from (select status, count(*) n from public.applications group by status) s)
  );
$$;

-- SECURITY DEFINER: ai_usage is read-only to users, so they cannot erase their
-- own usage. Calling this directly can only consume the caller's own quota.
create function public.consume_ai_quota(p_operation text, p_daily_limit int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  usage_id uuid;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  if (select count(*) from public.ai_usage where user_id = uid and created_at > now() - interval '24 hours')
     >= p_daily_limit then
    return null;
  end if;
  insert into public.ai_usage (user_id, operation) values (uid, left(p_operation, 60)) returning id into usage_id;
  return usage_id;
end $$;

create function public.record_ai_tokens(p_id uuid, p_model text, p_input int, p_output int) returns void
language sql security definer set search_path = '' as $$
  update public.ai_usage set model = left(p_model, 80), input_tokens = p_input, output_tokens = p_output
  where id = p_id and user_id = auth.uid();
$$;

-- SECURITY DEFINER: users cannot normally touch auth.users. This deletes only the
-- caller's own login; every ResumeIQ row goes with it through the cascades.
create function public.delete_own_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  delete from auth.users where id = auth.uid();
end $$;

do $$
declare f text;
begin
  foreach f in array array['save_master_resume(jsonb)','save_tailored_resume(jsonb)',
    'create_resume_version(uuid,text)','dashboard_stats()','consume_ai_quota(text,int)',
    'record_ai_tokens(uuid,text,int,int)','delete_own_account()']
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
