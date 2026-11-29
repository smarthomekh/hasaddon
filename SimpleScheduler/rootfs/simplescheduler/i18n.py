# -*- coding: utf-8 -*-
"""Interface texts for Simple Scheduler (English / Khmer)."""

DEFAULT_LANGUAGE = "km"
LANGUAGES = {"km": "ខ្មែរ (Khmer)", "en": "English"}

# Words that can be customised in Settings > Labels. Stored in options.dat only when changed.
TR_DEFAULTS = {
    "en": {
        "text_monday": "Monday", "text_tuesday": "Tuesday", "text_wednesday": "Wednesday",
        "text_thursday": "Thursday", "text_friday": "Friday", "text_saturday": "Saturday",
        "text_sunday": "Sunday", "text_ON": "ON", "text_OFF": "OFF", "text_save": "Save",
        "text_enabled": "Enabled", "text_device": "Device", "text_name": "Name",
    },
    "km": {
        "text_monday": "ថ្ងៃច័ន្ទ", "text_tuesday": "ថ្ងៃអង្គារ", "text_wednesday": "ថ្ងៃពុធ",
        "text_thursday": "ថ្ងៃព្រហស្បតិ៍", "text_friday": "ថ្ងៃសុក្រ", "text_saturday": "ថ្ងៃសៅរ៍",
        "text_sunday": "ថ្ងៃអាទិត្យ", "text_ON": "បើក", "text_OFF": "បិទ", "text_save": "រក្សាទុក",
        "text_enabled": "បើកដំណើរការ", "text_device": "ឧបករណ៍", "text_name": "ឈ្មោះ",
    },
}

