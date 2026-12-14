-- Extrait du dépôt privé yumaneo-backend : supabase/tests/profiles.test.sql

begin;
select plan(19);

select tests.create_test_user('remplacant_a', 'remplacant');
select tests.create_test_user('etablissement_b', 'etablissement');
select tests.create_test_user('inscrit_sans_role');
select tests.create_test_user('inscrit_role_invalide', 'administrateur');

update public.profiles set first_name = 'Prénom de B' where id = tests.get_user_id('etablissement_b');

-- Sans session, aucun profil lisible

select tests.clear_authentication();

select throws_ok(
  $$ select id from public.profiles $$,
  '42501',
  'permission denied for table profiles',
  'sans session (anon), la lecture de profiles est refusée'
);

select tests.authenticate_as('remplacant_a');

select results_eq(
  $$ select id from public.profiles $$,
  $$ select tests.get_user_id('remplacant_a') $$,
  'un utilisateur connecté lit son propre profil, et seulement lui'
);

-- A ne lit ni ne modifie le profil de B

select is_empty(
  $$ select id from public.profiles where id = tests.get_user_id('etablissement_b') $$,
  'A ne lit pas le profil de B'
);

select isnt_empty(
  $$ select id from public.profiles where id = tests.get_user_id('remplacant_a') $$,
  'A lit son propre profil'
);

update public.profiles set first_name = 'Piraté' where id = tests.get_user_id('etablissement_b');
update public.profiles set first_name = 'Prénom de A' where id = tests.get_user_id('remplacant_a');

reset role;

select is(
  (select first_name from public.profiles where id = tests.get_user_id('etablissement_b')),
  'Prénom de B',
  'la mise à jour du profil de B par A ne touche aucune ligne'
);

select is(
  (select first_name from public.profiles where id = tests.get_user_id('remplacant_a')),
  'Prénom de A',
  'A modifie son propre profil'
);

-- Le rôle n'est pas modifiable par une mise à jour classique

select tests.authenticate_as('remplacant_a');

select throws_ok(
  $$ update public.profiles set role = 'etablissement' where id = tests.get_user_id('remplacant_a') $$,
  '42501',
  'permission denied for table profiles',
  'la mise à jour de role sur son propre profil est refusée'
);

select lives_ok(
  $$ update public.profiles set first_name = 'Prénom modifié' where id = tests.get_user_id('remplacant_a') $$,
  'la mise à jour de first_name sur son propre profil passe'
);

reset role;

select is(
  (select role::text from public.profiles where id = tests.get_user_id('remplacant_a')),
  'remplacant',
  'le rôle reste celui de l''inscription après la tentative de mise à jour'
);

select results_eq(
  $$ select first_name, onboarding_completed from public.profiles
       where id = tests.get_user_id('remplacant_a') $$,
  $$ values ('Prénom modifié', false) $$,
  'first_name porte la nouvelle valeur, onboarding_completed reste à false'
);

-- set_my_role refuse un second appel et une valeur inconnue

select tests.authenticate_as('inscrit_sans_role');

select lives_ok(
  $$ select public.set_my_role('etablissement') $$,
  'set_my_role enregistre le rôle quand il est vide'
);

select is(
  (select role::text from public.profiles where id = tests.get_user_id('inscrit_sans_role')),
  'etablissement',
  'le profil porte le rôle choisi au 1er appel'
);

select throws_ok(
  $$ select public.set_my_role('remplacant') $$,
  '42501',
  'FORBIDDEN',
  'un 2e appel à set_my_role est refusé'
);

select is(
  (select role::text from public.profiles where id = tests.get_user_id('inscrit_sans_role')),
  'etablissement',
  'le rôle ne change pas après le 2e appel refusé'
);

select tests.authenticate_as('inscrit_role_invalide');

select throws_ok(
  $$ select public.set_my_role('administrateur') $$,
  '22P02',
  null,
  'set_my_role refuse une valeur hors de remplacant / etablissement'
);

reset role;

-- Le trigger crée le profil avec le rôle des métadonnées

select is(
  (select count(*)::int from public.profiles
     where id = tests.get_user_id('remplacant_a') and role = 'remplacant'),
  1,
  'le trigger crée le profil avec le rôle remplacant des métadonnées'
);

select is(
  (select count(*)::int from public.profiles
     where id = tests.get_user_id('etablissement_b') and role = 'etablissement'),
  1,
  'le trigger crée le profil avec le rôle etablissement des métadonnées'
);

select is(
  (select count(*)::int from public.profiles
     where id = tests.get_user_id('inscrit_role_invalide') and role is null),
  1,
  'un rôle invalide dans les métadonnées donne un profil sans rôle'
);

select tests.create_test_user('inscrit_oauth_sans_role');

select is(
  (select count(*)::int from public.profiles
     where id = tests.get_user_id('inscrit_oauth_sans_role') and role is null),
  1,
  'sans rôle dans les métadonnées (1er passage OAuth), le profil est créé sans rôle'
);

select * from finish();
rollback;
