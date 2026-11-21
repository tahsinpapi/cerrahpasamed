-- Who watched how much of each lecture video.
-- Run this once in the Supabase SQL editor. Afterwards open Table Editor, pick the "admin" schema
-- in the schema dropdown, and open "video_watch" (one row per person per video) or
-- "video_watch_summary" (one row per person).
--
-- Nothing new is stored: the site already saves each user's watch progress (the furthest point
-- reached, in percent) inside study_progress.sb -> 'vw'. These are views that read it, so they are
-- always up to date.
--
-- Privacy: the views live in their own "admin" schema, which the website's API does not expose, and
-- the anon/authenticated roles get no access. Only you (the project owner) can see them in the dashboard.

create schema if not exists admin;
revoke all on schema admin from public, anon, authenticated;

create or replace view admin.video_watch as
with titles(slug, title, course, minutes) as (
  values
    ('electrical-activity-of-the-heart', 'Electrical Activity of the Heart', 'Physiology', 4),
    ('spread-of-cardiac-excitation', 'Spread of Cardiac Excitation', 'Physiology', 3),
    ('sinus-rhythm-and-abnormal-rhythms', 'Sinus Rhythm & Abnormal Rhythm Production', 'Physiology', 6),
    ('mechanical-events-cardiac-cycle', 'Mechanical Events of the Heart: The Cardiac Cycle', 'Physiology', 7),
    ('pressure-volume-changes-and-heart-sounds', 'Pressure & Volume Changes and Heart Sounds', 'Physiology', 10),
    ('factors-controlling-cardiac-output', 'Factors Controlling Cardiac Output', 'Physiology', 9),
    ('autonomic-nervous-system-physiology', 'Autonomic Nervous System', 'Physiology', 7),
    ('electrocardiography-ecg', 'Electrocardiography (ECG)', 'Physiology', 13),
    ('hemodynamics-of-circulation', 'Hemodynamics of the Circulation', 'Physiology', 7),
    ('neural-regulation-of-arterial-pressure', 'Neural Regulation of Arterial Pressure', 'Physiology', 6),
    ('venous-circulation-and-venous-return', 'Venous Circulation & Venous Return', 'Physiology', 6),
    ('arterial-pressure-and-the-pulse', 'Arterial Pressure & the Pulse', 'Physiology', 7),
    ('capillary-exchange-and-lymphatics', 'Capillaries, Starling Forces & Lymph', 'Physiology', 8),
    ('physiologic-mechanisms-of-shock', 'Physiologic Mechanisms of Shock', 'Physiology', 8),
    ('coronary-circulation', 'Coronary Circulation', 'Physiology', 6),
    ('long-term-regulation-of-arterial-pressure', 'Long-term Regulation of Arterial Pressure', 'Physiology', 6),
    ('local-control-of-blood-flow', 'Local Control of Blood Flow', 'Physiology', 5),
    ('special-circulations', 'Special Circulations', 'Physiology', 9),
    ('blood-pressure-regulation-in-exercise', 'Blood Pressure Regulation in Exercise', 'Physiology', 5),
    ('symptoms-in-cardiology', 'Symptoms in Cardiology', 'Cardiology', 13),
    ('blood-pressure-and-hypertension', 'Blood Pressure and Hypertension', 'Cardiology', 11),
    ('auscultation-of-the-heart', 'Auscultation of the Heart', 'Cardiology', 8),
    ('physical-examination-of-the-heart', 'Physical Examination of the Heart', 'Cardiology', 5),
    ('atherosclerosis-and-risk-factors', 'Atherosclerosis and Risk Factors', 'Cardiology', 9),
    ('acute-coronary-syndromes', 'Acute Coronary Syndromes', 'Cardiology', 9),
    ('heart-failure', 'Heart Failure', 'Cardiology', 8),
    ('pericardial-diseases', 'Pericardial Diseases', 'Cardiology', 8),
    ('valvular-heart-disease', 'Valvular Heart Disease', 'Cardiology', 8),
    ('supraventricular-tachycardia', 'Supraventricular Tachycardia', 'Cardiology', 7),
    ('ventricular-arrhythmias-ecg', 'ECG of Ventricular Arrhythmias', 'Cardiology', 5),
    ('conduction-disturbances-ecg', 'ECG of Conduction Disturbances', 'Cardiology', 6),
    ('diagnostic-methods-in-cardiology', 'Diagnostic Methods in Cardiology', 'Cardiology', 5),
    ('basics-of-ecg', 'Basics of ECG', 'Cardiology', 6),
    ('infective-endocarditis', 'Infective Endocarditis', 'Cardiology', 7),
    ('antiarrhythmic-drugs', 'Antiarrhythmic Drugs', 'Pharmacology', 8),
    ('antihypertensive-drugs', 'Antihypertensive Drugs', 'Pharmacology', 20),
    ('anti-anginal-drugs', 'Anti-Anginal Drugs', 'Pharmacology', 8),
    ('antihyperlipidemic-drugs', 'Antihyperlipidemic Drugs', 'Pharmacology', 8),
    ('drugs-for-heart-failure', 'Drugs for Heart Failure', 'Pharmacology', 8),
    ('raas-kinins-endothelin-and-nitric-oxide', 'RAAS, Kinins, Endothelin and Nitric Oxide', 'Pharmacology', 12),
    ('eicosanoids', 'Eicosanoids', 'Pharmacology', 8),
    ('histamine-and-antihistamines', 'Histamine and Antihistamines', 'Pharmacology', 7),
    ('anticholinergics-and-nicotinic-blockers', 'Anticholinergics and Nicotinic Blockers', 'Pharmacology', 9),
    ('serotonin-agonists-and-antagonists', 'Serotonin: Agonists and Antagonists', 'Pharmacology', 9),
    ('interpreting-scientific-literature', 'Interpreting Scientific Literature', 'Cardiology', 9),
    ('rheumatic-heart-disease', 'Rheumatic Heart Disease', 'Pathology', 4),
    ('endocarditis-pathology', 'Endocarditis in Pathology', 'Pathology', 5),
    ('myocarditis-and-cardiomyopathies', 'Myocarditis and Cardiomyopathies', 'Pathology', 5),
    ('ischemic-heart-disease-and-mi', 'Ischemic Heart Disease and MI', 'Pathology', 7),
    ('pericarditis-and-cardiac-tumors', 'Pericarditis and Cardiac Tumors', 'Pathology', 6),
    ('vascular-tumors-and-tumor-like-lesions', 'Vascular Tumors and Tumor-like Lesions', 'Pathology', 5),
    ('cardiac-dysfunction-and-heart-failure', 'Cardiac Dysfunction and Heart Failure', 'Pathology', 3),
    ('anatomy-of-the-heart', 'Anatomy of the Heart', 'Anatomy', 8),
    ('arteries-head-neck-upper-limb', 'Arteries of the Head, Neck and Upper Limb', 'Anatomy', 13),
    ('veins-thorax-abdomen-pelvis-lower-limb', 'Veins of the Thorax, Abdomen, Pelvis and Lower Limb', 'Anatomy', 8),
    ('arteries-thorax-abdomen', 'Arteries of the Thorax and Abdomen', 'Anatomy', 6),
    ('arteries-pelvis-lower-limb', 'Arteries of the Pelvis and Lower Limb', 'Anatomy', 7),
    ('veins-head-neck-upper-limb', 'Veins of the Head, Neck and Upper Limb', 'Anatomy', 6),
    ('lymphatic-vessels-regional-lymph-nodes', 'Lymphatic Vessels and Regional Lymph Nodes', 'Anatomy', 8),
    ('lymphatic-organs-and-circulation', 'Lymphatic Organs and Lymphatic Circulation', 'Anatomy', 6),
    ('development-of-the-cardiovascular-system', 'Development of the Cardiovascular System', 'Histology & Embryology', 10),
    ('histology-of-the-cardiovascular-system', 'Histology of the Cardiovascular System', 'Histology & Embryology', 9),
    ('pediatric-cardiovascular-examination', 'Pediatric Cardiovascular Examination', 'Pediatrics', 5),
    ('cyanosis-in-children', 'Cyanosis in Children', 'Pediatrics', 7),
    ('congenital-heart-diseases', 'Congenital Heart Diseases', 'Pediatrics', 8),
    ('hypertension-in-childhood', 'Hypertension in Childhood', 'Pediatrics', 6),
    ('biochemistry-of-endothelium', 'Biochemistry of the Endothelium', 'Biochemistry', 8),
    ('cardiac-laboratory-tests', 'Clinical Laboratory Tests in Cardiac Disease', 'Biochemistry', 8),
    ('oedema', 'Oedema', 'Internal Medicine', 6),
    ('lymphoscintigraphy-and-gamma-probe', 'Lymphoscintigraphy and the Surgical Gamma Probe', 'Nuclear Medicine', 5),
    ('myocardial-perfusion-scintigraphy-and-cardiac-pet', 'Myocardial Perfusion Scintigraphy and Cardiac PET', 'Nuclear Medicine', 5),
    ('radiology-of-the-cardiovascular-system', 'Radiology of the Cardiovascular System', 'Radiology', 6),
    ('introduction-to-cardiac-surgery', 'Introduction to Cardiac Surgery', 'Cardiovascular Surgery', 7),
    ('examination-of-arterial-and-venous-disease', 'Examination of Arterial and Venous Disease', 'Cardiovascular Surgery', 6),
    ('effects-of-exercise-on-the-cardiovascular-system', 'Effects of Exercise on the Cardiovascular System', 'Sports Medicine', 4)
)
select
  u.email,
  p.display_name                                  as nickname,
  coalesce(t.course, '?')                         as course,
  coalesce(t.title, w.key)                        as video,
  (w.value)::int                                  as percent_watched,
  ((w.value)::int >= 76)                          as finished,
  t.minutes                                       as video_minutes,
  sp.updated_at                                   as last_saved
from public.study_progress sp
cross join lateral jsonb_each_text(coalesce(sp.sb -> 'vw', '{}'::jsonb)) as w(key, value)
join auth.users u           on u.id = sp.user_id
left join public.profiles p on p.id = sp.user_id
left join titles t          on t.slug = w.key
where w.value ~ '^[0-9]+$';

create or replace view admin.video_watch_summary as
select
  email,
  nickname,
  count(*)                                        as videos_started,
  count(*) filter (where finished)                as videos_finished,
  round(avg(percent_watched))::int                as average_percent,
  round(sum(video_minutes * percent_watched / 100.0))::int as minutes_watched,
  max(last_saved)                                 as last_saved
from admin.video_watch
group by email, nickname;

revoke all on all tables in schema admin from public, anon, authenticated;