EN = {
    "app_title": "Scheduler",
    "filter_aria": "Filter", "status_aria": "Status",
    "new_schedule": "New schedule",
    "theme_toggle": "Switch light / dark",
    "activity_log": "Activity log",
    "settings": "Settings",
    "engine": "Engine", "running": "running", "stopped": "stopped",
    "mqtt": "MQTT", "mqtt_Disabled": "disabled", "mqtt_Connected": "connected", "mqtt_Disconnected": "disconnected",
    "next_up": "Next up",
    "search_ph": "Search schedules or devices…",
    "f_all": "All", "f_active": "Active", "f_paused": "Paused",
    "drag": "Drag to reorder", "click_edit": "Click to edit",
    "enable_pause": "Enable / pause this schedule", "enabled_aria": "Enabled",
    "more_actions": "More actions",
    "edit": "Edit", "duplicate": "Duplicate", "delete": "Delete",
    "every_min": "every {n} min",
    "no_times": "No times set yet — tap to edit.",
    "details": "Details", "paused": "Paused", "no_upcoming": "No upcoming events",
    "no_matches": "No matches", "try_other": "Try a different search or filter.",
    "no_schedules": "No schedules yet",
    "no_sched_desc": "Turn lights, switches, covers and more on or off automatically.",
    "create_first": "Create your first schedule",
    "loading": "Loading…",
    "del_title": "Delete schedule?",
    "del_text": "“{name}” will be permanently removed.",
    "this_schedule": "This schedule",
    "cancel": "Cancel", "close": "Close", "refresh": "Refresh", "log_empty": "The log is empty.",
    "log_fail": "Could not load the log.",
    "wrong": "Something went wrong",
    "panel_fail": "Could not load this panel. Please try again.",
    "t_enabled": "Schedule enabled", "t_paused": "Schedule paused",
    "t_update_fail": "Could not update the schedule",
    "t_order_saved": "Order saved", "t_order_fail": "Could not save order",
    "t_saved": "Saved", "t_duplicated": "Schedule duplicated", "t_deleted": "Schedule deleted",
    "t_settings_saved": "Settings saved", "t_copied": "Copied to all days",
    "t_save_fail": "Could not save. Please try again.",
    "today": "Today", "tomorrow": "Tomorrow",
    "in_min": "in {n} min", "in_h": "in {h}h", "in_hm": "in {h}h {m}m",
    # new
    "pick_type": "What kind of schedule do you need?",
    "type_daily": "Daily", "type_weekly": "Weekly", "type_repeating": "Repeating",
    "type_daily_d": "Same times, on the days you choose. Best for most uses.",
    "type_weekly_d": "Different times for each day of the week.",
    "type_repeating_d": "Repeat every few minutes between two times.",
    # edit
    "edit_schedule": "Edit schedule",
    "name_ph": "e.g. Garden lights",
    "device_ph": "Search and add a device…",
    "times_each_day": "Times for each day",
    "copy_first": "Copy {day} to all days",
    "leave_empty": "Leave a box empty if nothing should happen that day.",
    "repeat_between": "Repeat between",
    "from": "From", "until": "Until", "every_min_lbl": "Every (min)",
    "on_days": "On these days",
    "every_day": "Every day", "weekdays": "Weekdays", "weekend": "Weekend",
    "turn_on_at": "Turn on at", "turn_off_at": "Turn off at",
    "enabled_desc": "Paused schedules stay saved but never run.",
    "dont_retry": "Don't retry", "dont_retry_desc": "Skip retries if a device is unavailable.",
    "save_title": "Save",
    # editor js
    "add_time": "Add time", "m_time": "Time", "m_sunrise": "Sunrise", "m_sunset": "Sunset",
    "exactly_at": "Exactly at", "after": "After", "before": "Before", "minutes": "minutes",
    "just_on": "Just turn on", "value": "value", "add": "Add", "update": "Update", "remove": "Remove",
    "lv_B": "Brightness %", "lv_BA": "Brightness (0–255)", "lv_T": "Turn on at temperature °",
    "lv_TO": "Set temperature only °", "lv_P": "Cover position %", "lv_F": "Fan speed %",
    "set_suffix": "(set)",
    "v_pick_time": "Pick a time", "v_level": "Enter a value for the level",
    "v_device": "Choose at least one device", "v_one_time": "Add at least one time",
    "v_fill": "fill in From, Until and Every", "v_check": "check the times",
    "v_until": "“Until” must be later than “From”",
    "leave_skip": "Leave empty to skip.", "times_per_day": "{n} times per day", "more_n": "+{n} more",
    "no_match_dev": "No matching devices.",
    "dev_load_fail": "Could not load devices from Home Assistant. Type an entity id such as light.kitchen and press Enter.",
    "manual": "Manual", "add_x": "Add “{x}”",
    # settings
    "tab_general": "General", "tab_devices": "Devices", "tab_mqtt": "MQTT", "tab_labels": "Labels",
    "language": "Language", "language_d": "Language of the interface.",
    "dark_default": "Dark theme by default", "dark_default_d": "You can also switch any time with the moon button.",
    "show_details": "Show details on cards", "show_details_d": "Expand every schedule's times when the page opens.",
    "retries": "Retries", "retries_d": "Attempts if a device is unavailable.",
    "debug": "Debug logging", "debug_d": "Adds extra detail to the activity log.",
    "devices_hint": "Choose which kinds of devices can be picked in a schedule.",
    "mqtt_enable": "Enable MQTT",
    "mqtt_enable_d": "Adds an on/off switch per schedule to Home Assistant. Needs an add-on restart.",
    "mqtt_server": "Server", "mqtt_port": "Port", "mqtt_username": "Username", "mqtt_password": "Password",
    "labels_hint": "Rename any word. Leave it as is to use the default for the chosen language.",
}

