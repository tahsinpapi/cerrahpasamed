-- Blocked emails: a list of addresses that may not use the site.
-- Run this once in the Supabase SQL editor. Safe to run more than once.
--
-- How to use it (Table Editor -> schema "admin" -> table "blocked_emails"):
--   * Insert a row with the email (and an optional reason) to block it.
--       - Nobody can sign up with that email any more.
--       - If an account with that email already exists, it is banned and logged out
--         (it may take up to about an hour for an already open page to notice).
--   * Delete the row to unblock it. An account that was banned this way is un-banned.
-- Upper/lower case does not matter.
--
-- The list lives in the "admin" schema, which the website's API does not expose, so only you
-- (the project owner) can see or change it.

create schema if not exists admin;
revoke all on schema admin from public, anon, authenticated;

create table if not exists admin.blocked_emails (
  email      text primary key check (email = lower(btrim(email)) and email like '%@%'),
  reason     text,
  created_at timestamptz not null default now()
);
revoke all on admin.blocked_emails from public, anon, authenticated;

-- Emails are stored in lower case, so "Ali@X.com" and "ali@x.com" are the same entry.
create or replace function admin.normalize_blocked_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.email := lower(btrim(new.email));
  return new;
end;
$$;

drop trigger if exists blocked_emails_normalize on admin.blocked_emails;
create trigger blocked_emails_normalize
  before insert or update of email on admin.blocked_emails
  for each row execute function admin.normalize_blocked_email();

-- 1. Refuse sign-ups (and email changes) to a blocked address.
create or replace function admin.refuse_blocked_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null
     and exists (select 1 from admin.blocked_emails b where b.email = lower(btrim(new.email))) then
    raise exception 'blocked email' using errcode = 'P0001', hint = 'This email address is blocked.';
  end if;
  return new;
end;
$$;
revoke execute on function admin.refuse_blocked_email() from public, anon, authenticated;

drop trigger if exists refuse_blocked_email on auth.users;
create trigger refuse_blocked_email
  before insert or update of email on auth.users
  for each row execute function admin.refuse_blocked_email();

-- 2. Ban (or un-ban) an existing account when its email is added to (or removed from) the list.
create or replace function admin.sync_blocked_email_ban()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    if tg_op in ('INSERT', 'UPDATE') then
      update auth.users set banned_until = 'infinity'
        where lower(email) = new.email;
      delete from auth.sessions
        where user_id in (select id from auth.users where lower(email) = new.email);
    end if;
    if tg_op in ('DELETE', 'UPDATE') then
      if tg_op = 'DELETE' or old.email <> new.email then
        update auth.users set banned_until = null
          where lower(email) = old.email and banned_until = 'infinity';
      end if;
    end if;
  exception when insufficient_privilege then
    -- Some projects do not let SQL change accounts. New sign-ups are still refused;
    -- ban an existing account from Authentication -> Users -> Ban user instead.
    raise warning 'Could not ban/un-ban the existing account automatically: %', sqlerrm;
  end;
  return coalesce(new, old);
end;
$$;
revoke execute on function admin.sync_blocked_email_ban() from public, anon, authenticated;

drop trigger if exists blocked_emails_sync_ban on admin.blocked_emails;
create trigger blocked_emails_sync_ban
  after insert or update or delete on admin.blocked_emails
  for each row execute function admin.sync_blocked_email_ban();
