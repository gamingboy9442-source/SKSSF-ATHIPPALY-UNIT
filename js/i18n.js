/**
 * SKSSF ATHIPPALY UNIT – One Year Kuri (ഒരു വർഷത്തെ കുറി)
 * Internationalization (English default, Malayalam, Tamil) & Bright/Dark Theme Controller
 */
(function (global) {
  'use strict';

  const LANG_KEY = 'skssf_lang';
  const THEME_KEY = 'skssf_theme';
  const SUPPORTED_LANGS = ['en', 'ml', 'ta'];

  const TRANSLATIONS = {
    en: {
      page_title_home: 'SKSSF ATHIPPALY UNIT – One Year Kuri',
      page_title_winners: 'Monthly Winners – SKSSF ATHIPPALY UNIT',
      page_title_admin: 'Admin Dashboard – SKSSF ATHIPPALY UNIT',

      brand_title_default: 'One Year Kuri',
      brand_title_admin: 'One Year Kuri • Admin',
      brand_sub_winners: 'One Year Kuri • Draw History',
      hero_unit_sub: 'Samastha Kerala Sunni Students Federation • Athippaly Unit',
      hero_subtitle: 'A transparent and trusted monthly Kuri system. Track member payments and monthly draw winners in real time.',
      hero_btn_winners: 'View Monthly Winners',
      hero_btn_status: 'Monthly Payment Status',
      hero_year_prefix: 'Year: ',
      hero_amount_prefix: 'Monthly Amount: ',
      hero_month_prefix: 'Current Month: ',

      nav_home: 'Home',
      nav_winners: 'Winners History',
      nav_status: 'Monthly Status',
      nav_contact: 'Contact',
      nav_admin: 'Admin',
      nav_admin_login: 'Admin Login',
      nav_public_home: 'Public Home',
      nav_winners_list: 'Winners List',
      nav_admin_dash: 'Admin Dashboard',
      nav_home_page: 'Home Page',
      nav_admin_panel: 'Admin Panel',

      theme_dark: 'Dark',
      theme_bright: 'Bright',
      theme_toggle_title: 'Switch Bright / Dark theme',
      lang_label: 'Language',

      loading: 'Loading...',
      loading_draw: 'Loading draw details...',
      loading_data: 'Loading details...',
      loading_latest_winner: 'Loading latest winner...',
      refresh_btn: 'Refresh',

      kpi_total_members: 'Total Members',
      kpi_total_members_sub: 'Registered Members',
      kpi_paid_members: 'Paid This Month',
      kpi_paid_sub_suffix: 'Paid up to {month}',
      kpi_pending_members: 'Pending Payments',
      kpi_pending_sub: 'Members with balance due',
      kpi_draws_completed: 'Draws Completed',
      kpi_draws_completed_sub: 'Completed months',

      current_month_status_title: '{month} — Payment List',
      current_month_status_default: 'Current Month Payment List',
      privacy_note: 'For privacy protection, only member names and Member IDs are displayed publicly.',
      paid_members_card: 'Paid Members (PAID)',
      pending_members_card: 'Pending Members (PENDING)',
      people_count: '{count} members',
      no_payments_recorded: 'No payments recorded for this month yet.',
      all_members_paid: 'All members have paid for this month!',
      names_hidden_msg: 'Member names are hidden by admin settings. Totals are shown above.',
      badge_paid: 'PAID',
      badge_pending: 'PENDING',

      recent_winners_title: 'Monthly Draw Winners',
      recent_winners_sub: 'Winners selected in recent monthly draws',
      view_all_winners: 'View All Winners →',
      col_month: 'Month',
      col_winner_name: 'Winner Name',
      col_member_id: 'Member ID',
      col_draw_date: 'Draw Date',
      col_paid: 'Paid',
      col_pending: 'Pending',
      col_progress: 'Progress',
      col_draw_status: 'Draw Status',
      badge_new: 'Latest',
      no_draws_yet: 'No draws completed yet.',
      no_data_available: 'No data available.',
      not_drawn_yet: 'Pending',
      current_month_badge: 'Current',

      monthly_status_title: 'Monthly Payment Status',
      monthly_status_sub: 'Collection progress and draw status for each month',

      contact_title: 'Contact Information',
      contact_sub: 'Contact unit officials for Kuri inquiries and payment support',
      contact_phone_label: 'Unit Contact / Phone',
      contact_email_label: 'Email',
      contact_address_label: 'Address',
      default_contact_person: 'SKSSF Athippaly Unit Committee',
      default_contact_address: 'Athippaly, Kerala',

      footer_home_suffix: 'One Year Kuri',
      footer_admin_suffix: 'One Year Kuri Admin Portal',

      spotlight_update_badge: 'Draw Update',
      spotlight_no_draw_title: '{month} Draw',
      spotlight_no_draw_desc: 'The draw for the current month has not been held yet. The winner will appear here once completed.',
      spotlight_current_winner: '{month} Winner (Current Month)',
      spotlight_latest_winner: 'Latest Winner ({month})',
      spotlight_draw_date: 'Draw Date',
      spotlight_rule: 'Eligibility Rule',
      spotlight_not_drawn_note: 'Draw for {month} has not been completed yet.',
      rule_all_members: 'All Registered Members',
      rule_paid_only: 'Paid Members Only',
      connect_backend_msg: 'Connect backend to load data.',
      data_load_error: 'Error loading data: {msg}',
      load_failed: 'Failed to load details.',

      winners_page_title: 'Previous Month Winners',
      winners_page_subtitle: 'Official list of all completed monthly draw winners. The latest winner is highlighted.',
      winners_print_sub: 'Previous Month Winners (Winner History)',
      winners_completed_title: 'Completed Monthly Draws',
      winners_count_sub: 'Completed draws: {done} / {total}',
      winners_search_ph: 'Search name, ID, or month...',
      btn_csv_download: 'Download CSV',
      btn_print_pdf: 'Print / PDF',
      no_winners_yet_title: 'No draws completed yet',
      no_winners_yet_desc: 'Once the first monthly draw is completed, the winner will be highlighted here.',
      latest_winner_badge: 'Latest Winner',
      draw_date_time_label: 'Draw Date & Time',
      no_winners_found: 'No matching winners found.',
      no_winners_export: 'No winner records available to export.',
      date_prefix: 'Date: ',

      admin_login_title: 'Admin Login',
      label_username: 'Username',
      ph_username: 'e.g. admin',
      label_password: 'Password',
      btn_show: 'Show',
      btn_hide: 'Hide',
      btn_sign_in: 'Sign In',
      btn_signing_in: 'Verifying...',
      admin_login_note: 'Authorized administrators only. All actions are recorded in the Audit Log.',
      auth_badge: 'Authenticated Admin',
      btn_refresh_data: 'Refresh Data',
      btn_logout: 'Logout',
      login_success: 'Signed in successfully.',
      login_failed: 'Sign in failed.',
      logout_done: 'Signed out.',

      tab_dashboard: 'Dashboard (Overview)',
      tab_members: 'Members',
      tab_payments: 'Monthly Payments',
      tab_draw: 'Lucky Draw',
      tab_reports: 'Reports',
      tab_settings: 'Settings & Logs',

      dash_total_members: 'Total Members',
      dash_total_members_sub: 'Total Registered',
      dash_total_collected: 'Collected This Month',
      dash_paid_records: '{count} payments',
      dash_pending_payments: 'Pending Payments',
      dash_pending_sub: 'Up to current month',
      dash_month_stats_sub: '{amount} collected',
      dash_draws_completed: 'Draws Completed',
      dash_draws_sub: 'Monthly Draws Done',

      quick_actions_title: 'Quick Actions',
      qa_add_badge: '+ New Member',
      qa_add_title: 'Add Member',
      qa_add_sub: 'Register with a Unique ID',
      qa_pay_badge: 'Payments',
      qa_pay_title: 'Record Payment',
      qa_pay_sub: 'Update PAID / PENDING',
      qa_draw_badge: 'Lucky Draw',
      qa_draw_title: 'Monthly Draw',
      qa_draw_sub: 'Check eligibility & draw',
      qa_rep_badge: 'PDF / CSV',
      qa_rep_title: 'Monthly Report',
      qa_rep_sub: 'Print & CSV download',

      recent_draws_card: 'Recent Draws',
      btn_draw_page: 'Draw Page',
      col_status: 'Status',
      col_winner: 'Winner',
      recent_audit_card: 'Recent Activity (Audit Log)',
      btn_view_all: 'View All',
      no_logs: 'No audit logs yet.',

      members_mgmt_title: 'Member Management',
      members_count_text: 'Total members: {count} (No member limit)',
      members_search_ph: 'Search name, ID, or phone...',
      btn_export_csv: 'Export CSV',
      btn_add_member: '+ Add Member',
      col_name: 'Name',
      col_phone: 'Phone',
      col_address: 'Address',
      col_actions: 'Actions',
      no_members_found: 'No members found.',
      btn_edit: 'Edit',
      btn_delete: 'Delete',

      modal_add_member: 'Add New Member',
      modal_edit_member: 'Edit Member Details',
      label_member_id: 'Unique Member ID',
      ph_member_id: 'e.g. SK-001 (leave blank to auto-generate)',
      hint_member_id_add: 'Enter a unique ID (e.g. SK-001) or leave blank to auto-generate.',
      hint_member_id_edit: 'Member ID cannot be changed for record integrity.',
      label_member_name: 'Member Name *',
      ph_member_name: 'Full name',
      label_member_phone: 'Phone Number *',
      ph_member_phone: '10-digit mobile number',
      label_member_address: 'Address (Optional)',
      ph_member_address: 'House name / locality (optional)',
      btn_cancel: 'Cancel',
      btn_save: 'Save',
      member_added: 'New member added successfully.',
      member_updated: 'Member details updated.',
      member_deleted: 'Member deleted.',
      save_error: 'Error saving changes.',
      delete_member_title: 'Delete Member?',
      delete_member_msg: 'Are you sure you want to remove "{name}" ({id}) and all their payment records? (Past draw history remains intact.)',
      btn_confirm_delete: 'Yes, Delete',
      no_members_export: 'No members to export.',

      payments_mgmt_title: 'Monthly Payment Management',
      payments_mgmt_sub: 'Select a month and mark member payments as PAID or PENDING.',
      pay_collected_badge: 'Collected: {amount}',
      pay_search_ph: 'Search member...',
      col_amount: 'Amount (₹)',
      col_date: 'Date',
      col_reference: 'Reference / Note',
      col_action: 'Action',
      col_member: 'Member',
      col_updated_by: 'Updated By',
      paid_list_heading: 'PAID MEMBERS LIST',
      pending_list_heading: 'PENDING MEMBERS LIST',
      month_pay_history_title: 'Monthly Payment History',
      btn_mark_paid: 'Mark PAID',
      btn_details: 'Details',
      no_paid_this_month: 'No payments recorded for this month yet.',
      no_pending_this_month: 'All members have paid!',
      no_pay_history: 'No payment history for this month.',
      modal_record_payment: 'Record Payment',
      label_pay_status: 'Payment Status',
      opt_paid: 'PAID',
      opt_pending: 'PENDING',
      label_pay_amount: 'Amount (₹)',
      label_pay_date: 'Payment Date',
      label_pay_ref: 'Reference / Notes',
      ph_pay_ref: 'e.g. GPay #1234 / Cash Receipt',
      btn_update: 'Update',
      payment_marked_paid: 'Payment marked as PAID.',
      payment_saved: 'Payment details saved.',
      no_data_export: 'No records available to export.',

      draw_mgmt_title: 'Monthly Lucky Draw',
      draw_mgmt_sub: 'Server-side random selection. Members who won a draw once cannot participate in subsequent draws, and results cannot be silently altered.',
      draw_rule_banner: 'Draw Eligibility Rule',
      draw_eligible_count: 'Eligible members: {eligible} (Total members: {total})',
      draw_rule_select_label: 'Select Rule:',
      opt_rule_paid: 'Paid Members Only for this month',
      opt_rule_all: 'All Registered Members',
      draw_ready_label: 'Ready for Draw',
      draw_ready_count: '{count} members ready',
      draw_none_eligible: 'No eligible members',
      draw_official_winner: 'OFFICIAL WINNER',
      draw_spinning_label: 'Secure random selection in progress...',
      draw_winner_banner: 'Congratulations! Winner of the Month',
      btn_start_draw: 'Start Draw',
      btn_reset_draw: 'Reset Draw',
      eligible_pool_heading: 'Eligible Members for This Draw',
      no_eligible_badge: 'No eligible members under this rule.',
      draw_excluding_past: 'Excluding previous winners',
      excluded_winners_heading: 'Excluded Previous Winners',
      excluded_winners_note: 'Members who won a previous monthly draw cannot participate in subsequent draws.',
      opt_all_already_won: 'All registered members have already won a draw',
      err_no_eligible_exclude: 'No eligible members remain after excluding previous winners.',
      manual_winner_title: 'Record Past / Manual Winner',
      manual_winner_sub: 'Directly record winners for draws conducted offline or in prior months.',
      label_winner_member: 'Winner Member',
      label_draw_date_opt: 'Draw Date (Optional)',
      ph_manual_date: 'e.g. 10-11-2026 08:00 PM (leave blank for current time)',
      btn_save_manual_winner: 'Save Manual Winner',
      opt_add_members_first: 'Add members first',
      draw_history_title: 'Draw History & Audit Status',
      col_rule_eligible: 'Rule / Eligible',
      draw_meta_line: 'Date & Time: <strong>{dt}</strong> • Eligible: <strong>{count}</strong> • By: <strong>{by}</strong>',
      draw_confirm_title: '{month} — Confirm Draw',
      draw_confirm_msg: 'Rule: {rule} | Eligible members: {count}. Once started, the winner will be saved automatically. Continue?',
      draw_confirm_btn: 'Yes, Start Draw',
      draw_winner_toast: 'Winner: {name} ({id})',
      manual_confirm_title: '{month} — Confirm Winner',
      manual_confirm_msg: 'Record "{name}" ({id}) as the winner for this month?',
      btn_confirm_save: 'Yes, Save',
      manual_saved: 'Winner recorded successfully.',
      delete_draw_title: 'Delete Draw Winner?',
      delete_draw_msg: 'Are you sure you want to delete the winner record "{name}" ({id}) for {month}?',
      draw_deleted: 'Draw record deleted.',
      reset_draw_title: 'Reset Draw?',
      reset_draw_msg: 'Resetting the draw for {month} keeps the old record as RESET in the Audit Log and allows a new draw.',
      reset_draw_confirm: 'Confirm Reset Draw',
      reset_reason_label: 'Reason for reset (logged in Audit Log):',
      reset_reason_ph: 'e.g. Re-draw due to technical error...',
      draw_reset_done: 'Draw reset. History recorded in Audit Log.',
      draw_rule_updated: 'Draw eligibility rule updated.',

      reports_title: 'Monthly Reports',
      reports_sub: 'Select a month to print or export as PDF / CSV.',
      btn_print_save_pdf: 'Print / Save PDF',
      report_preparing: 'Generating report...',
      report_print_sub: '{title} ({year}) — Monthly Report',
      report_generated_at: 'Generated: {dt}',
      report_winner_banner: 'Month Winner: {name}',
      report_no_draw: 'Draw has not been conducted for this month yet.',
      report_load_first: 'Please wait for the report to load first.',
      report_paid_heading: 'Paid Members ({count})',
      report_pending_heading: 'Pending Payments ({count})',
      report_history_heading: 'Payment History',
      report_no_paid: 'No paid members.',
      report_no_pending: 'No pending payments.',
      report_no_history: 'No payment history.',

      settings_title: 'General Settings',
      label_org_name: 'Organization Name',
      label_kuri_title: 'Website Title',
      label_kuri_year: 'Kuri Year',
      label_total_months: 'Total Months',
      label_monthly_amount: 'Monthly Amount (₹)',
      label_current_month: 'Current Month',
      label_draw_rule: 'Draw Eligibility',
      label_contact_person: 'Contact Person / Committee',
      label_contact_phone: 'Phone Number',
      label_contact_email: 'Email',
      label_contact_address: 'Address',
      label_show_public_status: 'Show Paid/Pending member names & IDs on Public Home (phone numbers are always hidden)',
      label_month_names: 'Custom Month Labels',
      btn_save_settings: 'Save Settings',
      settings_saved: 'Settings saved successfully.',

      change_pass_title: 'Change Admin Password (Security)',
      label_cur_pass: 'Current Password',
      label_new_pass: 'New Password (minimum 8 characters)',
      label_confirm_pass: 'Confirm New Password',
      btn_update_pass: 'Update Password',
      pass_mismatch: 'New passwords do not match.',
      pass_updated: 'Password updated securely.',

      audit_logs_title: 'Audit Logs (Latest 100)',
      col_time: 'Time',
      col_admin: 'Admin',
      col_details: 'Details',

      confirm_title: 'Confirmation',
      confirm_msg: 'Do you want to continue?',
      confirm_ok: 'Confirm',
      confirm_reason_err: 'A reason with at least 5 characters is required.',
      storage_warn_title: 'Temporary Serverless Storage Active (Vercel tmp-json)',
      storage_warn_desc: 'Changes saved on Vercel without a connected database may not appear on other devices or survive serverless restarts. Connect Supabase (SUPABASE_URL + SUPABASE_SECRET_KEY) or Upstash Redis in Vercel Settings -> Environment Variables so every update persists permanently everywhere.'
    },

    ml: {
      page_title_home: 'SKSSF ATHIPPALY UNIT – ഒരു വർഷത്തെ കുറി',
      page_title_winners: 'മുൻ മാസങ്ങളിലെ വിജയികൾ – SKSSF ATHIPPALY UNIT',
      page_title_admin: 'അഡ്മിൻ ഡാഷ്‌ബോർഡ് – SKSSF ATHIPPALY UNIT',

      brand_title_default: 'ഒരു വർഷത്തെ കുറി',
      brand_title_admin: 'ഒരു വർഷത്തെ കുറി • അഡ്മിൻ',
      brand_sub_winners: 'ഒരു വർഷത്തെ കുറി • നറുക്കെടുപ്പ് ചരിത്രം',
      hero_unit_sub: 'സമസ്ത കേരള സുന്നി സ്റ്റുഡന്റ്സ് ഫെഡറേഷൻ • അത്തിപ്പള്ളി യൂണിറ്റ്',
      hero_subtitle: 'സുതാര്യവും വിശ്വസ്തവുമായ മാസാന്ത കുറി സംവിധാനം. അംഗങ്ങളുടെ അടവ് വിവരങ്ങളും ഓരോ മാസത്തെയും നറുക്കെടുപ്പ് വിജയികളെയും തത്സമയം അറിയാം.',
      hero_btn_winners: 'മുൻ മാസങ്ങളിലെ വിജയികൾ കാണുക',
      hero_btn_status: 'മാസാന്ത പേയ്മെന്റ് നില',
      hero_year_prefix: 'വർഷം: ',
      hero_amount_prefix: 'പ്രതിമാസ തുക: ',
      hero_month_prefix: 'നടപ്പ് മാസം: ',

      nav_home: 'ഹോം',
      nav_winners: 'വിജയികൾ',
      nav_status: 'മാസാന്ത സ്റ്റാറ്റസ്',
      nav_contact: 'ബന്ധപ്പെടുക',
      nav_admin: 'അഡ്മിൻ',
      nav_admin_login: 'അഡ്മിൻ ലോഗിൻ',
      nav_public_home: 'പബ്ലിക് ഹോം',
      nav_winners_list: 'വിജയികളുടെ പട്ടിക',
      nav_admin_dash: 'അഡ്മിൻ ഡാഷ്‌ബോർഡ്',
      nav_home_page: 'ഹോം പേജ്',
      nav_admin_panel: 'അഡ്മിൻ പാനൽ',

      theme_dark: 'ഡാർക്ക്',
      theme_bright: 'ബ്രൈറ്റ്',
      theme_toggle_title: 'ബ്രൈറ്റ് / ഡാർക്ക് മോഡ് മാറ്റുക',
      lang_label: 'ഭാഷ',

      loading: 'ലോഡ് ചെയ്യുന്നു...',
      loading_draw: 'നറുക്കെടുപ്പ് വിവരം ശേഖരിക്കുന്നു...',
      loading_data: 'വിവരങ്ങൾ ലോഡ് ചെയ്യുന്നു...',
      loading_latest_winner: 'ഏറ്റവും പുതിയ വിജയിയെ ശേഖരിക്കുന്നു...',
      refresh_btn: 'പുതുക്കുക',

      kpi_total_members: 'ആകെ അംഗങ്ങൾ',
      kpi_total_members_sub: 'രജിസ്റ്റർ ചെയ്ത അംഗങ്ങൾ',
      kpi_paid_members: 'ഈ മാസം പണമടച്ചവർ',
      kpi_paid_sub_suffix: '{month} വരെ അടച്ചവർ',
      kpi_pending_members: 'പണമടയ്ക്കാൻ ബാക്കി',
      kpi_pending_sub: 'അടവ് ബാക്കിയുള്ള അംഗങ്ങൾ',
      kpi_draws_completed: 'പൂർത്തിയായ നറുക്കെടുപ്പുകൾ',
      kpi_draws_completed_sub: 'മാസങ്ങളിൽ പൂർത്തിയായത്',

      current_month_status_title: '{month} — അടവ് പട്ടിക',
      current_month_status_default: 'നടപ്പ് മാസത്തെ അടവ് പട്ടിക',
      privacy_note: 'സ്വകാര്യതാ സുരക്ഷയ്ക്കായി അംഗങ്ങളുടെ പേരും അംഗത്വ നമ്പറും മാത്രമാണ് ഇവിടെ പ്രദർശിപ്പിക്കുന്നത്.',
      paid_members_card: 'പണമടച്ച അംഗങ്ങൾ (PAID)',
      pending_members_card: 'പണമടയ്ക്കാൻ ബാക്കിയുള്ളവർ (PENDING)',
      people_count: '{count} പേർ',
      no_payments_recorded: 'ഈ മാസം ഇതുവരെ അടവുകൾ രേഖപ്പെടുത്തിയിട്ടില്ല.',
      all_members_paid: 'ഈ മാസം എല്ലാ അംഗങ്ങളും പണമടച്ചു കഴിഞ്ഞു!',
      names_hidden_msg: 'അംഗങ്ങളുടെ പേരുവിവരങ്ങൾ അഡ്മിൻ ക്രമീകരണത്തിൽ മറച്ചിരിക്കുന്നു. ആകെ എണ്ണം മുകളിൽ കാണാം.',
      badge_paid: 'PAID',
      badge_pending: 'PENDING',

      recent_winners_title: 'മാസാന്ത നറുക്കെടുപ്പ് വിജയികൾ',
      recent_winners_sub: 'സമീപ മാസങ്ങളിൽ നറുക്കെടുപ്പിലൂടെ തിരഞ്ഞെടുക്കപ്പെട്ട വിജയികൾ',
      view_all_winners: 'എല്ലാ വിജയികളെയും കാണുക →',
      col_month: 'മാസം',
      col_winner_name: 'വിജയിയുടെ പേര്',
      col_member_id: 'അംഗത്വ നമ്പർ',
      col_draw_date: 'നറുക്കെടുപ്പ് തീയതി',
      col_paid: 'പണമടച്ചവർ',
      col_pending: 'ബാക്കിയുള്ളവർ',
      col_progress: 'പുരോഗതി',
      col_draw_status: 'നറുക്കെടുപ്പ്',
      badge_new: 'പുതിയത്',
      no_draws_yet: 'ഇതുവരെ നറുക്കെടുപ്പുകൾ ഒന്നും പൂർത്തിയായിട്ടില്ല.',
      no_data_available: 'വിവരങ്ങൾ ലഭ്യമല്ല.',
      not_drawn_yet: 'നടന്നിട്ടില്ല',
      current_month_badge: 'നടപ്പ് മാസം',

      monthly_status_title: 'മാസാന്ത പേയ്മെന്റ് നില',
      monthly_status_sub: 'ഓരോ മാസത്തെയും അടവ് പുരോഗതിയും നറുക്കെടുപ്പ് നിലയും',

      contact_title: 'ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ',
      contact_sub: 'കുറിയുമായി ബന്ധപ്പെട്ട സംശയങ്ങൾക്കും അന്വേഷണങ്ങൾക്കും യൂണിറ്റ് ഭാരവാഹികളെ ബന്ധപ്പെടുക',
      contact_phone_label: 'യൂണിറ്റ് കോൺടാക്റ്റ് / ഫോൺ',
      contact_email_label: 'ഇമെയിൽ',
      contact_address_label: 'വിലാസം',
      default_contact_person: 'SKSSF അത്തിപ്പള്ളി യൂണിറ്റ് കമ്മിറ്റി',
      default_contact_address: 'അത്തിപ്പള്ളി, കേരളം',

      footer_home_suffix: 'ഒരു വർഷത്തെ കുറി',
      footer_admin_suffix: 'ഒരു വർഷത്തെ കുറി അഡ്മിൻ പോർട്ടൽ',

      spotlight_update_badge: 'നറുക്കെടുപ്പ് അപ്ഡേറ്റ്',
      spotlight_no_draw_title: '{month} നറുക്കെടുപ്പ്',
      spotlight_no_draw_desc: 'നടപ്പ് മാസത്തെ നറുക്കെടുപ്പ് ഇതുവരെ നടന്നിട്ടില്ല. നറുക്കെടുപ്പിന് ശേഷം വിജയിയെ ഇവിടെ കാണാം.',
      spotlight_current_winner: '{month} വിജയി (നടപ്പ് മാസം)',
      spotlight_latest_winner: 'ഏറ്റവും പുതിയ വിജയി ({month})',
      spotlight_draw_date: 'നറുക്കെടുപ്പ് തീയതി',
      spotlight_rule: 'യോഗ്യതാ നിയമം',
      spotlight_not_drawn_note: '{month} നറുക്കെടുപ്പ് ഇതുവരെ നടന്നിട്ടില്ല.',
      rule_all_members: 'എല്ലാ അംഗങ്ങളും',
      rule_paid_only: 'പണമടച്ചവർ മാത്രം',
      connect_backend_msg: 'ബാക്കെൻഡ് കണക്ട് ചെയ്യുക.',
      data_load_error: 'ഡാറ്റ ലോഡ് ചെയ്യുന്നതിൽ പിശക്: {msg}',
      load_failed: 'വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല.',

      winners_page_title: 'മുൻ മാസങ്ങളിലെ വിജയികൾ',
      winners_page_subtitle: 'പൂർത്തിയായ എല്ലാ മാസാന്ത നറുക്കെടുപ്പ് വിജയികളുടെയും ഔദ്യോഗിക പട്ടിക. ഏറ്റവും പുതിയ വിജയിയെ പ്രത്യേകം അടയാളപ്പെടുത്തിയിരിക്കുന്നു.',
      winners_print_sub: 'മുൻ മാസങ്ങളിലെ വിജയികൾ (Winner History)',
      winners_completed_title: 'പൂർത്തിയായ നറുക്കെടുപ്പുകൾ',
      winners_count_sub: 'ആകെ പൂർത്തിയായ നറുക്കെടുപ്പുകൾ: {done} / {total}',
      winners_search_ph: 'പേര്, ID അല്ലെങ്കിൽ മാസം തിരയുക...',
      btn_csv_download: 'CSV ഡൗൺലോഡ്',
      btn_print_pdf: 'പ്രിന്റ് / PDF',
      no_winners_yet_title: 'ഇതുവരെ നറുക്കെടുപ്പുകൾ പൂർത്തിയായിട്ടില്ല',
      no_winners_yet_desc: 'ആദ്യ മാസത്തെ നറുക്കെടുപ്പ് നടക്കുമ്പോൾ വിജയിയെ ഇവിടെ ഹൈലൈറ്റ് ചെയ്യും.',
      latest_winner_badge: 'ഏറ്റവും പുതിയ വിജയി',
      draw_date_time_label: 'നറുക്കെടുപ്പ് തീയതി & സമയം',
      no_winners_found: 'വിജയികളെ കണ്ടെത്തിയില്ല.',
      no_winners_export: 'ഡൗൺലോഡ് ചെയ്യാൻ വിജയികളുടെ വിവരങ്ങൾ ഇല്ല.',
      date_prefix: 'തീയതി: ',

      admin_login_title: 'അഡ്മിൻ ലോഗിൻ',
      label_username: 'യൂസർനെയിം',
      ph_username: 'ഉദാ: admin',
      label_password: 'പാസ്‌വേഡ്',
      btn_show: 'കാണുക',
      btn_hide: 'മറയ്ക്കുക',
      btn_sign_in: 'ലോഗിൻ ചെയ്യുക',
      btn_signing_in: 'പരിശോധിക്കുന്നു...',
      admin_login_note: 'അംഗീകൃത അഡ്മിനിസ്ട്രേറ്റർമാർക്ക് മാത്രം പ്രവേശനം. എല്ലാ പ്രവർത്തനങ്ങളും Audit Log-ൽ രേഖപ്പെടുത്തുന്നു.',
      auth_badge: 'Authenticated Admin',
      btn_refresh_data: 'ഡാറ്റ പുതുക്കുക',
      btn_logout: 'ലോഗൗട്ട്',
      login_success: 'വിജയകരമായി ലോഗിൻ ചെയ്തു.',
      login_failed: 'ലോഗിൻ പരാജയപ്പെട്ടു.',
      logout_done: 'ലോഗൗട്ട് ചെയ്തു.',

      tab_dashboard: 'ഡാഷ്‌ബോർഡ്',
      tab_members: 'അംഗങ്ങൾ',
      tab_payments: 'മാസാന്ത അടവുകൾ',
      tab_draw: 'നറുക്കെടുപ്പ്',
      tab_reports: 'റിപ്പോർട്ടുകൾ',
      tab_settings: 'ക്രമീകരണങ്ങൾ & ലോഗ്',

      dash_total_members: 'ആകെ അംഗങ്ങൾ',
      dash_total_members_sub: 'ആകെ രജിസ്റ്റർ ചെയ്തവർ',
      dash_total_collected: 'ഈ മാസം ലഭിച്ച തുക',
      dash_paid_records: '{count} പേയ്മെന്റുകൾ',
      dash_pending_payments: 'ബാക്കിയുള്ള അടവുകൾ',
      dash_pending_sub: 'നടപ്പ് മാസം വരെയുള്ളത്',
      dash_month_stats_sub: '{amount} ലഭിച്ചു',
      dash_draws_completed: 'പൂർത്തിയായ നറുക്കെടുപ്പ്',
      dash_draws_sub: 'പൂർത്തിയായ മാസങ്ങൾ',

      quick_actions_title: 'വേഗത്തിലുള്ള നടപടികൾ',
      qa_add_badge: '+ പുതിയ അംഗം',
      qa_add_title: 'അംഗത്തെ ചേർക്കുക',
      qa_add_sub: 'Unique ID നൽകി രജിസ്റ്റർ ചെയ്യാം',
      qa_pay_badge: 'അടവുകൾ',
      qa_pay_title: 'പേയ്മെന്റ് രേഖപ്പെടുത്തുക',
      qa_pay_sub: 'PAID / PENDING അപ്ഡേറ്റ്',
      qa_draw_badge: 'നറുക്കെടുപ്പ്',
      qa_draw_title: 'മാസാന്ത നറുക്കെടുപ്പ്',
      qa_draw_sub: 'യോഗ്യരെ പരിശോധിച്ച് നറുക്കെടുക്കാം',
      qa_rep_badge: 'PDF / CSV',
      qa_rep_title: 'മാസാന്ത റിപ്പോർട്ട്',
      qa_rep_sub: 'പ്രിന്റ് & CSV ഡൗൺലോഡ്',

      recent_draws_card: 'സമീപകാല നറുക്കെടുപ്പുകൾ',
      btn_draw_page: 'നറുക്കെടുപ്പ് പേജ്',
      col_status: 'നില',
      col_winner: 'വിജയി',
      recent_audit_card: 'സമീപകാല പ്രവർത്തനങ്ങൾ',
      btn_view_all: 'എല്ലാം കാണുക',
      no_logs: 'ലോഗുകൾ ഇല്ല.',

      members_mgmt_title: 'അംഗങ്ങളുടെ പട്ടിക',
      members_count_text: 'ആകെ അംഗങ്ങൾ: {count} (അംഗസംഖ്യയ്ക്ക് പരിധിയില്ല)',
      members_search_ph: 'പേര്, ID അല്ലെങ്കിൽ ഫോൺ തിരയുക...',
      btn_export_csv: 'CSV എക്സ്പോർട്ട്',
      btn_add_member: '+ പുതിയ അംഗം',
      col_name: 'പേര്',
      col_phone: 'ഫോൺ',
      col_address: 'വിലാസം',
      col_actions: 'നടപടികൾ',
      no_members_found: 'അംഗങ്ങളെ കണ്ടെത്തിയില്ല.',
      btn_edit: 'എഡിറ്റ്',
      btn_delete: 'നീക്കം ചെയ്യുക',

      modal_add_member: 'പുതിയ അംഗത്തെ ചേർക്കുക',
      modal_edit_member: 'അംഗത്തിന്റെ വിവരങ്ങൾ എഡിറ്റ് ചെയ്യുക',
      label_member_id: 'അംഗത്വ നമ്പർ (Unique Member ID)',
      ph_member_id: 'ഉദാ: SK-001 (ശൂന്യമാക്കിയാൽ ഓട്ടോ-ജനറേറ്റ് ആകും)',
      hint_member_id_add: 'തനതായ ID നൽകുക (ഉദാ: SK-001) അല്ലെങ്കിൽ ഓട്ടോ-ജനറേറ്റ് ആകാൻ ഒഴിച്ചിടുക.',
      hint_member_id_edit: 'അക്കൗണ്ട് സുരക്ഷയ്ക്കായി Member ID മാറ്റാനാവില്ല.',
      label_member_name: 'അംഗത്തിന്റെ പേര് *',
      ph_member_name: 'മുഴുവൻ പേര്',
      label_member_phone: 'ഫോൺ നമ്പർ *',
      ph_member_phone: '10 അക്ക മൊബൈൽ നമ്പർ',
      label_member_address: 'വിലാസം (ഐച്ഛികം)',
      ph_member_address: 'വീട്ടുപേര് / സ്ഥലം (നിർബന്ധമില്ല)',
      btn_cancel: 'റദ്ദാക്കുക',
      btn_save: 'സേവ് ചെയ്യുക',
      member_added: 'പുതിയ അംഗത്തെ വിജയകരമായി ചേർത്തു.',
      member_updated: 'അംഗത്തിന്റെ വിവരങ്ങൾ അപ്ഡേറ്റ് ചെയ്തു.',
      member_deleted: 'അംഗത്തെ നീക്കം ചെയ്തു.',
      save_error: 'സേവ് ചെയ്യുന്നതിൽ പിശക്.',
      delete_member_title: 'അംഗത്തെ നീക്കം ചെയ്യണോ?',
      delete_member_msg: '"{name}" ({id}) എന്ന അംഗത്തെയും അവരുടെ പേയ്മെന്റ് രേഖകളെയും നീക്കം ചെയ്യാൻ ഉറപ്പാണോ? (മുൻപ് നേടിയ നറുക്കെടുപ്പ് ചരിത്രം സുരക്ഷിതമായി നിലനിൽക്കും).',
      btn_confirm_delete: 'അതെ, നീക്കം ചെയ്യുക',
      no_members_export: 'എക്സ്പോർട്ട് ചെയ്യാൻ അംഗങ്ങളില്ല.',

      payments_mgmt_title: 'മാസാന്ത അടവ് മാനേജ്‌മെന്റ്',
      payments_mgmt_sub: 'മാസം തിരഞ്ഞെടുത്ത് അംഗങ്ങളുടെ അടവ് PAID അല്ലെങ്കിൽ PENDING ആയി രേഖപ്പെടുത്തുക.',
      pay_collected_badge: 'ലഭിച്ച തുക: {amount}',
      pay_search_ph: 'അംഗത്തെ തിരയുക...',
      col_amount: 'തുക (₹)',
      col_date: 'തീയതി',
      col_reference: 'റഫറൻസ് / കുറിപ്പ്',
      col_action: 'നടപടി',
      col_member: 'അംഗം',
      col_updated_by: 'അപ്ഡേറ്റ് ചെയ്തത്',
      paid_list_heading: 'പണമടച്ച അംഗങ്ങൾ (PAID)',
      pending_list_heading: 'പണമടയ്ക്കാൻ ബാക്കി (PENDING)',
      month_pay_history_title: 'ഈ മാസത്തെ അടവ് ചരിത്രം',
      btn_mark_paid: 'PAID ആക്കുക',
      btn_details: 'വിശദമായി',
      no_paid_this_month: 'ഈ മാസം ഇതുവരെ ആരും പണമടച്ചിട്ടില്ല.',
      no_pending_this_month: 'എല്ലാ അംഗങ്ങളും പണമടച്ചു കഴിഞ്ഞു!',
      no_pay_history: 'ഈ മാസത്തെ അടവ് ചരിത്രം ലഭ്യമല്ല.',
      modal_record_payment: 'അടവ് രേഖപ്പെടുത്തുക',
      label_pay_status: 'നില (Status)',
      opt_paid: 'PAID (പണമടച്ചു)',
      opt_pending: 'PENDING (ബാക്കി)',
      label_pay_amount: 'തുക (₹)',
      label_pay_date: 'അടച്ച തീയതി',
      label_pay_ref: 'റഫറൻസ് / കുറിപ്പ്',
      ph_pay_ref: 'ഉദാ: GPay #1234 / Cash Receipt',
      btn_update: 'അപ്ഡേറ്റ് ചെയ്യുക',
      payment_marked_paid: 'പേയ്മെന്റ് PAID ആയി രേഖപ്പെടുത്തി.',
      payment_saved: 'അടവ് വിവരങ്ങൾ സേവ് ചെയ്തു.',
      no_data_export: 'എക്സ്പോർട്ട് ചെയ്യാൻ വിവരങ്ങളില്ല.',

      draw_mgmt_title: 'മാസാന്ത നറുക്കെടുപ്പ്',
      draw_mgmt_sub: 'സെർവർ-തല റാൻഡം തിരഞ്ഞെടുപ്പ്. ഒരു മാസം നറുക്കെടുപ്പ് ലഭിച്ചവർക്ക് പിന്നീട് നറുക്കെടുപ്പിൽ പങ്കെടുക്കാൻ സാധിക്കില്ല.',
      draw_rule_banner: 'നറുക്കെടുപ്പ് യോഗ്യതാ നിയമം',
      draw_eligible_count: 'യോഗ്യരായ അംഗങ്ങൾ: {eligible} (ആകെ അംഗങ്ങൾ: {total})',
      draw_rule_select_label: 'നിയമം തിരഞ്ഞെടുക്കുക:',
      opt_rule_paid: 'ഈ മാസം പണമടച്ച അംഗങ്ങൾ മാത്രം (Paid Only)',
      opt_rule_all: 'രജിസ്റ്റർ ചെയ്ത എല്ലാ അംഗങ്ങളും (All Members)',
      draw_ready_label: 'നറുക്കെടുപ്പിന് തയ്യാർ',
      draw_ready_count: '{count} അംഗങ്ങൾ തയ്യാർ',
      draw_none_eligible: 'യോഗ്യരായ അംഗങ്ങളില്ല',
      draw_official_winner: 'ഔദ്യോഗിക വിജയി (OFFICIAL WINNER)',
      draw_spinning_label: 'സുരക്ഷിത റാൻഡം തിരഞ്ഞെടുപ്പ് നടക്കുന്നു...',
      draw_winner_banner: 'അഭിനന്ദനങ്ങൾ! മാസത്തെ വിജയി',
      btn_start_draw: 'നറുക്കെടുപ്പ് ആരംഭിക്കുക',
      btn_reset_draw: 'നറുക്കെടുപ്പ് റീസെറ്റ് ചെയ്യുക',
      eligible_pool_heading: 'ഈ നറുക്കെടുപ്പിന് യോഗ്യരായ അംഗങ്ങൾ',
      no_eligible_badge: 'ഈ നിയമപ്രകാരം യോഗ്യരായ അംഗങ്ങളില്ല.',
      draw_excluding_past: 'മുൻ വിജയികളെ ഒഴിവാക്കി',
      excluded_winners_heading: 'ഒഴിവാക്കിയ മുൻ വിജയികൾ',
      excluded_winners_note: 'ഒരു മാസം നറുക്കെടുപ്പ് ലഭിച്ചവർക്ക് പിന്നീട് നറുക്കെടുപ്പിൽ പങ്കെടുക്കാൻ സാധിക്കില്ല.',
      opt_all_already_won: 'രജിസ്റ്റർ ചെയ്ത എല്ലാവർക്കും ഇതിനകം നറുക്കെടുപ്പ് ലഭിച്ചു',
      err_no_eligible_exclude: 'മുൻ മാസങ്ങളിൽ വിജയിച്ചവരെ ഒഴിവാക്കിയ ശേഷം യോഗ്യരായ അംഗങ്ങളില്ല.',
      manual_winner_title: 'മുൻപ് നടന്ന നറുക്കെടുപ്പ് വിജയിയെ രേഖപ്പെടുത്തുക',
      manual_winner_sub: 'ഇതിനകം നടന്ന മാസങ്ങളിലെ നറുക്കെടുപ്പ് വിജയികളെ നേരിട്ട് ചേർക്കാം.',
      label_winner_member: 'വിജയിയായ അംഗം',
      label_draw_date_opt: 'നറുക്കെടുപ്പ് തീയതി (ഐച്ഛികം)',
      ph_manual_date: 'ഉദാ: 10-11-2026 08:00 PM (ശൂന്യമാക്കിയാൽ ഇന്നത്തെ സമയം)',
      btn_save_manual_winner: 'വിജയിയെ സേവ് ചെയ്യുക',
      opt_add_members_first: 'ആദ്യം അംഗങ്ങളെ ചേർക്കുക',
      draw_history_title: 'നറുക്കെടുപ്പ് ചരിത്രവും ഓഡിറ്റ് നിലയും',
      col_rule_eligible: 'നിയമം / യോഗ്യർ',
      draw_meta_line: 'തീയതി & സമയം: <strong>{dt}</strong> • യോഗ്യർ: <strong>{count}</strong> • നടത്തിയത്: <strong>{by}</strong>',
      draw_confirm_title: '{month} — നറുക്കെടുപ്പ് സ്ഥിരീകരണം',
      draw_confirm_msg: 'നിയമം: {rule} | യോഗ്യരായ അംഗങ്ങൾ: {count}. നറുക്കെടുപ്പ് ആരംഭിച്ചാൽ വിജയിയെ സ്വയമേവ സേവ് ചെയ്യുന്നതാണ്. തുടരണോ?',
      draw_confirm_btn: 'അതെ, നറുക്കെടുപ്പ് തുടങ്ങുക',
      draw_winner_toast: 'വിജയി: {name} ({id})',
      manual_confirm_title: '{month} — വിജയിയെ സ്ഥിരീകരിക്കുക',
      manual_confirm_msg: '"{name}" ({id}) എന്ന അംഗത്തെ ഈ മാസത്തെ നറുക്കെടുപ്പ് വിജയിയായി രേഖപ്പെടുത്തണോ?',
      btn_confirm_save: 'അതെ, സേവ് ചെയ്യുക',
      manual_saved: 'വിജയിയെ വിജയകരമായി രേഖപ്പെടുത്തി.',
      delete_draw_title: 'നറുക്കെടുപ്പ് വിജയിയെ നീക്കം ചെയ്യണോ?',
      delete_draw_msg: '{month} വിജയിയായ "{name}" ({id}) എന്ന രേഖ പൂർണ്ണമായും നീക്കം ചെയ്യാൻ ഉറപ്പാണോ?',
      draw_deleted: 'നറുക്കെടുപ്പ് രേഖ നീക്കം ചെയ്തു.',
      reset_draw_title: 'നറുക്കെടുപ്പ് റീസെറ്റ് ചെയ്യണോ?',
      reset_draw_msg: '{month} നറുക്കെടുപ്പ് റീസെറ്റ് ചെയ്താൽ പഴയ രേഖ Audit Log-ൽ RESET ആയി സൂക്ഷിക്കുകയും പുതിയ നറുക്കെടുപ്പിന് അനുമതി നൽകുകയും ചെയ്യും.',
      reset_draw_confirm: 'റീസെറ്റ് സ്ഥിരീകരിക്കുക',
      reset_reason_label: 'റീസെറ്റ് ചെയ്യാനുള്ള കാരണം (Audit Log-ൽ രേഖപ്പെടുത്തും):',
      reset_reason_ph: 'ഉദാ: സാങ്കേതിക പിശക് കാരണം പുനർനറുക്കെടുപ്പ്...',
      draw_reset_done: 'നറുക്കെടുപ്പ് റീസെറ്റ് ചെയ്തു. ചരിത്രം Audit Log-ൽ രേഖപ്പെടുത്തി.',
      draw_rule_updated: 'നറുക്കെടുപ്പ് യോഗ്യതാ നിയമം അപ്ഡേറ്റ് ചെയ്തു.',

      reports_title: 'മാസാന്ത റിപ്പോർട്ടുകൾ',
      reports_sub: 'പ്രിന്റ് ചെയ്യാനോ PDF / CSV ആയി ഡൗൺലോഡ് ചെയ്യാനോ മാസം തിരഞ്ഞെടുക്കുക.',
      btn_print_save_pdf: 'പ്രിന്റ് / PDF സേവ്',
      report_preparing: 'റിപ്പോർട്ട് തയ്യാറാക്കുന്നു...',
      report_print_sub: '{title} ({year}) — മാസാന്ത റിപ്പോർട്ട്',
      report_generated_at: 'തയ്യാറാക്കിയ സമയം: {dt}',
      report_winner_banner: 'മാസത്തെ വിജയി: {name}',
      report_no_draw: 'ഈ മാസത്തെ നറുക്കെടുപ്പ് ഇതുവരെ നടന്നിട്ടില്ല.',
      report_load_first: 'റിപ്പോർട്ട് ലോഡ് ചെയ്ത ശേഷം ശ്രമിക്കുക.',
      report_paid_heading: 'പണമടച്ച അംഗങ്ങൾ ({count})',
      report_pending_heading: 'പണമടയ്ക്കാൻ ബാക്കി ({count})',
      report_history_heading: 'പേയ്മെന്റ് ചരിത്രം',
      report_no_paid: 'പണമടച്ച അംഗങ്ങളില്ല.',
      report_no_pending: 'ബാക്കിയുള്ള അംഗങ്ങളില്ല.',
      report_no_history: 'പേയ്മെന്റ് ചരിത്രമില്ല.',

      settings_title: 'കുറി ക്രമീകരണങ്ങൾ',
      label_org_name: 'സംഘടനയുടെ പേര്',
      label_kuri_title: 'വെബ്സൈറ്റ് തലക്കെട്ട്',
      label_kuri_year: 'വർഷം (Kuri Year)',
      label_total_months: 'ആകെ മാസങ്ങൾ',
      label_monthly_amount: 'പ്രതിമാസ തുക (₹)',
      label_current_month: 'നടപ്പ് മാസം',
      label_draw_rule: 'നറുക്കെടുപ്പ് യോഗ്യത',
      label_contact_person: 'ബന്ധപ്പെടേണ്ട വ്യക്തി / കമ്മിറ്റി',
      label_contact_phone: 'ഫോൺ നമ്പർ',
      label_contact_email: 'ഇമെയിൽ',
      label_contact_address: 'വിലാസം',
      label_show_public_status: 'പബ്ലിക് ഹോം പേജിൽ Paid/Pending അംഗങ്ങളുടെ പേരും ID-യും കാണിക്കുക (ഫോൺ നമ്പർ ഒരിക്കലും കാണിക്കില്ല)',
      label_month_names: 'മാസങ്ങളുടെ പേരുകൾ',
      btn_save_settings: 'ക്രമീകരണങ്ങൾ സേവ് ചെയ്യുക',
      settings_saved: 'ക്രമീകരണങ്ങൾ വിജയകരമായി സേവ് ചെയ്തു.',

      change_pass_title: 'അഡ്മിൻ പാസ്‌വേഡ് മാറ്റുക',
      label_cur_pass: 'നിലവിലെ പാസ്‌വേഡ്',
      label_new_pass: 'പുതിയ പാസ്‌വേഡ് (കുറഞ്ഞത് 8 അക്ഷരങ്ങൾ)',
      label_confirm_pass: 'പുതിയ പാസ്‌വേഡ് സ്ഥിരീകരിക്കുക',
      btn_update_pass: 'പാസ്‌വേഡ് അപ്ഡേറ്റ് ചെയ്യുക',
      pass_mismatch: 'പുതിയ പാസ്‌വേഡുകൾ തമ്മിൽ പൊരുത്തപ്പെടുന്നില്ല.',
      pass_updated: 'പാസ്‌വേഡ് സുരക്ഷിതമായി അപ്ഡേറ്റ് ചെയ്തു.',

      audit_logs_title: 'ഓഡിറ്റ് ലോഗുകൾ (ഏറ്റവും പുതിയ 100)',
      col_time: 'സമയം',
      col_admin: 'അഡ്മിൻ',
      col_details: 'വിശദാംശം',

      confirm_title: 'സ്ഥിരീകരണം',
      confirm_msg: 'തുടരണോ?',
      confirm_ok: 'സ്ഥിരീകരിക്കുക',
      confirm_reason_err: 'കുറഞ്ഞത് 5 അക്ഷരങ്ങളുള്ള കാരണം നിർബന്ധമാണ്.',
      storage_warn_title: 'താൽക്കാലിക സെർവർ സ്റ്റോറേജ് (Vercel tmp-json)',
      storage_warn_desc: 'സ്ഥിരമായ ഡാറ്റാബേസ് ബന്ധിപ്പിക്കാത്തതിനാൽ നിങ്ങൾ വരുത്തുന്ന മാറ്റങ്ങൾ മറ്റ് ഉപകരണങ്ങളിൽ ദൃശ്യമാകാനോ ദീർഘകാലം നിലനിൽക്കാനോ സാധ്യതയില്ല. സ്ഥിരമായ ഡാറ്റാ സിങ്കിനായി Vercel Settings-ൽ Supabase (SUPABASE_URL & SUPABASE_SECRET_KEY) അല്ലെങ്കിൽ Upstash Redis ബന്ധിപ്പിക്കുക.'
    },

    ta: {
      page_title_home: 'SKSSF ATHIPPALY UNIT – ஒரு வருட குரி',
      page_title_winners: 'மாதாந்திர வெற்றியாளர்கள் – SKSSF ATHIPPALY UNIT',
      page_title_admin: 'நிர்வாக டாஷ்போர்டு – SKSSF ATHIPPALY UNIT',

      brand_title_default: 'ஒரு வருட குரி',
      brand_title_admin: 'ஒரு வருட குரி • நிர்வாகம்',
      brand_sub_winners: 'ஒரு வருட குரி • குலுக்கல் வரலாறு',
      hero_unit_sub: 'சமஸ்த கேரள சுன்னி மாணவர் கூட்டமைப்பு • அத்திப்பள்ளி யூனிட்',
      hero_subtitle: 'வெளிப்படையான மற்றும் நம்பகமான மாதாந்திர குரி அமைப்பு. உறுப்பினர் கட்டணங்கள் மற்றும் மாதாந்திர வெற்றியாளர்களை உடனுக்குடன் அறியலாம்.',
      hero_btn_winners: 'முந்தைய வெற்றியாளர்கள்',
      hero_btn_status: 'மாதாந்திர கட்டண நிலை',
      hero_year_prefix: 'ஆண்டு: ',
      hero_amount_prefix: 'மாதத் தொகை: ',
      hero_month_prefix: 'நடப்பு மாதம்: ',

      nav_home: 'முகப்பு',
      nav_winners: 'வெற்றியாளர்கள்',
      nav_status: 'மாதாந்திர நிலை',
      nav_contact: 'தொடர்பு',
      nav_admin: 'நிர்வாகம்',
      nav_admin_login: 'நிர்வாக உள்நுழைவு',
      nav_public_home: 'பொது முகப்பு',
      nav_winners_list: 'வெற்றியாளர் பட்டியல்',
      nav_admin_dash: 'நிர்வாக டாஷ்போர்டு',
      nav_home_page: 'முகப்பு பக்கம்',
      nav_admin_panel: 'நிர்வாக பலகை',

      theme_dark: 'இருள்',
      theme_bright: 'ஒளி',
      theme_toggle_title: 'ஒளி / இருள் தீம் மாற்றவும்',
      lang_label: 'மொழி',

      loading: 'ஏற்றப்படுகிறது...',
      loading_draw: 'குலுக்கல் விவரங்கள் ஏற்றப்படுகின்றன...',
      loading_data: 'விவரங்கள் ஏற்றப்படுகின்றன...',
      loading_latest_winner: 'சமீபத்திய வெற்றியாளர் ஏற்றப்படுகிறார்...',
      refresh_btn: 'புதுப்பி',

      kpi_total_members: 'மொத்த உறுப்பினர்கள்',
      kpi_total_members_sub: 'பதிவு செய்த உறுப்பினர்கள்',
      kpi_paid_members: 'இம்மாதம் செலுத்தியவர்கள்',
      kpi_paid_sub_suffix: '{month} வரை செலுத்தியவர்கள்',
      kpi_pending_members: 'நிலுவைத் தொகை',
      kpi_pending_sub: 'செலுத்த வேண்டிய உறுப்பினர்கள்',
      kpi_draws_completed: 'நிறைவடைந்த குலுக்கல்கள்',
      kpi_draws_completed_sub: 'முடிந்த மாதங்கள்',

      current_month_status_title: '{month} — கட்டணப் பட்டியல்',
      current_month_status_default: 'நடப்பு மாத கட்டணப் பட்டியல்',
      privacy_note: 'தனியுரிமை பாதுகாப்புக்காக உறுப்பினர் பெயரும் உறுப்பினர் எண்ணும் மட்டுமே பொதுவில் காட்டப்படும்.',
      paid_members_card: 'கட்டணம் செலுத்தியவர்கள் (PAID)',
      pending_members_card: 'செலுத்த வேண்டியவர்கள் (PENDING)',
      people_count: '{count} நபர்கள்',
      no_payments_recorded: 'இம்மாதத்திற்கான கட்டணங்கள் இன்னும் பதிவு செய்யப்படவில்லை.',
      all_members_paid: 'இம்மாதம் அனைத்து உறுப்பினர்களும் செலுத்திவிட்டனர்!',
      names_hidden_msg: 'உறுப்பினர் பெயர்கள் நிர்வாக அமைப்பில் மறைக்கப்பட்டுள்ளன. மொத்த எண்ணிக்கை மேலே காட்டப்பட்டுள்ளது.',
      badge_paid: 'PAID',
      badge_pending: 'PENDING',

      recent_winners_title: 'மாதாந்திர குலுக்கல் வெற்றியாளர்கள்',
      recent_winners_sub: 'சமீபத்திய மாதங்களில் குலுக்கல் மூலம் தேர்ந்தெடுக்கப்பட்ட வெற்றியாளர்கள்',
      view_all_winners: 'அனைத்து வெற்றியாளர்களையும் காண்க →',
      col_month: 'மாதம்',
      col_winner_name: 'வெற்றியாளர் பெயர்',
      col_member_id: 'உறுப்பினர் எண்',
      col_draw_date: 'குலுக்கல் தேதி',
      col_paid: 'செலுத்தியோர்',
      col_pending: 'நிலுவை',
      col_progress: 'முன்னேற்றம்',
      col_draw_status: 'குலுக்கல் நிலை',
      badge_new: 'புதியது',
      no_draws_yet: 'இதுவரை குலுக்கல்கள் எதுவும் நடைபெறவில்லை.',
      no_data_available: 'தகவல் கிடைக்கவில்லை.',
      not_drawn_yet: 'நடைபெறவில்லை',
      current_month_badge: 'நடப்பு',

      monthly_status_title: 'மாதாந்திர கட்டண நிலை',
      monthly_status_sub: 'ஒவ்வொரு மாதத்தின் வசூல் முன்னேற்றம் மற்றும் குலுக்கல் நிலை',

      contact_title: 'தொடர்பு விவரங்கள்',
      contact_sub: 'குரி தொடர்பான விசாரணைகள் மற்றும் கட்டண தகவல்களுக்கு யூனிட் நிர்வாகிகளைத் தொடர்பு கொள்ளவும்',
      contact_phone_label: 'தொடர்பு / தொலைபேசி',
      contact_email_label: 'மின்னஞ்சல்',
      contact_address_label: 'முகவரி',
      default_contact_person: 'SKSSF அத்திப்பள்ளி யூனிட் கமிட்டி',
      default_contact_address: 'அத்திப்பள்ளி, கேரளா',

      footer_home_suffix: 'ஒரு வருட குரி',
      footer_admin_suffix: 'ஒரு வருட குரி நிர்வாக தளம்',

      spotlight_update_badge: 'குலுக்கல் அறிவிப்பு',
      spotlight_no_draw_title: '{month} குலுக்கல்',
      spotlight_no_draw_desc: 'நடப்பு மாதத்திற்கான குலுக்கல் இன்னும் நடைபெறவில்லை. முடிந்ததும் வெற்றியாளர் இங்கே தோன்றுவார்.',
      spotlight_current_winner: '{month} வெற்றியாளர் (நடப்பு மாதம்)',
      spotlight_latest_winner: 'சமீபத்திய வெற்றியாளர் ({month})',
      spotlight_draw_date: 'குலுக்கல் தேதி',
      spotlight_rule: 'தகுதி விதி',
      spotlight_not_drawn_note: '{month} குலுக்கல் இன்னும் நடைபெறவில்லை.',
      rule_all_members: 'அனைத்து உறுப்பினர்களும்',
      rule_paid_only: 'செலுத்தியவர்கள் மட்டும்',
      connect_backend_msg: 'தரவைப் பெற பின்தளத்தை இணைக்கவும்.',
      data_load_error: 'தரவு ஏற்றுவதில் பிழை: {msg}',
      load_failed: 'விவரங்களை ஏற்ற முடியவில்லை.',

      winners_page_title: 'முந்தைய மாத வெற்றியாளர்கள்',
      winners_page_subtitle: 'நிறைவடைந்த அனைத்து மாதாந்திர குலுக்கல் வெற்றியாளர்களின் அதிகாரப்பூர்வ பட்டியல்.',
      winners_print_sub: 'முந்தைய மாத வெற்றியாளர்கள் (Winner History)',
      winners_completed_title: 'நிறைவடைந்த மாதாந்திர குலுக்கல்கள்',
      winners_count_sub: 'முடிந்த குலுக்கல்கள்: {done} / {total}',
      winners_search_ph: 'பெயர், ID அல்லது மாதம் தேடு...',
      btn_csv_download: 'CSV பதிவிறக்கம்',
      btn_print_pdf: 'அச்சு / PDF',
      no_winners_yet_title: 'இதுவரை குலுக்கல்கள் நடைபெறவில்லை',
      no_winners_yet_desc: 'முதல் மாத குலுக்கல் முடிந்தவுடன் வெற்றியாளர் இங்கே காண்பிக்கப்படுவார்.',
      latest_winner_badge: 'சமீபத்திய வெற்றியாளர்',
      draw_date_time_label: 'குலுக்கல் தேதி & நேரம்',
      no_winners_found: 'வெற்றியாளர்கள் எவரும் கிடைக்கவில்லை.',
      no_winners_export: 'பதிவிறக்கம் செய்ய வெற்றியாளர் விவரங்கள் இல்லை.',
      date_prefix: 'தேதி: ',

      admin_login_title: 'நிர்வாக உள்நுழைவு',
      label_username: 'பயனர் பெயர்',
      ph_username: 'எ.கா: admin',
      label_password: 'கடவுச்சொல்',
      btn_show: 'காட்டு',
      btn_hide: 'மறை',
      btn_sign_in: 'உள்நுழைக',
      btn_signing_in: 'சரிபார்க்கப்படுகிறது...',
      admin_login_note: 'அங்கீகரிக்கப்பட்ட நிர்வாகிகளுக்கு மட்டும். அனைத்து செயல்பாடுகளும் Audit Log-ல் பதிவு செய்யப்படும்.',
      auth_badge: 'Authenticated Admin',
      btn_refresh_data: 'தரவை புதுப்பி',
      btn_logout: 'வெளியேறு',
      login_success: 'வெற்றிகரமாக உள்நுழைந்தீர்கள்.',
      login_failed: 'உள்நுழைவு தோல்வியடைந்தது.',
      logout_done: 'வெளியேறினீர்கள்.',

      tab_dashboard: 'டாஷ்போர்டு',
      tab_members: 'உறுப்பினர்கள்',
      tab_payments: 'மாதாந்திர கட்டணம்',
      tab_draw: 'குலுக்கல்',
      tab_reports: 'அறிக்கைகள்',
      tab_settings: 'அமைப்புகள் & பதிவுகள்',

      dash_total_members: 'மொத்த உறுப்பினர்கள்',
      dash_total_members_sub: 'மொத்த பதிவுகள்',
      dash_total_collected: 'இந்த மாதம் வசூலான தொகை',
      dash_paid_records: '{count} கட்டணங்கள்',
      dash_pending_payments: 'நிலுவைத் தொகைகள்',
      dash_pending_sub: 'நடப்பு மாதம் வரை',
      dash_month_stats_sub: '{amount} வசூலிக்கப்பட்டது',
      dash_draws_completed: 'முடிந்த குலுக்கல்கள்',
      dash_draws_sub: 'நிறைவடைந்த மாதங்கள்',

      quick_actions_title: 'விரைவு செயல்கள்',
      qa_add_badge: '+ புதிய உறுப்பினர்',
      qa_add_title: 'உறுப்பினர் சேர்',
      qa_add_sub: 'Unique ID உடன் பதிவு செய்',
      qa_pay_badge: 'கட்டணம்',
      qa_pay_title: 'கட்டணம் பதிவு செய்',
      qa_pay_sub: 'PAID / PENDING புதுப்பி',
      qa_draw_badge: 'குலுக்கல்',
      qa_draw_title: 'மாதாந்திர குலுக்கல்',
      qa_draw_sub: 'தகுதி சரிபார்த்து குலுக்கல் நடத்து',
      qa_rep_badge: 'PDF / CSV',
      qa_rep_title: 'மாதாந்திர அறிக்கை',
      qa_rep_sub: 'அச்சு & CSV பதிவிறக்கம்',

      recent_draws_card: 'சமீபத்திய குலுக்கல்கள்',
      btn_draw_page: 'குலுக்கல் பக்கம்',
      col_status: 'நிலை',
      col_winner: 'வெற்றியாளர்',
      recent_audit_card: 'சமீபத்திய செயல்பாடுகள்',
      btn_view_all: 'அனைத்தும் காண்க',
      no_logs: 'பதிவுகள் இல்லை.',

      members_mgmt_title: 'உறுப்பினர் மேலாண்மை',
      members_count_text: 'மொத்த உறுப்பினர்கள்: {count} (எண்ணிக்கை வரம்பில்லை)',
      members_search_ph: 'பெயர், ID அல்லது தொலைபேசி தேடு...',
      btn_export_csv: 'CSV ஏற்றுமதி',
      btn_add_member: '+ புதிய உறுப்பினர்',
      col_name: 'பெயர்',
      col_phone: 'தொலைபேசி',
      col_address: 'முகவரி',
      col_actions: 'செயல்கள்',
      no_members_found: 'உறுப்பினர்கள் கிடைக்கவில்லை.',
      btn_edit: 'திருத்து',
      btn_delete: 'நீக்கு',

      modal_add_member: 'புதிய உறுப்பினரைச் சேர்',
      modal_edit_member: 'உறுப்பினர் விவரங்களைத் திருத்து',
      label_member_id: 'உறுப்பினர் எண் (Unique Member ID)',
      ph_member_id: 'எ.கா: SK-001 (காலியாக விட்டால் தானாக உருவாகும்)',
      hint_member_id_add: 'தனிப்பட்ட ID இடவும் அல்லது தானாக உருவாக காலியாக விடவும்.',
      hint_member_id_edit: 'பாதுகாப்பிற்காக Member ID-ஐ மாற்ற முடியாது.',
      label_member_name: 'உறுப்பினர் பெயர் *',
      ph_member_name: 'முழுப் பெயர்',
      label_member_phone: 'தொலைபேசி எண் *',
      ph_member_phone: '10 இலக்க மொபைல் எண்',
      label_member_address: 'முகவரி (விருப்பம்)',
      ph_member_address: 'வீட்டுப் பெயர் / ஊர் (விருப்பம்)',
      btn_cancel: 'ரத்து செய்',
      btn_save: 'சேமி',
      member_added: 'புதிய உறுப்பினர் வெற்றிகரமாக சேர்க்கப்பட்டார்.',
      member_updated: 'உறுப்பினர் விவரங்கள் புதுப்பிக்கப்பட்டன.',
      member_deleted: 'உறுப்பினர் நீக்கப்பட்டார்.',
      save_error: 'சேமிப்பதில் பிழை.',
      delete_member_title: 'உறுப்பினரை நீக்கவா?',
      delete_member_msg: '"{name}" ({id}) மற்றும் அவரது கட்டணப் பதிவுகளை நீக்க உறுதியாக உள்ளீர்களா?',
      btn_confirm_delete: 'ஆம், நீக்கு',
      no_members_export: 'ஏற்றுமதி செய்ய உறுப்பினர்கள் இல்லை.',

      payments_mgmt_title: 'மாதாந்திர கட்டண மேலாண்மை',
      payments_mgmt_sub: 'மாதத்தைத் தேர்ந்தெடுத்து PAID அல்லது PENDING எனப் பதிவு செய்யவும்.',
      pay_collected_badge: 'வசூல்: {amount}',
      pay_search_ph: 'உறுப்பினரைத் தேடு...',
      col_amount: 'தொகை (₹)',
      col_date: 'தேதி',
      col_reference: 'குறிப்பு',
      col_action: 'செயல்',
      col_member: 'உறுப்பினர்',
      col_updated_by: 'புதுப்பித்தவர்',
      paid_list_heading: 'செலுத்தியவர்கள் (PAID)',
      pending_list_heading: 'நிலுவையில் உள்ளவர்கள் (PENDING)',
      month_pay_history_title: 'மாதாந்திர கட்டண வரலாறு',
      btn_mark_paid: 'PAID ஆக்கு',
      btn_details: 'விவரம்',
      no_paid_this_month: 'இம்மாதம் இதுவரை யாரும் செலுத்தவில்லை.',
      no_pending_this_month: 'அனைத்து உறுப்பினர்களும் செலுத்திவிட்டனர்!',
      no_pay_history: 'இம்மாதத்திற்கான கட்டண வரலாறு இல்லை.',
      modal_record_payment: 'கட்டணத்தை பதிவு செய்',
      label_pay_status: 'கட்டண நிலை',
      opt_paid: 'PAID (செலுத்தப்பட்டது)',
      opt_pending: 'PENDING (நிலுவை)',
      label_pay_amount: 'தொகை (₹)',
      label_pay_date: 'செலுத்திய தேதி',
      label_pay_ref: 'குறிப்பு',
      ph_pay_ref: 'எ.கா: GPay #1234 / Cash',
      btn_update: 'புதுப்பி',
      payment_marked_paid: 'கட்டணம் PAID எனப் பதிவு செய்யப்பட்டது.',
      payment_saved: 'கட்டண விவரம் சேமிக்கப்பட்டது.',
      no_data_export: 'ஏற்றுமதி செய்ய தகவல் இல்லை.',

      draw_mgmt_title: 'மாதாந்திர குலுக்கல்',
      draw_mgmt_sub: 'சர்வர் மூலம் பாதுகாப்பான சீரற்ற தேர்வு. ஒரு முறை குலுக்கலில் வெற்றி பெற்றவர்கள் அடுத்தடுத்த குலுக்கல்களில் பங்கேற்க முடியாது.',
      draw_rule_banner: 'குலுக்கல் தகுதி விதி',
      draw_eligible_count: 'தகுதியான உறுப்பினர்கள்: {eligible} (மொத்தம்: {total})',
      draw_rule_select_label: 'விதியைத் தேர்ந்தெடுக்கவும்:',
      opt_rule_paid: 'இம்மாதம் செலுத்தியவர்கள் மட்டும் (Paid Only)',
      opt_rule_all: 'பதிவு செய்த அனைவரும் (All Members)',
      draw_ready_label: 'குலுக்கலுக்கு தயார்',
      draw_ready_count: '{count} உறுப்பினர்கள் தயார்',
      draw_none_eligible: 'தகுதியான உறுப்பினர்கள் இல்லை',
      draw_official_winner: 'அதிகாரப்பூர்வ வெற்றியாளர் (OFFICIAL WINNER)',
      draw_spinning_label: 'பாதுகாப்பான சீரற்ற தேர்வு நடைபெறுகிறது...',
      draw_winner_banner: 'வாழ்த்துக்கள்! மாதத்தின் வெற்றியாளர்',
      btn_start_draw: 'குலுக்கலைத் தொடங்கு',
      btn_reset_draw: 'குலுக்கலை மீட்டமை',
      eligible_pool_heading: 'இக்குலுக்கலுக்கு தகுதியான உறுப்பினர்கள்',
      no_eligible_badge: 'இவ்விதியின் கீழ் தகுதியான உறுப்பினர்கள் இல்லை.',
      draw_excluding_past: 'முந்தைய வெற்றியாளர்கள் தவிர்க்கப்பட்டனர்',
      excluded_winners_heading: 'விலக்கப்பட்ட முந்தைய வெற்றியாளர்கள்',
      excluded_winners_note: 'ஒரு மாத குலுக்கலில் வெற்றி பெற்றவர்கள் அடுத்தடுத்த குலுக்கல்களில் பங்கேற்க முடியாது.',
      opt_all_already_won: 'பதிவு செய்த அனைவரும் ஏற்கனவே வெற்றி பெற்றுள்ளனர்',
      err_no_eligible_exclude: 'முந்தைய வெற்றியாளர்களைத் தவிர்த்த பிறகு தகுதியான உறுப்பினர்கள் யாரும் இல்லை.',
      manual_winner_title: 'முந்தைய / நேரடி வெற்றியாளரைப் பதிவு செய்',
      manual_winner_sub: 'முன்பு நடைபெற்ற குலுக்கல் வெற்றியாளர்களை நேரடியாகப் பதிவு செய்யலாம்.',
      label_winner_member: 'வெற்றியாளர்',
      label_draw_date_opt: 'குலுக்கல் தேதி (விருப்பம்)',
      ph_manual_date: 'எ.கா: 10-11-2026 08:00 PM',
      btn_save_manual_winner: 'வெற்றியாளரை சேமி',
      opt_add_members_first: 'முதலில் உறுப்பினர்களை சேர்க்கவும்',
      draw_history_title: 'குலுக்கல் வரலாறு & தணிக்கை நிலை',
      col_rule_eligible: 'விதி / தகுதியானோர்',
      draw_meta_line: 'தேதி & நேரம்: <strong>{dt}</strong> • தகுதியானோர்: <strong>{count}</strong> • நடத்தியவர்: <strong>{by}</strong>',
      draw_confirm_title: '{month} — குலுக்கல் உறுதிப்படுத்தல்',
      draw_confirm_msg: 'விதி: {rule} | தகுதியானவர்கள்: {count}. தொடங்கியதும் வெற்றியாளர் தானாக சேமிக்கப்படுவார். தொடரவா?',
      draw_confirm_btn: 'ஆம், தொடங்கு',
      draw_winner_toast: 'வெற்றியாளர்: {name} ({id})',
      manual_confirm_title: '{month} — வெற்றியாளரை உறுதிப்படுத்து',
      manual_confirm_msg: '"{name}" ({id}) என்பவரை இம்மாத வெற்றியாளராக சேமிக்கவா?',
      btn_confirm_save: 'ஆம், சேமி',
      manual_saved: 'வெற்றியாளர் வெற்றிகரமாக பதிவு செய்யப்பட்டார்.',
      delete_draw_title: 'குலுக்கல் பதிவை நீக்கவா?',
      delete_draw_msg: '{month} வெற்றியாளர் "{name}" ({id}) பதிவை நிரந்தரமாக நீக்கவா?',
      draw_deleted: 'குலுக்கல் பதிவு நீக்கப்பட்டது.',
      reset_draw_title: 'குலுக்கலை மீட்டமைக்கவா?',
      reset_draw_msg: '{month} குலுக்கலை மீட்டமைத்தால் பழைய பதிவு RESET என Audit Log-ல் சேமிக்கப்பட்டு புதிய குலுக்கலுக்கு அனுமதி வழங்கப்படும்.',
      reset_draw_confirm: 'மீட்டமைப்பை உறுதி செய்',
      reset_reason_label: 'மீட்டமைப்பதற்கான காரணம்:',
      reset_reason_ph: 'எ.கா: தொழில்நுட்ப பிழை காரணமாக மறு குலுக்கல்...',
      draw_reset_done: 'குலுக்கல் மீட்டமைக்கப்பட்டது. விவரம் Audit Log-ல் சேமிக்கப்பட்டது.',
      draw_rule_updated: 'குலுக்கல் தகுதி விதி புதுப்பிக்கப்பட்டது.',

      reports_title: 'மாதாந்திர அறிக்கைகள்',
      reports_sub: 'அச்சு அல்லது PDF / CSV பதிவிறக்கம் செய்ய மாதத்தைத் தேர்ந்தெடுக்கவும்.',
      btn_print_save_pdf: 'அச்சு / PDF சேமி',
      report_preparing: 'அறிக்கை தயாராகிறது...',
      report_print_sub: '{title} ({year}) — மாதாந்திர அறிக்கை',
      report_generated_at: 'உருவாக்கப்பட்டது: {dt}',
      report_winner_banner: 'மாத வெற்றியாளர்: {name}',
      report_no_draw: 'இம்மாதத்திற்கான குலுக்கல் இன்னும் நடைபெறவில்லை.',
      report_load_first: 'அறிக்கை ஏற்றப்பட்ட பிறகு முயற்சிக்கவும்.',
      report_paid_heading: 'செலுத்தியவர்கள் ({count})',
      report_pending_heading: 'நிலுவையில் உள்ளவர்கள் ({count})',
      report_history_heading: 'கட்டண வரலாறு',
      report_no_paid: 'செலுத்தியவர்கள் இல்லை.',
      report_no_pending: 'நிலுவையில் உள்ளவர்கள் இல்லை.',
      report_no_history: 'கட்டண வரலாறு இல்லை.',

      settings_title: 'பொது அமைப்புகள்',
      label_org_name: 'அமைப்பின் பெயர்',
      label_kuri_title: 'இணையதள தலைப்பு',
      label_kuri_year: 'ஆண்டு (Kuri Year)',
      label_total_months: 'மொத்த மாதங்கள்',
      label_monthly_amount: 'மாதத் தொகை (₹)',
      label_current_month: 'நடப்பு மாதம்',
      label_draw_rule: 'குலுக்கல் தகுதி',
      label_contact_person: 'தொடர்பு நபர் / கமிட்டி',
      label_contact_phone: 'தொலைபேசி எண்',
      label_contact_email: 'மின்னஞ்சல்',
      label_contact_address: 'முகவரி',
      label_show_public_status: 'பொது முகப்பில் Paid/Pending உறுப்பினர் பெயர் & ID காட்டவும் (தொலைபேசி எண் எப்போதும் மறைக்கப்படும்)',
      label_month_names: 'மாதப் பெயர்கள்',
      btn_save_settings: 'அமைப்புகளை சேமி',
      settings_saved: 'அமைப்புகள் வெற்றிகரமாக சேமிக்கப்பட்டன.',

      change_pass_title: 'நிர்வாக கடவுச்சொல் மாற்றம்',
      label_cur_pass: 'தற்போதைய கடவுச்சொல்',
      label_new_pass: 'புதிய கடவுச்சொல் (குறைந்தது 8 எழுத்துகள்)',
      label_confirm_pass: 'புதிய கடவுச்சொல்லை உறுதிப்படுத்து',
      btn_update_pass: 'கடவுச்சொல்லை புதுப்பி',
      pass_mismatch: 'புதிய கடவுச்சொற்கள் பொருந்தவில்லை.',
      pass_updated: 'கடவுச்சொல் பாதுகாப்பாக புதுப்பிக்கப்பட்டது.',

      audit_logs_title: 'தணிக்கை பதிவுகள் (சமீபத்திய 100)',
      col_time: 'நேரம்',
      col_admin: 'நிர்வாகி',
      col_details: 'விவரம்',

      confirm_title: 'உறுதிப்படுத்தல்',
      confirm_msg: 'தொடர விரும்புகிறீர்களா?',
      confirm_ok: 'உறுதிப்படுத்து',
      confirm_reason_err: 'குறைந்தது 5 எழுத்துகள் கொண்ட காரணம் அவசியம்.',
      storage_warn_title: 'தற்காலிக சர்வர்லெஸ் சேமிப்பு (Vercel tmp-json)',
      storage_warn_desc: 'நிரந்தர தரவுத்தளம் இணைக்கப்படாததால் மாற்றங்கள் பிற சாதனங்களில் நிலைத்திருக்காது. எல்லா மாற்றங்களும் உடனுக்குடன் நிரந்தரமாக சேமிக்க Vercel Settings-ல் Supabase (SUPABASE_URL & SUPABASE_SECRET_KEY) அல்லது Upstash Redis இணைக்கவும்.'
    }
  };

  function getLang() {
    try {
      const saved = global.localStorage.getItem(LANG_KEY);
      if (saved && SUPPORTED_LANGS.indexOf(saved) !== -1) return saved;
    } catch (e) { /* ignore */ }
    return 'ml';
  }

  function t(key, vars) {
    const lang = getLang();
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    let text = dict[key] !== undefined ? dict[key] : (TRANSLATIONS.en[key] !== undefined ? TRANSLATIONS.en[key] : key);
    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach(function (k) {
        text = text.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return text;
  }

  function localizeMonthLabel(rawLabel, monthNumber) {
    const lang = getLang();
    const str = String(rawLabel || '').trim();
    const tamilMonth = '\u0BAE\u0BBE\u0BA4\u0BAE\u0BCD';
    const mMatch = str.match(new RegExp('^(?:മാസം|Month|' + tamilMonth + ')\\s+(\\d+)$', 'i'));
    const num = mMatch ? mMatch[1] : (monthNumber ? String(monthNumber) : '');
    if (!mMatch && str) return str;
    if (!num) return str;
    if (lang === 'ml') return 'മാസം ' + num;
    if (lang === 'ta') return tamilMonth + ' ' + num;
    return 'Month ' + num;
  }

  function localizeKuriTitle(rawTitle) {
    const str = String(rawTitle || '').trim();
    if (!str || str === 'ഒരു വർഷത്തെ കുറി' || str === 'One Year Kuri' || str === 'ஒரு வருட குரி') {
      return t('brand_title_default');
    }
    return str;
  }

  function localizeContactValue(rawVal, type) {
    const str = String(rawVal || '').trim();
    if (type === 'person') {
      if (!str || str === 'SKSSF അത്തിപ്പള്ളി യൂണിറ്റ് കമ്മിറ്റി' || str === 'SKSSF Athippaly Unit Committee') {
        return t('default_contact_person');
      }
    }
    if (type === 'address') {
      if (!str || str === 'അത്തിപ്പള്ളി, കേരളം' || str === 'Athippaly, Kerala') {
        return t('default_contact_address');
      }
    }
    return str;
  }

  function applyDomTranslations() {
    const lang = getLang();
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.setAttribute('title', t(key));
    });

    const pageKey = document.body && document.body.getAttribute('data-page-title-i18n');
    if (pageKey) document.title = t(pageKey);

    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      const btnLang = btn.getAttribute('data-set-lang');
      const isActive = btnLang === lang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    document.querySelectorAll('.lang-select-ctrl').forEach(function (sel) {
      sel.value = lang;
    });
  }

  function setLang(lang) {
    const next = SUPPORTED_LANGS.indexOf(lang) !== -1 ? lang : 'en';
    try { global.localStorage.setItem(LANG_KEY, next); } catch (e) { /* ignore */ }
    applyDomTranslations();
    global.dispatchEvent(new CustomEvent('skssf:langchange', { detail: { lang: next } }));
  }

  function getTheme() {
    try {
      const saved = global.localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) { /* ignore */ }
    return 'light';
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('title', t('theme_toggle_title'));
      const iconEl = btn.querySelector('.theme-icon');
      const labelEl = btn.querySelector('.theme-label');
      if (iconEl) {
        iconEl.innerHTML = isDark
          ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>'
          : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
      }
      if (labelEl) {
        labelEl.textContent = isDark ? t('theme_bright') : t('theme_dark');
      }
    });
  }

  function setTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    try { global.localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    applyTheme(next);
  }

  function toggleTheme() {
    setTheme(getTheme() === 'dark' ? 'light' : 'dark');
  }

  function initControls() {
    applyDomTranslations();
    applyTheme(getTheme());

    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setLang(btn.getAttribute('data-set-lang'));
      });
    });

    document.querySelectorAll('.lang-select-ctrl').forEach(function (sel) {
      sel.addEventListener('change', function () {
        setLang(sel.value);
      });
    });

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleTheme();
      });
    });

    global.addEventListener('skssf:langchange', function () {
      applyTheme(getTheme());
    });
  }

  document.addEventListener('DOMContentLoaded', initControls);

  global.SKI18n = {
    getLang: getLang,
    setLang: setLang,
    getTheme: getTheme,
    setTheme: setTheme,
    toggleTheme: toggleTheme,
    t: t,
    localizeMonthLabel: localizeMonthLabel,
    localizeKuriTitle: localizeKuriTitle,
    localizeContactValue: localizeContactValue,
    applyDomTranslations: applyDomTranslations
  };
})(window);