KM = {
    "app_title": "កំណត់ពេល",
    "filter_aria": "តម្រង", "status_aria": "ស្ថានភាព",
    "new_schedule": "កាលវិភាគថ្មី",
    "theme_toggle": "ប្តូរពន្លឺ / ងងឹត",
    "activity_log": "កំណត់ហេតុសកម្មភាព",
    "settings": "ការកំណត់",
    "engine": "ម៉ាស៊ីន", "running": "កំពុងដំណើរការ", "stopped": "ឈប់ដំណើរការ",
    "mqtt": "MQTT", "mqtt_Disabled": "បិទ", "mqtt_Connected": "បានតភ្ជាប់", "mqtt_Disconnected": "ដាច់ការតភ្ជាប់",
    "next_up": "ការងារបន្ទាប់",
    "search_ph": "ស្វែងរកកាលវិភាគ ឬឧបករណ៍…",
    "f_all": "ទាំងអស់", "f_active": "កំពុងដំណើរការ", "f_paused": "ផ្អាក",
    "drag": "អូសដើម្បីរៀបលំដាប់", "click_edit": "ចុចដើម្បីកែសម្រួល",
    "enable_pause": "បើក / ផ្អាក កាលវិភាគនេះ", "enabled_aria": "បើកដំណើរការ",
    "more_actions": "សកម្មភាពផ្សេងទៀត",
    "edit": "កែសម្រួល", "duplicate": "ចម្លង", "delete": "លុប",
    "every_min": "រៀងរាល់ {n} នាទី",
    "no_times": "មិនទាន់កំណត់ម៉ោងទេ — ចុចដើម្បីកែសម្រួល។",
    "details": "ព័ត៌មានលម្អិត", "paused": "ផ្អាក", "no_upcoming": "គ្មានព្រឹត្តិការណ៍ខាងមុខ",
    "no_matches": "រកមិនឃើញ", "try_other": "សូមសាកល្បងពាក្យស្វែងរក ឬតម្រងផ្សេង។",
    "no_schedules": "មិនទាន់មានកាលវិភាគ",
    "no_sched_desc": "បើក ឬបិទភ្លើង កុងតាក់ ទ្វារ និងឧបករណ៍ផ្សេងទៀតដោយស្វ័យប្រវត្តិ។",
    "create_first": "បង្កើតកាលវិភាគដំបូងរបស់អ្នក",
    "loading": "កំពុងផ្ទុក…",
    "del_title": "លុបកាលវិភាគ?",
    "del_text": "“{name}” នឹងត្រូវលុបជាអចិន្ត្រៃយ៍។",
    "this_schedule": "កាលវិភាគនេះ",
    "cancel": "បោះបង់", "close": "បិទ", "refresh": "ផ្ទុកឡើងវិញ", "log_empty": "កំណត់ហេតុនៅទទេ។",
    "log_fail": "មិនអាចផ្ទុកកំណត់ហេតុបានទេ។",
    "wrong": "មានបញ្ហាមួយបានកើតឡើង",
    "panel_fail": "មិនអាចផ្ទុកផ្ទាំងនេះបានទេ។ សូមសាកល្បងម្តងទៀត។",
    "t_enabled": "បានបើកកាលវិភាគ", "t_paused": "បានផ្អាកកាលវិភាគ",
    "t_update_fail": "មិនអាចធ្វើបច្ចុប្បន្នភាពកាលវិភាគបានទេ",
    "t_order_saved": "បានរក្សាទុកលំដាប់", "t_order_fail": "មិនអាចរក្សាទុកលំដាប់បានទេ",
    "t_saved": "បានរក្សាទុក", "t_duplicated": "បានចម្លងកាលវិភាគ", "t_deleted": "បានលុបកាលវិភាគ",
    "t_settings_saved": "បានរក្សាទុកការកំណត់", "t_copied": "បានចម្លងទៅគ្រប់ថ្ងៃ",
    "t_save_fail": "មិនអាចរក្សាទុកបានទេ។ សូមសាកល្បងម្តងទៀត។",
    "today": "ថ្ងៃនេះ", "tomorrow": "ថ្ងៃស្អែក",
    "in_min": "ក្នុងរយៈ {n} នាទី", "in_h": "ក្នុងរយៈ {h} ម៉ោង", "in_hm": "ក្នុងរយៈ {h} ម៉ោង {m} នាទី",
    "pick_type": "តើអ្នកត្រូវការកាលវិភាគប្រភេទណា?",
    "type_daily": "ប្រចាំថ្ងៃ", "type_weekly": "ប្រចាំសប្តាហ៍", "type_repeating": "ធ្វើម្តងទៀត",
    "type_daily_d": "ម៉ោងដូចគ្នា នៅថ្ងៃដែលអ្នកជ្រើសរើស។ ស័ក្តិសមសម្រាប់ការប្រើប្រាស់ភាគច្រើន។",
    "type_weekly_d": "ម៉ោងខុសៗគ្នាសម្រាប់ថ្ងៃនីមួយៗក្នុងមួយសប្តាហ៍។",
    "type_repeating_d": "ធ្វើម្តងទៀតរៀងរាល់ប៉ុន្មាននាទី ចន្លោះម៉ោងពីរ។",
    "edit_schedule": "កែសម្រួលកាលវិភាគ",
    "name_ph": "ឧទាហរណ៍ ភ្លើងសួនច្បារ",
    "device_ph": "ស្វែងរក និងបន្ថែមឧបករណ៍…",
    "times_each_day": "ម៉ោងសម្រាប់ថ្ងៃនីមួយៗ",
    "copy_first": "ចម្លង{day}ទៅគ្រប់ថ្ងៃ",
    "leave_empty": "ទុកប្រអប់ឱ្យនៅទទេ ប្រសិនបើមិនមានអ្វីត្រូវធ្វើនៅថ្ងៃនោះ។",
    "repeat_between": "ធ្វើម្តងទៀតចន្លោះ",
    "from": "ចាប់ពី", "until": "ដល់", "every_min_lbl": "រៀងរាល់ (នាទី)",
    "on_days": "នៅថ្ងៃទាំងនេះ",
    "every_day": "រាល់ថ្ងៃ", "weekdays": "ថ្ងៃធ្វើការ", "weekend": "ចុងសប្តាហ៍",
    "turn_on_at": "បើកនៅម៉ោង", "turn_off_at": "បិទនៅម៉ោង",
    "enabled_desc": "កាលវិភាគដែលផ្អាកនៅតែរក្សាទុក ប៉ុន្តែនឹងមិនដំណើរការទេ។",
    "dont_retry": "កុំព្យាយាមម្តងទៀត", "dont_retry_desc": "រំលងការព្យាយាមម្តងទៀត ប្រសិនបើឧបករណ៍មិនអាចប្រើបាន។",
    "save_title": "រក្សាទុក",
    "add_time": "បន្ថែមម៉ោង", "m_time": "ម៉ោង", "m_sunrise": "ថ្ងៃរះ", "m_sunset": "ថ្ងៃលិច",
    "exactly_at": "ត្រឹមម៉ោង", "after": "ក្រោយ", "before": "មុន", "minutes": "នាទី",
    "just_on": "គ្រាន់តែបើក", "value": "តម្លៃ", "add": "បន្ថែម", "update": "ធ្វើបច្ចុប្បន្នភាព", "remove": "ដកចេញ",
    "lv_B": "ពន្លឺ %", "lv_BA": "ពន្លឺ (0–255)", "lv_T": "បើក និងកំណត់សីតុណ្ហភាព °",
    "lv_TO": "កំណត់តែសីតុណ្ហភាព °", "lv_P": "ទីតាំងទ្វារ %", "lv_F": "ល្បឿនកង្ហារ %",
    "set_suffix": "(កំណត់)",
    "v_pick_time": "សូមជ្រើសរើសម៉ោង", "v_level": "សូមបញ្ចូលតម្លៃសម្រាប់កម្រិត",
    "v_device": "សូមជ្រើសរើសឧបករណ៍យ៉ាងតិចមួយ", "v_one_time": "សូមបន្ថែមម៉ោងយ៉ាងតិចមួយ",
    "v_fill": "សូមបំពេញ ចាប់ពី ដល់ និងរៀងរាល់", "v_check": "សូមពិនិត្យម៉ោងឡើងវិញ",
    "v_until": "“ដល់” ត្រូវតែក្រោយ “ចាប់ពី”",
    "leave_skip": "ទុកឱ្យនៅទទេដើម្បីរំលង។", "times_per_day": "{n} ដងក្នុងមួយថ្ងៃ", "more_n": "+{n} ទៀត",
    "no_match_dev": "រកមិនឃើញឧបករណ៍ត្រូវគ្នាទេ។",
    "dev_load_fail": "មិនអាចទាញយកឧបករណ៍ពី Home Assistant បានទេ។ សូមវាយ entity id ដូចជា light.kitchen រួចចុច Enter។",
    "manual": "ដោយដៃ", "add_x": "បន្ថែម “{x}”",
    "tab_general": "ទូទៅ", "tab_devices": "ឧបករណ៍", "tab_mqtt": "MQTT", "tab_labels": "ពាក្យបកប្រែ",
    "language": "ភាសា", "language_d": "ភាសានៃចំណុចប្រទាក់។",
    "dark_default": "ប្រើរចនាបថងងឹតជាលំនាំដើម", "dark_default_d": "អ្នកក៏អាចប្តូរបានគ្រប់ពេលដោយប៊ូតុងព្រះច័ន្ទ។",
    "show_details": "បង្ហាញព័ត៌មានលម្អិតលើកាត", "show_details_d": "ពង្រីកម៉ោងនៃកាលវិភាគនីមួយៗនៅពេលបើកទំព័រ។",
    "retries": "ចំនួនដងព្យាយាមម្តងទៀត", "retries_d": "ចំនួនដងដែលព្យាយាម ប្រសិនបើឧបករណ៍មិនអាចប្រើបាន។",
    "debug": "កំណត់ហេតុ Debug", "debug_d": "បន្ថែមព័ត៌មានលម្អិតក្នុងកំណត់ហេតុសកម្មភាព។",
    "devices_hint": "ជ្រើសរើសប្រភេទឧបករណ៍ដែលអាចជ្រើសក្នុងកាលវិភាគ។",
    "mqtt_enable": "បើក MQTT",
    "mqtt_enable_d": "បន្ថែមកុងតាក់បើក/បិទសម្រាប់កាលវិភាគនីមួយៗទៅក្នុង Home Assistant។ ត្រូវចាប់ផ្តើម add-on ឡើងវិញ។",
    "mqtt_server": "ម៉ាស៊ីនមេ", "mqtt_port": "ច្រក", "mqtt_username": "ឈ្មោះអ្នកប្រើ", "mqtt_password": "ពាក្យសម្ងាត់",
    "labels_hint": "ប្តូរឈ្មោះពាក្យណាមួយបាន។ ទុកដូចដើមដើម្បីប្រើពាក្យលំនាំដើមនៃភាសាដែលបានជ្រើស។",
}

