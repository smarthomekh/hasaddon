'use strict';
/* ============================================================
   Languages: English and Khmer.

   The English text is the key: tr('Save') returns 'Save' in English and the Khmer
   text from KM below in Khmer. A text that is missing from KM is shown in English,
   so nothing breaks when a new string is added before its translation.

   {name} style placeholders are replaced from the second argument:
     tr('Saved “{name}”', { name:'Lamp' })
   trn(n, one, other) picks the English form by n, then translates it (Khmer has no plural).

   Numbers and times stay in Latin digits on purpose: they match Home Assistant,
   the time fields of the browser and the text format of the manual editor.
   ============================================================ */

const LANGS = {
  en: { name:'English' },
  km: { name:'ភាសាខ្មែរ (Khmer)' }
};
const DAYS = {
  en: { short:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], long:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'] },
  km: { short:['ច','អ','ពុ','ព្រ','សុ','សៅ','អា'], long:['ច័ន្ទ','អង្គារ','ពុធ','ព្រហស្បតិ៍','សុក្រ','សៅរ៍','អាទិត្យ'] }
};
let LANG = 'en';

const KM = {
  // ---- tab bar, header, list
  'New':'បង្កើតថ្មី',
  'Schedulers':'កាលវិភាគ',
  'Calendar':'ប្រតិទិន',
  'Logs':'កំណត់ហេតុ',
  'Settings':'ការកំណត់',
  'Your schedulers':'កាលវិភាគរបស់អ្នក',
  'Main menu':'ម៉ឺនុយមេ',
  'Language':'ភាសា',
  'New group':'ក្រុមថ្មី',
  'Save':'រក្សាទុក',
  'Cancel':'បោះបង់',
  'Close':'បិទ',
  'No schedulers yet':'មិនទាន់មានកាលវិភាគនៅឡើយទេ',
  'Create your first one to switch lights, fans, heating or anything else at the times you choose.':'បង្កើតកាលវិភាគដំបូងរបស់អ្នក ដើម្បីបើក ឬបិទភ្លើង កង្ហារ ម៉ាស៊ីនកម្តៅ ឬអ្វីផ្សេងទៀត តាមពេលដែលអ្នកជ្រើសរើស។',
  'Create a scheduler':'បង្កើតកាលវិភាគ',
  '{n} scheduler':'កាលវិភាគ {n}',
  '{n} schedulers':'កាលវិភាគ {n}',
  '{n} entity':'ឧបករណ៍ {n}',
  '{n} entities':'ឧបករណ៍ {n}',

  // ---- type chooser
  'New scheduler':'កាលវិភាគថ្មី',
  'How should it repeat? You can’t change this later.':'តើវាត្រូវធ្វើម្តងទៀតយ៉ាងដូចម្តេច? អ្នកមិនអាចប្តូរវាបានក្រោយមកទេ។',
  'Daily':'រាល់ថ្ងៃ',
  'Weekly':'រាល់សប្តាហ៍',
  'Recurring':'ធ្វើម្តងទៀត',
  'Same times on the days you choose. Example: porch light on at sunset, off at 23:00.':'ម៉ោងដដែលក្នុងថ្ងៃដែលអ្នកជ្រើសរើស។ ឧទាហរណ៍៖ បើកភ្លើងមុខផ្ទះពេលថ្ងៃលិច បិទនៅម៉ោង 23:00។',
  'A different plan for each day. Example: heating that differs on weekdays and weekends.':'ផែនការផ្សេងគ្នាសម្រាប់ម្នាក់ៗថ្ងៃ។ ឧទាហរណ៍៖ ម៉ាស៊ីនកម្តៅខុសគ្នារវាងថ្ងៃធ្វើការ និងចុងសប្តាហ៍។',
  'Repeat every few minutes between two times. Example: water pump 10 minutes every hour.':'ធ្វើម្តងទៀតរាល់ប៉ុន្មាននាទី ចន្លោះម៉ោងពីរ។ ឧទាហរណ៍៖ បើកម៉ាស៊ីនបូមទឹក 10 នាទី រាល់ម៉ោង។',

  // ---- the row of a scheduler
  'Nothing today':'គ្មានអ្វីថ្ងៃនេះទេ',
  'Nothing on {day}':'គ្មានអ្វីថ្ងៃ{day}ទេ',
  'Now':'ឥឡូវនេះ',
  'if false':'បើមិនពិត',
  'Forced until the next event':'បង្ខំរហូតដល់ព្រឹត្តិការណ៍បន្ទាប់',
  'No events yet':'មិនទាន់មានព្រឹត្តិការណ៍ទេ',
  'Paused':'ផ្អាក',
  'No upcoming events':'គ្មានព្រឹត្តិការណ៍ខាងមុខទេ',
  'today':'ថ្ងៃនេះ',
  'tomorrow':'ថ្ងៃស្អែក',
  'Next: {action} at {time}, {when}':'បន្ទាប់៖ {action} ម៉ោង {time} {when}',
  'Drag to reorder {name}':'អូសដើម្បីរៀបលំដាប់ {name}',
  'Edit {name}':'កែ {name}',
  'Edit':'កែប្រែ',
  'Has a condition':'មានលក្ខខណ្ឌ',
  'if':'បើ',
  'Today’s plan':'ផែនការថ្ងៃនេះ',
  'Hide details':'លាក់ព័ត៌មានលម្អិត',
  'Show details':'បង្ហាញព័ត៌មានលម្អិត',
  'Enabled':'បើកដំណើរការ',
  'Disabled':'បិទដំណើរការ',
  'Enable {name}':'បើកដំណើរការ {name}',
  'Entities':'ឧបករណ៍',
  'Schedule':'កាលវិភាគ',
  'Condition':'លក្ខខណ្ឌ',
  'No retry if an entity doesn’t respond.':'មិនព្យាយាមម្តងទៀតទេ ប្រសិនបើឧបករណ៍មិនឆ្លើយតប។',
  '{name} enabled':'បានបើក {name}',
  '{name} disabled':'បានបិទ {name}',
  'Group “{name}” enabled':'បានបើកក្រុម “{name}”',
  'Group “{name}” disabled':'បានបិទក្រុម “{name}”',

  // ---- groups
  'Drag group {name}':'អូសក្រុម {name}',
  'Expand group':'ពង្រីកក្រុម',
  'Collapse group':'បង្រួមក្រុម',
  'Group name':'ឈ្មោះក្រុម',
  'Delete group (schedulers are kept)':'លុបក្រុម (កាលវិភាគនៅតែរក្សាទុក)',
  'Enable or disable every scheduler in this group':'បើក ឬបិទកាលវិភាគទាំងអស់ក្នុងក្រុមនេះ',
  'Enable group {name}':'បើកក្រុម {name}',
  'Drag schedulers here':'អូសកាលវិភាគមកទីនេះ',
  'Click again to delete the group':'ចុចម្តងទៀតដើម្បីលុបក្រុម',
  'Click the bin again to delete the group. Its schedulers stay.':'ចុចធុងសំរាមម្តងទៀតដើម្បីលុបក្រុម។ កាលវិភាគរបស់វានៅតែមាន។',
  'Group deleted, schedulers moved out':'បានលុបក្រុម កាលវិភាគត្រូវបានផ្លាស់ចេញ',

  // ---- status strip
  'Approximated with tomorrow’s time: the add-on started after it':'ប៉ាន់ស្មានតាមម៉ោងថ្ងៃស្អែក ព្រោះកម្មវិធីបន្ថែមចាប់ផ្តើមក្រោយម៉ោងនោះ',
  'Connected to Home Assistant':'បានភ្ជាប់ទៅ Home Assistant',
  'Home Assistant offline, events wait for it':'Home Assistant ក្រៅបណ្តាញ ព្រឹត្តិការណ៍កំពុងរង់ចាំ',
  'MQTT switches':'កុងតាក់ MQTT',
  'Sunrise':'ថ្ងៃរះ',
  'Sunset':'ថ្ងៃលិច',
  'sunrise':'ថ្ងៃរះ',
  'On':'បើក',
  'Off':'បិទ',
  'on':'បើក',

  // ---- editor: structure
  'Edit scheduler':'កែកាលវិភាគ',
  'Close without saving':'បិទដោយមិនរក្សាទុក',
  'Name':'ឈ្មោះ',
  'e.g. Evening lamp':'ឧ. ចង្កៀងពេលល្ងាច',
  'What this scheduler controls':'អ្វីដែលកាលវិភាគនេះគ្រប់គ្រង',
  'When should it run?':'តើវាត្រូវដំណើរការនៅពេលណា?',
  'Advanced options':'ជម្រើសកម្រិតខ្ពស់',
  'Condition, retries, edit as text':'លក្ខខណ្ឌ ការព្យាយាមម្តងទៀត និងកែជាអត្ថបទ',
  'Optional template that must render True':'គំរូជម្រើសដែលត្រូវផ្តល់លទ្ធផល True',
  'Test condition':'សាកល្បងលក្ខខណ្ឌ',
  'Leave it empty to always run. Each event can run when the condition is true (the usual case) or when it is false.':'ទុកទទេដើម្បីឱ្យដំណើរការជានិច្ច។ ព្រឹត្តិការណ៍នីមួយៗអាចដំណើរការពេលលក្ខខណ្ឌពិត (ធម្មតា) ឬពេលមិនពិត។',
  'Retry when an entity doesn’t respond (up to {n} times, set in Settings)':'ព្យាយាមម្តងទៀត ពេលឧបករណ៍មិនឆ្លើយតប (រហូតដល់ {n} ដង កំណត់ក្នុងការកំណត់)',
  'Delete scheduler':'លុបកាលវិភាគ',
  'Click again to delete':'ចុចម្តងទៀតដើម្បីលុប',
  'Events repeat on the weekdays you choose. Each event can have its own days.':'ព្រឹត្តិការណ៍ធ្វើម្តងទៀតក្នុងថ្ងៃដែលអ្នកជ្រើសរើស។ ព្រឹត្តិការណ៍នីមួយៗអាចមានថ្ងៃផ្ទាល់ខ្លួន។',
  'Every day of the week has its own list of events.':'រាល់ថ្ងៃក្នុងសប្តាហ៍មានបញ្ជីព្រឹត្តិការណ៍ផ្ទាល់ខ្លួន។',
  'Repeat an action at a fixed interval between two times.':'ធ្វើសកម្មភាពម្តងទៀតតាមចន្លោះពេលថេរ ចន្លោះម៉ោងពីរ។',

  // ---- editor: entity picker
  'Home Assistant is not reachable: the entity list is not available.':'មិនអាចទាក់ទង Home Assistant បានទេ៖ មិនមានបញ្ជីឧបករណ៍។',
  'No matching entities':'រកមិនឃើញឧបករណ៍ដែលត្រូវគ្នា',
  'Remove {name}':'ដក {name} ចេញ',
  'Search entities by name or ID':'ស្វែងរកឧបករណ៍តាមឈ្មោះ ឬ ID',

  // ---- editor: timelines and lists
  'Week':'សប្តាហ៍',
  'Tap a day to edit it':'ចុចលើថ្ងៃដើម្បីកែវា',
  'Tap a time label to edit that event. On the selected day, tap the bar to add an event at that time.':'ចុចលើម៉ោងដើម្បីកែព្រឹត្តិការណ៍នោះ។ នៅថ្ងៃដែលបានជ្រើស ចុចលើរបារដើម្បីបន្ថែមព្រឹត្តិការណ៍ត្រង់ម៉ោងនោះ។',
  'Day view':'ទិដ្ឋភាពថ្ងៃ',
  'Day to preview':'ថ្ងៃដែលត្រូវមើលជាមុន',
  'Events are generated from the repeat rule.':'ព្រឹត្តិការណ៍ត្រូវបានបង្កើតពីច្បាប់ធ្វើម្តងទៀត។',
  'Tap the bar to add an event at that time. Tap a label to edit it.':'ចុចលើរបារដើម្បីបន្ថែមព្រឹត្តិការណ៍ត្រង់ម៉ោងនោះ។ ចុចលើស្លាកដើម្បីកែវា។',
  'Events on {day}':'ព្រឹត្តិការណ៍ថ្ងៃ{day}',
  'Events':'ព្រឹត្តិការណ៍',
  '{n} event':'{n} ព្រឹត្តិការណ៍',
  '{n} events':'{n} ព្រឹត្តិការណ៍',
  'No events yet. Add the first one below.':'មិនទាន់មានព្រឹត្តិការណ៍ទេ។ បន្ថែមព្រឹត្តិការណ៍ដំបូងខាងក្រោម។',
  'Events are generated by the recurring rule: change the rule to change them.':'ព្រឹត្តិការណ៍ត្រូវបានបង្កើតដោយច្បាប់ធ្វើម្តងទៀត៖ ប្តូរច្បាប់ដើម្បីប្តូរព្រឹត្តិការណ៍។',
  'Copy {day} to':'ចម្លងថ្ងៃ{day}ទៅ',
  'Mon–Fri':'ច័ន្ទ–សុក្រ',
  'Weekends':'ចុងសប្តាហ៍',
  'Weekend':'ចុងសប្តាហ៍',
  'All days':'គ្រប់ថ្ងៃ',
  'All':'ទាំងអស់',
  'Every day':'រាល់ថ្ងៃ',
  'No days':'គ្មានថ្ងៃ',
  'Zoom out':'បង្រួម',
  'Zoom in':'ពង្រីក',
  'Delete event':'លុបព្រឹត្តិការណ៍',
  'No events on this day':'គ្មានព្រឹត្តិការណ៍ក្នុងថ្ងៃនេះ',
  'if the condition is false':'បើលក្ខខណ្ឌមិនពិត',
  '{action} at {time}':'{action} ម៉ោង {time}',
  '{r} min':'{r} នាទី',
  '{n} min':'{n} នាទី',
  '{a}–{b} min':'{a}–{b} នាទី',
  '±{n} min':'±{n} នាទី',
  'at {time}':'ម៉ោង {time}',
  'every {n} min':'រាល់ {n} នាទី',

  // ---- editor: repeat rule
  'Repeat rule':'ច្បាប់ធ្វើម្តងទៀត',
  'From':'ចាប់ពី',
  'To':'ដល់',
  'Every (minutes)':'រាល់ (នាទី)',
  'Action':'សកម្មភាព',
  'Turn on':'បើក',
  'Turn off':'បិទ',
  'Turn on, then off':'បើក រួចបិទ',
  'Turn on, then off at random':'បើក រួចបិទនៅពេលចៃដន្យ',
  'Stay on for':'បើករយៈពេល',
  'Days':'ថ្ងៃ',
  'Applied when it turns on.':'ប្រើពេលវាបើក។',
  '“To” must be later than “From”.':'“ដល់” ត្រូវតែក្រោយ “ចាប់ពី”។',
  'The last “on” at {time} could turn off after midnight: keep the time on within {n} minutes or end earlier.':'ការ “បើក” ចុងក្រោយនៅម៉ោង {time} អាចបិទក្រោយអធ្រាត្រ៖ រក្សារយៈពេលបើកក្នុងរយៈ {n} នាទី ឬបញ្ចប់មុននេះ។',
  'Stay on for a random time':'បើករយៈពេលចៃដន្យ',
  'Shortest time on, minutes':'រយៈពេលបើកខ្លីបំផុត (នាទី)',
  'Longest time on, minutes':'រយៈពេលបើកវែងបំផុត (នាទី)',
  'Always {n} min: move the handles apart for a random time.':'តែងតែ {n} នាទី៖ អូសដៃចាប់ឱ្យឆ្ងាយពីគ្នាដើម្បីបានពេលចៃដន្យ។',
  'Every time it turns on, it stays on for a random time from <b>{a}</b> to <b>{b}</b> minutes, different every day.':'រាល់ពេលវាបើក វានៅបើករយៈពេលចៃដន្យពី <b>{a}</b> ដល់ <b>{b}</b> នាទី ខុសគ្នារាល់ថ្ងៃ។',

  // ---- editor: the event form
  'Edit event':'កែព្រឹត្តិការណ៍',
  'New event':'ព្រឹត្តិការណ៍ថ្មី',
  'Cancel editing':'បោះបង់ការកែ',
  'When':'ពេលណា',
  'Time':'ម៉ោង',
  'Offset from {event} ({time} today)':'គម្លាតពី{event} ({time} ថ្ងៃនេះ)',
  'Run this action now on the selected entities (the condition is ignored)':'ដំណើរការសកម្មភាពនេះឥឡូវលើឧបករណ៍ដែលបានជ្រើស (មិនគិតលក្ខខណ្ឌ)',
  'Test now':'សាកល្បងឥឡូវ',
  'Update event':'ធ្វើបច្ចុប្បន្នភាពព្រឹត្តិការណ៍',
  'Add event':'បន្ថែមព្រឹត្តិការណ៍',
  'Use a random time':'ប្រើពេលចៃដន្យ',
  'Random time':'ពេលចៃដន្យ',
  'a different minute every day, before or after the time':'នាទីខុសគ្នារាល់ថ្ងៃ មុន ឬក្រោយម៉ោងកំណត់',
  'Random time, minutes before and after':'ពេលចៃដន្យ នាទីមុន និងក្រោយ',
  'Off: the event runs at {time}.':'បិទ៖ ព្រឹត្តិការណ៍ដំណើរការនៅម៉ោង {time}។',
  'Every day at a random minute between <b>{a}</b> and <b>{b}</b>':'រាល់ថ្ងៃនៅនាទីចៃដន្យចន្លោះ <b>{a}</b> និង <b>{b}</b>',
  'Force this state until the next event':'បង្ខំស្ថានភាពនេះរហូតដល់ព្រឹត្តិការណ៍បន្ទាប់',
  'checked every minute':'ពិនិត្យរាល់នាទី',
  'Run when the condition is':'ដំណើរការពេលលក្ខខណ្ឌជា',
  'True':'ពិត',
  'False':'មិនពិត',
  'Extra settings':'ការកំណត់បន្ថែម',
  'Extra settings apply to {action} events only.':'ការកំណត់បន្ថែមប្រើបានតែចំពោះព្រឹត្តិការណ៍ {action} ប៉ុណ្ណោះ។',
  'Use this setting':'ប្រើការកំណត់នេះ',
  'Brightness':'ពន្លឺ',
  'Percent':'ភាគរយ',
  'Color':'ពណ៌',
  'White temperature':'សីតុណ្ហភាពពណ៌ស',
  'Position':'ទីតាំង',
  'covers and valves':'វាំងនន និងសន្ទះ',
  'Fan speed':'ល្បឿនកង្ហារ',
  'Humidity':'សំណើម',
  'Temperature':'សីតុណ្ហភាព',
  'Lower':'បន្ថយ',
  'Raise':'បង្កើន',
  'low':'ទាប',
  'high':'ខ្ពស់',
  'Single':'មួយតម្លៃ',
  'Range':'ជួរ',
  'to':'ដល់',
  'Only set the temperature, don’t turn on':'កំណត់តែសីតុណ្ហភាព កុំបើក',
  'Mode':'របៀប',
  'turns the climate on in this mode':'បើកម៉ាស៊ីនត្រជាក់/កម្តៅក្នុងរបៀបនេះ',
  'Script parameters':'ប៉ារ៉ាម៉ែត្រស្គ្រីប',
  'Bri {n}':'ពន្លឺ {n}',
  'Pos {n}%':'ទីតាំង {n}%',
  'Fan {n}%':'កង្ហារ {n}%',
  'only':'តែប៉ុណ្ណោះ',
  '{n}% RH':'សំណើម {n}%',

  // ---- editor: messages
  'Enter a valid time.':'បញ្ចូលម៉ោងត្រឹមត្រូវ។',
  'Choose at least one day.':'ជ្រើសរើសយ៉ាងហោចណាស់មួយថ្ងៃ។',
  'Script parameters are not valid JSON.':'ប៉ារ៉ាម៉ែត្រស្គ្រីបមិនមែនជា JSON ត្រឹមត្រូវទេ។',
  'Script parameters must be a JSON object.':'ប៉ារ៉ាម៉ែត្រស្គ្រីបត្រូវតែជាវត្ថុ JSON។',
  'The condition is empty: events always run.':'លក្ខខណ្ឌទទេ៖ ព្រឹត្តិការណ៍ដំណើរការជានិច្ច។',
  'Testing…':'កំពុងសាកល្បង…',
  'Error: {msg}':'កំហុស៖ {msg}',
  'events marked “true” would run now.':'ព្រឹត្តិការណ៍ដែលសម្គាល់ថា “ពិត” នឹងដំណើរការឥឡូវនេះ។',
  'events marked “false” would run now.':'ព្រឹត្តិការណ៍ដែលសម្គាល់ថា “មិនពិត” នឹងដំណើរការឥឡូវនេះ។',
  'It renders “{value}”, which is treated as false. Make it return True or False.':'វាផ្តល់លទ្ធផល “{value}” ដែលត្រូវចាត់ទុកថាមិនពិត។ សូមធ្វើឱ្យវាត្រឡប់ True ឬ False។',
  '{day} copied to {target}':'បានចម្លងថ្ងៃ{day}ទៅ {target}',
  'Add at least one entity first.':'សូមបន្ថែមឧបករណ៍យ៉ាងហោចណាស់មួយជាមុនសិន។',
  'Tested on {n} entity':'បានសាកល្បងលើឧបករណ៍ {n}',
  'Tested on {n} entities':'បានសាកល្បងលើឧបករណ៍ {n}',
  'Line {n}: {msg}':'បន្ទាត់ {n}៖ {msg}',
  'Text applied':'បានអនុវត្តអត្ថបទ',
  'Deleted “{name}”':'បានលុប “{name}”',
  'Add a name':'សូមបន្ថែមឈ្មោះ',
  'Add at least one entity':'សូមបន្ថែមឧបករណ៍យ៉ាងហោចណាស់មួយ',
  'Add at least one event':'សូមបន្ថែមព្រឹត្តិការណ៍យ៉ាងហោចណាស់មួយ',
  'Saved “{name}”':'បានរក្សាទុក “{name}”',
  'The request failed ({status})':'សំណើបរាជ័យ ({status})',

  // ---- editor: "As text"
  'As text':'ជាអត្ថបទ',
  'Preview':'មើលជាមុន',
  'Manual edit':'កែដោយដៃ',
  'Reset':'កំណត់ឡើងវិញ',
  'Apply text':'អនុវត្តអត្ថបទ',
  'One line: <code>every 60 from 06:00 to 20:00 pulse 10 days 135</code>. The action is <code>on</code>, <code>off</code> or <code>pulse</code> followed by the minutes to stay on, or by a range (<code>pulse 10-40</code>) to stay on for a random time.':'មួយបន្ទាត់៖ <code>every 60 from 06:00 to 20:00 pulse 10 days 135</code>។ សកម្មភាពគឺ <code>on</code>, <code>off</code> ឬ <code>pulse</code> តាមពីក្រោយដោយចំនួននាទីដែលត្រូវបើក ឬជួរ (<code>pulse 10-40</code>) ដើម្បីបើករយៈពេលចៃដន្យ។',
  'Optional settings at the end, as for events: <code>B30</code> <code>C#FF9900</code> <code>K4700</code> <code>P50</code> <code>F25</code> <code>Mcool</code> <code>T21.5</code> <code>T19-24</code> <code>H55</code> <code>J{…}</code> (not with <code>off</code>), <code>if:false</code> run when the condition is false, <code>force</code> force the state until the next event.':'ការកំណត់ជាជម្រើសនៅចុងបន្ទាត់ ដូចព្រឹត្តិការណ៍ដែរ៖ <code>B30</code> <code>C#FF9900</code> <code>K4700</code> <code>P50</code> <code>F25</code> <code>Mcool</code> <code>T21.5</code> <code>T19-24</code> <code>H55</code> <code>J{…}</code> (មិនប្រើជាមួយ <code>off</code>), <code>if:false</code> ដំណើរការពេលលក្ខខណ្ឌមិនពិត, <code>force</code> បង្ខំស្ថានភាពរហូតដល់ព្រឹត្តិការណ៍បន្ទាប់។',
  'One event per line: action, time, weekdays (1 = Mon … 7 = Sun), then optional settings.':'មួយព្រឹត្តិការណ៍ក្នុងមួយបន្ទាត់៖ សកម្មភាព ម៉ោង ថ្ងៃ (1 = ច័ន្ទ … 7 = អាទិត្យ) រួចការកំណត់ជាជម្រើស។',
  'Time: <code>07:30</code> <code>sunrise</code> <code>sunset-30</code>. Settings: <code>B30</code> brightness %, <code>BA200</code> absolute brightness, <code>C#FF9900</code> color, <code>K4700</code> color temperature, <code>P50</code> position, <code>F25</code> fan, <code>Mcool</code> climate mode (heat, cool, heat_cool, auto, dry, fan_only), <code>T21.5</code> temperature, <code>T19-24</code> temperature range, <code>TO20</code> temperature only, <code>H55</code> humidity, <code>J{…}</code> script parameters (last), <code>R30</code> random time, from 30 minutes before to 30 after (1–{max}), <code>if:false</code> run when the condition is false, <code>force</code> force the state until the next event.':'ម៉ោង៖ <code>07:30</code> <code>sunrise</code> <code>sunset-30</code>។ ការកំណត់៖ <code>B30</code> ពន្លឺ %, <code>BA200</code> ពន្លឺដាច់ខាត, <code>C#FF9900</code> ពណ៌, <code>K4700</code> សីតុណ្ហភាពពណ៌, <code>P50</code> ទីតាំង, <code>F25</code> កង្ហារ, <code>Mcool</code> របៀបម៉ាស៊ីន (heat, cool, heat_cool, auto, dry, fan_only), <code>T21.5</code> សីតុណ្ហភាព, <code>T19-24</code> ជួរសីតុណ្ហភាព, <code>TO20</code> កំណត់តែសីតុណ្ហភាព, <code>H55</code> សំណើម, <code>J{…}</code> ប៉ារ៉ាម៉ែត្រស្គ្រីប (ចុងក្រោយ), <code>R30</code> ពេលចៃដន្យ ពី 30 នាទីមុនដល់ 30 នាទីក្រោយ (1–{max}), <code>if:false</code> ដំណើរការពេលលក្ខខណ្ឌមិនពិត, <code>force</code> បង្ខំស្ថានភាពរហូតដល់ព្រឹត្តិការណ៍បន្ទាប់។',
  'Use the format: every 60 from 06:00 to 20:00 pulse 10 days 135':'ប្រើទម្រង់៖ every 60 from 06:00 to 20:00 pulse 10 days 135',
  '“From” and “To” must be valid hh:mm times.':'“From” និង “To” ត្រូវតែជាម៉ោងត្រឹមត្រូវទម្រង់ hh:mm។',
  'In “pulse 10-40” the first number must not be greater than the second.':'ក្នុង “pulse 10-40” លេខទីមួយមិនត្រូវធំជាងលេខទីពីរទេ។',
  'Extra settings work only when the action turns on.':'ការកំណត់បន្ថែមប្រើបានតែពេលសកម្មភាពជាការបើក។',
  'Random time (R) is not available in recurring schedulers.':'ពេលចៃដន្យ (R) មិនមានក្នុងកាលវិភាគប្រភេទធ្វើម្តងទៀតទេ។',
  'must start with “on” or “off”':'ត្រូវចាប់ផ្តើមដោយ “on” ឬ “off”',
  'time must be hh:mm, sunrise±minutes or sunset±minutes':'ម៉ោងត្រូវជា hh:mm, sunrise±នាទី ឬ sunset±នាទី',
  'weekdays must be digits from 1 (Mon) to 7 (Sun)':'ថ្ងៃត្រូវជាលេខពី 1 (ច័ន្ទ) ដល់ 7 (អាទិត្យ)',
  'extra settings work only with “on” events':'ការកំណត់បន្ថែមប្រើបានតែជាមួយព្រឹត្តិការណ៍ “on”',
  'random time must be from R1 to R{max}':'ពេលចៃដន្យត្រូវនៅចន្លោះ R1 ដល់ R{max}',
  'invalid color “{value}”':'ពណ៌មិនត្រឹមត្រូវ “{value}”',
  'in a temperature range the low value must be lower than the high one':'ក្នុងជួរសីតុណ្ហភាព តម្លៃទាបត្រូវតូចជាងតម្លៃខ្ពស់',
  'unknown climate mode “{value}” (use {list})':'មិនស្គាល់របៀបម៉ាស៊ីន “{value}” (ប្រើ {list})',
  'unknown setting “{value}”':'មិនស្គាល់ការកំណត់ “{value}”',
  'script parameters are not valid JSON':'ប៉ារ៉ាម៉ែត្រស្គ្រីបមិនមែនជា JSON ត្រឹមត្រូវទេ',
  'script parameters must be a JSON object':'ប៉ារ៉ាម៉ែត្រស្គ្រីបត្រូវតែជាវត្ថុ JSON',
  'The random window of {a} overlaps {b} on {day}. Make it narrower or move one of the events.':'ចន្លោះចៃដន្យនៃ {a} ត្រួតគ្នានឹង {b} ក្នុងថ្ងៃ{day}។ សូមបង្រួមវា ឬផ្លាស់ទីព្រឹត្តិការណ៍មួយ។',
  'Random time: any minute from {a} to {b}':'ពេលចៃដន្យ៖ នាទីណាក៏បានពី {a} ដល់ {b}',

  // ---- actions per kind of entity
  'Open':'បើក',
  'Start':'ចាប់ផ្តើម',
  'Return home':'ត្រឡប់ទៅដើម',
  'Run':'ដំណើរការ',
  'Stop':'បញ្ឈប់',
  'Press':'ចុច',
  'Activate':'ធ្វើឱ្យសកម្ម',
  'Enable':'បើកដំណើរការ',
  'Disable':'បិទដំណើរការ',
  'Heat':'កម្តៅ',
  'Cool':'ត្រជាក់',
  'Heat/Cool':'កម្តៅ/ត្រជាក់',
  'Auto':'ស្វ័យប្រវត្តិ',
  'Dry':'សម្ងួត',
  'Fan only':'កង្ហារតែប៉ុណ្ណោះ',

  // ---- calendar
  'Typical week':'សប្តាហ៍ធម្មតា',
  'Close calendar':'បិទប្រតិទិន',
  'Vertical zoom':'ពង្រីកបញ្ឈរ',
  'Whole day':'ពេញមួយថ្ងៃ',
  'Days shown':'ថ្ងៃដែលបង្ហាញ',
  'Day':'ថ្ងៃ',
  'Weekday':'ថ្ងៃក្នុងសប្តាហ៍',
  'Schedulers shown':'កាលវិភាគដែលបង្ហាញ',
  'Color by':'ពណ៌តាម',
  'Color: scheduler':'ពណ៌៖ កាលវិភាគ',
  'Color: group':'ពណ៌៖ ក្រុម',
  'Color: entity type':'ពណ៌៖ ប្រភេទឧបករណ៍',
  'If false':'បើមិនពិត',
  'Event details':'ព័ត៌មានព្រឹត្តិការណ៍',
  'On period (on → off)':'រយៈពេលបើក (បើក → បិទ)',
  'Single action (button, scene, script)':'សកម្មភាពតែមួយ (ប៊ូតុង ឆាក ស្គ្រីប)',
  'Recurring rule':'ច្បាប់ធ្វើម្តងទៀត',
  'Long period (4 h or more)':'រយៈពេលវែង (4 ម៉ោង ឬច្រើនជាងនេះ)',
  'More events: opens the day':'ព្រឹត្តិការណ៍ច្រើនទៀត៖ បើកថ្ងៃនោះ',
  'Random: base time, the fade is the window':'ចៃដន្យ៖ ម៉ោងគោល ផ្នែកស្រាលគឺជាចន្លោះ',
  'Runs only if the condition is false':'ដំណើរការតែពេលលក្ខខណ្ឌមិនពិត',
  'Sunrise / sunset of this week':'ថ្ងៃរះ / ថ្ងៃលិច នៃសប្តាហ៍នេះ',
  'All schedulers':'កាលវិភាគទាំងអស់',
  'Not in a group':'មិនមានក្នុងក្រុម',
  'More long periods':'រយៈពេលវែងច្រើនទៀត',
  '+{n} long':'+{n} វែង',
  'Show {day}':'បង្ហាញថ្ងៃ{day}',
  '{n} of {total} schedulers':'{n} ក្នុងចំណោមកាលវិភាគ {total}',
  'on for {n} min':'បើករយៈពេល {n} នាទី',
  'on for {a}–{b} min at random':'បើករយៈពេល {a}–{b} នាទី ចៃដន្យ',
  'no off event':'គ្មានព្រឹត្តិការណ៍បិទ',
  'only if the condition is false':'តែពេលលក្ខខណ្ឌមិនពិត',
  'only if the condition is true':'តែពេលលក្ខខណ្ឌពិត',
  'random {r} ({a}–{b})':'ចៃដន្យ {r} ({a}–{b})',
  'forced':'បង្ខំ',
  '… {n} more':'… ច្រើនទៀត {n}',
  'recurring':'ធ្វើម្តងទៀត',

  // ---- logs
  'Close logs':'បិទកំណត់ហេតុ',
  'Warnings':'ការព្រមាន',
  'Errors':'កំហុស',
  'Search the log':'ស្វែងរកក្នុងកំណត់ហេតុ',
  'Log lines':'បន្ទាត់កំណត់ហេតុ',
  'Clear log':'សម្អាតកំណត់ហេតុ',
  'Log cleared':'បានសម្អាតកំណត់ហេតុ',
  'No lines match the filter.':'គ្មានបន្ទាត់ត្រូវនឹងតម្រងទេ។',
  'The log is empty.':'កំណត់ហេតុទទេ។',
  '{n} of {total} lines':'{n} ក្នុងចំណោម {total} បន្ទាត់',
  'debug mode on':'របៀបបំបាត់កំហុសបើក',

  // ---- settings
  'Close settings':'បិទការកំណត់',
  'Save settings':'រក្សាទុកការកំណត់',
  'Settings saved':'បានរក្សាទុកការកំណត់',
  'The language of this page. It is remembered in this browser.':'ភាសានៃទំព័រនេះ។ វាត្រូវបានចងចាំក្នុងកម្មវិធីរុករកនេះ។',
  'Retries when an entity doesn’t respond':'ការព្យាយាមម្តងទៀតពេលឧបករណ៍មិនឆ្លើយតប',
  'The first check is after 5 seconds, then one every minute.':'ការពិនិត្យលើកដំបូងនៅបន្ទាប់ពី 5 វិនាទី បន្ទាប់មករាល់នាទី។',
  'Fewer retries':'ព្យាយាមតិចជាង',
  'More retries':'ព្យាយាមច្រើនជាង',
  'Notify on error':'ជូនដំណឹងពេលមានកំហុស',
  'Notifier used when an action fails. Notifiers are set up in Home Assistant.':'ឧបករណ៍ជូនដំណឹងដែលប្រើពេលសកម្មភាពបរាជ័យ។ ត្រូវកំណត់វាក្នុង Home Assistant។',
  'Loading the list…':'កំពុងផ្ទុកបញ្ជី…',
  'Always show details':'បង្ហាញព័ត៌មានលម្អិតជានិច្ច',
  'Show every scheduler’s details in the list. The arrow still hides them one by one.':'បង្ហាញព័ត៌មានលម្អិតរបស់កាលវិភាគនីមួយៗក្នុងបញ្ជី។ ព្រួញនៅតែអាចលាក់វាម្តងមួយៗ។',
  'Switches in Home Assistant':'កុងតាក់ក្នុង Home Assistant',
  'Creates a switch for every scheduler through MQTT. The broker is found automatically; set it in the app configuration to use another one.':'បង្កើតកុងតាក់សម្រាប់កាលវិភាគនីមួយៗតាមរយៈ MQTT។ ប្រព័ន្ធរកឃើញ broker ដោយស្វ័យប្រវត្តិ ចង់ប្រើមួយផ្សេងសូមកំណត់ក្នុងការកំណត់កម្មវិធី។',
  'Status: {status}.':'ស្ថានភាព៖ {status}។',
  'Theme':'រូបរាង',
  'Automatic follows the light or dark theme of your device.':'ស្វ័យប្រវត្តិ ធ្វើតាមរូបរាងភ្លឺ ឬងងឹតនៃឧបករណ៍របស់អ្នក។',
  'Automatic':'ស្វ័យប្រវត្តិ',
  'Light':'ភ្លឺ',
  'Dark':'ងងឹត',
  'Debug mode':'របៀបបំបាត់កំហុស',
  'Writes detailed lines to the log. The log grows quickly, so turn it off when you’re done.':'សរសេរបន្ទាត់លម្អិតទៅកំណត់ហេតុ។ កំណត់ហេតុធំលឿន ដូច្នេះសូមបិទវាពេលរួចរាល់។',
  'Hidden entities':'ឧបករណ៍ដែលត្រូវលាក់',
  'Entities you never want in the list, one pattern per line. Use * as a wildcard, for example <code>switch.*_led</code>.':'ឧបករណ៍ដែលអ្នកមិនចង់ឱ្យមានក្នុងបញ្ជី មួយគំរូក្នុងមួយបន្ទាត់។ ប្រើ * ជាអក្សរជំនួស ឧទាហរណ៍ <code>switch.*_led</code>។'
};

