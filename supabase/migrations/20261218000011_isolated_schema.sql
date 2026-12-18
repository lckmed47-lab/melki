-- =====================================================================
--  11 · MELKI ينتقل إلى مشروع Supabase الموحّد (qbhqtkxpqjdqctmqnmza) في schema: melki
--  الطريقة: تُطبَّق migrations 01→10 كما هي على public الفارغة في المشروع المضيف،
--  ثم تنقل أداة الـ hub كل شيء إلى melki وتعيد كتابة الدوال وتضيف العزل:
--    - سياسة RESTRICTIVE "app_isolation" على كل جدول (المستخدم يجب أن يكون عضواً في melki)
--    - trigger إنشاء الملف الشخصي على auth.users يعمل فقط لمستخدمي melki
--    - buckets التخزين مسجّلة باسم melki (لا يصل إليها مستخدمو التطبيقات الأخرى)
--  من الآن: كل migration جديدة تكتب داخل melki.<table> (وليس public)،
--  وإذا أضفت جدولاً جديداً أنهِ الملف بـ:  select shared.isolate_schema('melki');
-- =====================================================================
select shared.adopt_public('melki');
insert into shared.buckets (bucket_id, app) values
  ('listing-photos', 'melki'), ('listing-docs', 'melki'), ('identity', 'melki')
on conflict do nothing;