# Names of the device kinds shown in Settings > Devices
COMPONENTS_EN = {
    "light": "Light", "scene": "Scene", "switch": "Switch", "script": "Script", "camera": "Camera",
    "climate": "Climate / AC", "cover": "Cover / Shutter", "vacuum": "Vacuum", "fan": "Fan",
    "automation": "Automation", "input_boolean": "Input boolean", "media_player": "Media player",
}
COMPONENTS_KM = {
    "light": "ភ្លើង", "scene": "ឈុតឆាក", "switch": "កុងតាក់", "script": "ស្គ្រីប", "camera": "កាមេរ៉ា",
    "climate": "ម៉ាស៊ីនត្រជាក់", "cover": "ទ្វារ / វាំងនន", "vacuum": "ម៉ាស៊ីនបូមធូលី", "fan": "កង្ហារ",
    "automation": "ស្វ័យប្រវត្តិកម្ម", "input_boolean": "ប៊ូលីនបញ្ចូល", "media_player": "ឧបករណ៍ចាក់មេឌៀ",
}


def normalize_lang(lang):
    return lang if lang in LANGUAGES else DEFAULT_LANGUAGE


def strings(lang):
    return KM if normalize_lang(lang) == "km" else EN


def components(lang):
    return COMPONENTS_KM if normalize_lang(lang) == "km" else COMPONENTS_EN