/* Is a translation missing? Filled while the page runs in Khmer; the tests read it. */
const MISSING = new Set();

function tr(key, params){
  let s = key;
  if (LANG === 'km'){
    if (Object.prototype.hasOwnProperty.call(KM, key)) s = KM[key];
    else MISSING.add(key);
  }
  return params ? s.replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m)) : s;
}
function trn(n, one, other){ return tr(n === 1 ? one : other, { n }); }

function detectLang(){
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && LANGS[q]) return q;
  } catch (e) {}
  try {
    const saved = localStorage.getItem('ss-lang');
    if (saved && LANGS[saved]) return saved;
  } catch (e) {}                                           // storage can be blocked inside the Home Assistant frame
  return /^km\b/i.test(navigator.language || '') ? 'km' : 'en';
}
function setLang(code, persist){
  LANG = LANGS[code] ? code : 'en';
  if (persist){ try { localStorage.setItem('ss-lang', LANG); } catch (e) {} }
}

/* Static text of index.html:
     data-i18n                  the content is the English key
     data-i18n-aria-label="…"   the same for the attributes aria-label, title and placeholder */
function applyStaticI18n(root){
  root = root || document;
  root.querySelectorAll('[data-i18n]').forEach(el => {
    if (!el._k) el._k = el.getAttribute('data-i18n') || el.textContent.trim();
    el.textContent = tr(el._k);
  });
  for (const attr of ['aria-label', 'title', 'placeholder']){
    root.querySelectorAll('[data-i18n-' + attr + ']').forEach(el => el.setAttribute(attr, tr(el.getAttribute('data-i18n-' + attr))));
  }
}
