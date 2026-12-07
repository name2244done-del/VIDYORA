create index if not exists referral_attributions_affiliate_id_idx
  on app_private.referral_attributions (affiliate_id);
create index if not exists referral_attributions_affiliate_link_id_idx
  on app_private.referral_attributions (affiliate_link_id);
create index if not exists referral_attributions_course_id_idx
  on app_private.referral_attributions (course_id);