def effective_translations(saved, lang):
    """Saved labels override the language defaults, unless they still hold a stock value."""
    lang = normalize_lang(lang)
    saved = saved or {}
    out = {}
    for key, en_default in TR_DEFAULTS["en"].items():
        v = saved.get(key)
        stock = (en_default, TR_DEFAULTS["km"][key])
        out[key] = TR_DEFAULTS[lang][key] if (v is None or v == "" or v in stock) else v
    return out


def reset_stock_translations(translations):
    """Before saving: a label equal to a stock word is stored as the English default (= 'not customised')."""
    out = {}
    for key, v in translations.items():
        if key in TR_DEFAULTS["en"] and v in (TR_DEFAULTS["en"][key], TR_DEFAULTS["km"][key]):
            out[key] = TR_DEFAULTS["en"][key]
        else:
            out[key] = v
    return out


def day_names(lang, tr):
    """Returns (compact, full) lists indexed 0=Sunday, 1=Monday ... 7=Sunday."""
    lang = normalize_lang(lang)
    keys = ["text_sunday", "text_monday", "text_tuesday", "text_wednesday", "text_thursday",
            "text_friday", "text_saturday", "text_sunday"]
    names = [tr[k] for k in keys]
    if lang == "km":
        compact = [n[4:] if n.startswith("ថ្ងៃ") else n for n in names]
        full = names
    else:
        compact = [n[:2] for n in names]
        full = [n[:3] for n in names]
    return compact, full
