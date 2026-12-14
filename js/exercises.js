/* ==========================================================================
   IRONFIT — exercises.js
   The exercise database (27 exercises, Arabic + English), the library page,
   the popular-exercises strip on the home page and the technique sheet on
   exercise-details.html.

   Demonstrations: each exercise can carry a YouTube video id and its channel.
   Those ids were checked against YouTube's oEmbed endpoint before shipping;
   an exercise without a verified video shows a labelled animated illustration
   instead, and the UI says which one you are looking at.
   ========================================================================== */
(function () {
  'use strict';

  var t = function (k, v) { return window.IronI18n.t(k, v); };
  var UI = window.IronUI;

  /* ------------------------------------------------------------- videos -- */
  window.IRONFIT_VIDEOS = {
    'barbell-bench-press': { id: '8laBBEpDgac', channel: "Juggernaut Training Systems" },
    'incline-dumbbell-press': { id: 'LYZDsNv8kJ8', channel: "Renaissance Periodization" },
    'dumbbell-fly': { id: 'fKHCefJ9aP4', channel: "Buff Dudes Workouts" },
    'cable-crossover': { id: 'mFJj1Z4-jF8', channel: "Mark Ottobre" },
    'push-ups': { id: 'WDIpL0pjun0', channel: "National Academy of Sports Medicine (NASM)" },
    'lat-pulldown': { id: 'EOsjNqfkxRU', channel: "Anytime Fitness" },
    'seated-cable-row': { id: 'lJoozxC0Rns', channel: "PureGym" },
    'pull-ups': { id: 'VuX7uI9XLNU', channel: "Kelsey Heenan" },
    'chest-supported-row': { id: 'llFTFDwmGcw', channel: "Colossus Fitness" },
    'dumbbell-shoulder-press': { id: 'poD_-zaG9hk', channel: "Nuffield Health" },
    'lateral-raises': { id: 'v_ZkxWzYnMc', channel: "Jeff Nippard" },
    'rear-delt-fly': { id: 'lPt0GqwaqEw', channel: "Mind Pump TV" },
    'dumbbell-curl': { id: 'cBSD6mQIPQk', channel: "Nuffield Health" },
    'hammer-curl': { id: 'CFBZ4jN1CMI', channel: "National Academy of Sports Medicine (NASM)" },
    'ez-bar-curl': { id: 'zzQJmA2C9XY', channel: "Allison Ethier" },
    'triceps-pushdown': { id: 'NtsMXK8rxX0', channel: "Mind Pump TV" },
    'overhead-triceps-extension': { id: 'X-iV-cG8cYs', channel: "Colossus Fitness" },
    'close-grip-push-ups': { id: 'IrvvfLDyr7k', channel: "Fit Father Project" },
    'squats': { id: '-bJIpOq-LWk', channel: "National Academy of Sports Medicine (NASM)" },
    'leg-press': { id: '8vk6rWMSxOk', channel: "Renaissance Periodization" },
    'leg-curl': { id: 'SbSNUXPRkc8', channel: "PureGym" },
    'leg-extension': { id: 'xd9m2S_Rw4s', channel: "Morgan, M.S., CPT, WFS, FNS" },
    'calf-raises': { id: 'k8ipHzKeAkQ', channel: "Children's Hospital Colorado" },
    'plank': { id: 'mwlp75MS6Rg', channel: "National Academy of Sports Medicine (NASM)" },
    'crunches': { id: 'Xyd_fa5zoEU', channel: "LIVESTRONG" },
    'hanging-knee-raises': { id: 'dmwMfjPQIP8', channel: "Renaissance Periodization" },
    'reverse-crunches': { id: 'XY8KzdDcMFg', channel: "PureGym" },
  };

  /* Sets, reps and rest by goal. Shared with the plan generator. */
  var PRESETS = [
    { goal: 'hypertrophy', sets: 4, reps: '8–12', rest: '60–90s' },
    { goal: 'strength',    sets: 5, reps: '3–5',  rest: '150–180s' },
    { goal: 'fatloss',     sets: 3, reps: '12–15', rest: '45–60s' },
    { goal: 'endurance',   sets: 3, reps: '15–20', rest: '30–45s' }
  ];
  window.IronPrescriptions = PRESETS;

  /* Filled from the verification pass: id + channel name, or null. */
  var VIDEOS = window.IRONFIT_VIDEOS || {};

  /* --------------------------------------------------------------- data -- */
  var EXERCISES = [
    {
      id: 'barbell-bench-press', name: { en: 'Barbell Bench Press', ar: 'بنش برس بالبار' },
      muscle: 'chest', secondary: ['triceps', 'shoulders'], equipment: 'barbell', difficulty: 'intermediate', type: 'compound',
      demo: 'chest',
      steps: {
        en: ['Lie flat with your eyes under the bar and your feet planted on the floor.',
             'Pull your shoulder blades back and down, then unrack with straight arms.',
             'Lower the bar under control to the middle of your chest, elbows about 45° from your body.',
             'Press back up until your arms are straight, keeping the shoulder blades tucked.'],
        ar: ['اتمدد على البنش وعينك تحت البار وقدماك ثابتة على الأرض.',
             'اسحب لوح الكتف لتحت وللخلف، وبعدين شيل البار من الحامل بذراعين مستقيمين.',
             'نزّل البار بتحكم لمنتصف صدرك، والكوعين حوالي ٤٥ درجة عن جسمك.',
             'اضغط لفوق لحد ما ذراعيك تستقيم، مع الحفاظ على لوح الكتف مسحوب.']
      },
      breathing: {
        en: 'Inhale on the way down, hold the brace at the bottom, exhale as you press past the hardest point.',
        ar: 'خد نفس وانت بتنزل، ثبّت الحبس في القاع، واطلع النفس وانت بتدفع بعد أصعب نقطة.'
      },
      mistakes: {
        en: [{ t: 'Bouncing the bar off the chest', d: 'It shifts the load to the ribcage and loses tension.' },
             { t: 'Flaring the elbows to 90°', d: 'Adds shoulder strain; keep them closer to the torso.' },
             { t: 'Lifting the hips off the bench', d: 'You lose the leg drive and the brace.' }],
        ar: [{ t: 'ترديد البار على الصدر', d: 'بينقل الحمل للقفص الصدري وبيضيّع الشد.' },
             { t: 'فتح الكوعين لـ ٩٠ درجة', d: 'بيزود الضغط على الكتف؛ خليهم أقرب للجسم.' },
             { t: 'رفع الحوض عن البنش', d: 'بتفقد دفع الرجل والثبات.' }]
      },
      safety: {
        en: 'Always use a spotter or safety pins when you train near your limit. Stop if you feel sharp shoulder pain.',
        ar: 'استخدم مساعد أو أمان الحامل دايمًا لما تقرب من أقصى وزن. وقف لو حسيت بألم حاد في الكتف.'
      }
    },
    {
      id: 'incline-dumbbell-press', name: { en: 'Incline Dumbbell Press', ar: 'بنش دامبل مائل' },
      muscle: 'chest', secondary: ['shoulders', 'triceps'], equipment: 'dumbbell', difficulty: 'intermediate', type: 'compound',
      demo: 'chest',
      steps: {
        en: ['Set the bench to about 30° and sit with the dumbbells on your thighs.',
             'Kick the weights up one at a time and lie back with them at chest level.',
             'Press up and slightly together until your arms are almost straight.',
             'Lower under control until you feel a stretch across the chest.'],
        ar: ['اضبط البنش على حوالي ٣٠ درجة واقعد والدامبلات على فخذيك.',
             'ارفع الأوزان واحدة واحدة واتمدد لورا وهما عند مستوى صدرك.',
             'اضغط لفوق وبشكل متقارب شوية لحد ما ذراعيك يقربوا يستقيموا.',
             'نزّل بتحكم لحد ما تحس بتمدد في الصدر.']
      },
      breathing: { en: 'Inhale as you lower, exhale as you press up.', ar: 'خد نفس وانت بتنزل، واطلع النفس وانت بتضغط لفوق.' },
      mistakes: {
        en: [{ t: 'Bench angle too steep', d: 'Above 45° the front delts take over from the chest.' },
             { t: 'Clanging the dumbbells together', d: 'It releases tension at the top of every rep.' }],
        ar: [{ t: 'زاوية البنش عالية أوي', d: 'فوق ٤٥ درجة الكتف الأمامي بياخد الشغل من الصدر.' },
             { t: 'خبط الدامبلات في بعض', d: 'بيضيّع الشد في أعلى كل تكرار.' }]
      },
      safety: { en: 'Bring the dumbbells down to your thighs before you sit up — do not sit up with them overhead.', ar: 'نزّل الدامبلات على فخذيك قبل ما تقعد — متقعدش وهما فوق راسك.' }
    },
    {
      id: 'dumbbell-fly', name: { en: 'Dumbbell Fly', ar: 'تفريغ دامبل (فلاي)' },
      muscle: 'chest', secondary: ['shoulders'], equipment: 'dumbbell', difficulty: 'beginner', type: 'isolation',
      demo: 'chest',
      steps: {
        en: ['Lie on a flat bench with a dumbbell in each hand above your chest, palms facing each other.',
             'Keep a soft, fixed bend in the elbows.',
             'Open your arms out to the sides in a wide arc until you feel a chest stretch.',
             'Bring the weights back together along the same arc.'],
        ar: ['اتمدد على بنش مستوي وفي كل إيد دامبل فوق صدرك، الكفين متقابلين.',
             'خلي الكوعين منحنيين انحناءة ثابتة وخفيفة.',
             'افتح ذراعيك للجنبين في قوس واسع لحد ما تحس بتمدد في الصدر.',
             'رجّع الوزنين لبعض على نفس القوس.']
      },
      breathing: { en: 'Inhale as the arms open, exhale as they come back together.', ar: 'خد نفس وانت بتفتح، واطلع النفس وانت بترجّع.' },
      mistakes: {
        en: [{ t: 'Bending the elbows into a press', d: 'It becomes a sloppy dumbbell press instead of a fly.' },
             { t: 'Going too deep', d: 'Over-stretching the front of the shoulder is the usual cause of pain here.' }],
        ar: [{ t: 'تحويل الحركة لبنش', d: 'بتبقى بنش دامبل مش فلاي.' },
             { t: 'النزول لمسافة كبيرة', d: 'التمدد الزيادة في مقدمة الكتف سبب شائع للألم هنا.' }]
      },
      safety: { en: 'Use light weights and stop the stretch before the shoulder complains. This is not a strength exercise.', ar: 'استخدم أوزان خفيفة ووقف التمدد قبل ما الكتف يشتكي. دي مش تمرين قوة.' }
    },
    {
      id: 'cable-crossover', name: { en: 'Cable Crossover', ar: 'كابل كروس أوفر' },
      muscle: 'chest', secondary: ['shoulders'], equipment: 'cable', difficulty: 'intermediate', type: 'isolation',
      demo: 'chest',
      steps: {
        en: ['Set both pulleys above shoulder height and take a handle in each hand.',
             'Step forward into a split stance with a slight forward lean.',
             'Bring the handles together in front of your chest in a hugging arc.',
             'Return slowly until you feel the chest stretch, without letting the shoulders roll forward.'],
        ar: ['اضبط البكرتين أعلى من مستوى كتفك وامسك مقبض في كل إيد.',
             'خطوة لقدام بوضعية مفتوحة وميل بسيط لقدام.',
             'قرّب المقبضين قدام صدرك في قوس زي الحضن.',
             'ارجع ببطء لحد ما تحس بتمدد الصدر، من غير ما كتفك يتدحرج لقدام.']
      },
      breathing: { en: 'Exhale as you bring the handles together, inhale on the return.', ar: 'اطلع النفس وانت بتقرّب، وخد نفس وانت راجع.' },
      mistakes: {
        en: [{ t: 'Leaning in with body weight', d: 'The torso should stay still; the arms do the work.' },
             { t: 'Straight arms with locked elbows', d: 'Keeps the biceps tendon under load; keep a small bend.' }],
        ar: [{ t: 'الميل بوزن الجسم', d: 'الجذع يفضل ثابت والذراعين هي اللي تشتغل.' },
             { t: 'ذراعين مستقيمين تمامًا', d: 'بيحمّل وتر البايسبس؛ سيب انحناءة صغيرة.' }]
      },
      safety: { en: 'Keep the movement in front of the body — crossing behind the shoulder line strains the joint.', ar: 'خلي الحركة قدام الجسم — التمرير ورا خط الكتف بيشد المفصل.' }
    },
    {
      id: 'push-ups', name: { en: 'Push-ups', ar: 'تمرين الضغط' },
      muscle: 'chest', secondary: ['triceps', 'shoulders', 'abs'], equipment: 'bodyweight', difficulty: 'beginner', type: 'compound',
      demo: 'chest',
      steps: {
        en: ['Start in a plank with hands slightly wider than your shoulders.',
             'Keep a straight line from head to heels and brace the abs.',
             'Lower your chest until it is a fist from the floor, elbows about 45°.',
             'Press back up without letting the hips sag or pike.'],
        ar: ['ابدأ في وضع البلانك وإيديك أوسع شوية من كتفيك.',
             'خلي جسمك خط مستقيم من راسك لكعبك وشدّ البطن.',
             'نزّل صدرك لحد ما يقرب من الأرض بقبضة، والكوعين حوالي ٤٥ درجة.',
             'اضغط لفوق من غير ما الحوض ينهار أو يطلع لفوق.']
      },
      breathing: { en: 'Inhale as you lower, exhale as you push away from the floor.', ar: 'خد نفس وانت بتنزل، واطلع النفس وانت بتدفع عن الأرض.' },
      mistakes: {
        en: [{ t: 'Hips sagging', d: 'It loads the lower back instead of the chest.' },
             { t: 'Half reps', d: 'Going a fist from the floor is the standard depth.' }],
        ar: [{ t: 'انهيار الحوض', d: 'بيحمّل أسفل الظهر بدل الصدر.' },
             { t: 'تكرارات ناقصة', d: 'النزول لمسافة قبضة من الأرض هو المدى القياسي.' }]
      },
      safety: { en: 'If your wrists complain, do them on fists or on push-up handles. Elevate your hands to make it easier.', ar: 'لو رسغك بيشتكي، اعملها على قبضات أو على مقابض. ارفع إيديك على سطح لتسهيلها.' }
    },

    {
      id: 'lat-pulldown', name: { en: 'Lat Pulldown', ar: 'سحب أمامي (لات بول داون)' },
      muscle: 'back', secondary: ['biceps'], equipment: 'cable', difficulty: 'beginner', type: 'compound',
      demo: 'back',
      steps: {
        en: ['Sit with your thighs under the pads and grip the bar slightly wider than shoulder width.',
             'Lean back about 15° and lift your chest.',
             'Pull the bar to your upper chest by driving your elbows down.',
             'Control the bar back up until your arms are straight.'],
        ar: ['اقعد وفخاذك تحت الوسادات وامسك البار أوسع شوية من كتفيك.',
             'ميّل لورا حوالي ١٥ درجة وارفع صدرك.',
             'اسحب البار لأعلى صدرك بدفع الكوعين لتحت.',
             'تحكم في رجوع البار لفوق لحد ما ذراعيك تستقيم.']
      },
      breathing: { en: 'Exhale as you pull down, inhale as the bar returns.', ar: 'اطلع النفس وانت بتسحب، وخد نفس وانت بترجّع البار.' },
      mistakes: {
        en: [{ t: 'Pulling behind the neck', d: 'Puts the shoulder in an end-range position with load.' },
             { t: 'Swinging the torso', d: 'Turns a back exercise into a body-weight swing.' }],
        ar: [{ t: 'السحب ورا الرقبة', d: 'بيحط الكتف في مدى نهائي مع حمل.' },
             { t: 'ترجيح الجسم', d: 'بيحوّل التمرين لمرجحة بوزن الجسم.' }]
      },
      safety: { en: 'Keep the pull in front of your face. If your shoulders are stiff, use a neutral-grip handle.', ar: 'خلي السحب قدام وشك. لو كتفك متيبس، استخدم مقبض محايد.' }
    },
    {
      id: 'seated-cable-row', name: { en: 'Seated Cable Row', ar: 'سحب أرضي بالكابل' },
      muscle: 'back', secondary: ['biceps'], equipment: 'cable', difficulty: 'beginner', type: 'compound',
      demo: 'back',
      steps: {
        en: ['Sit with a slight knee bend, feet on the platform, and hold the handle with straight arms.',
             'Sit tall with the chest up and the lower back neutral.',
             'Pull the handle to your lower ribs, driving the elbows back past your torso.',
             'Let the arms extend fully without rounding the back.'],
        ar: ['اقعد بركبة منحنية شوية وقدماك على المنصة وامسك المقبض بذراعين مستقيمين.',
             'اقعد مستقيم وصدرك مرفوع وأسفل ظهرك محايد.',
             'اسحب المقبض لأضلاعك السفلية ودافع الكوعين لورا بعد جسمك.',
             'سيب الذراعين يتمددوا بالكامل من غير ما تقوّس ظهرك.']
      },
      breathing: { en: 'Exhale on the pull, inhale as you return the handle.', ar: 'اطلع النفس في السحب، وخد نفس وانت بترجّع.' },
      mistakes: {
        en: [{ t: 'Rocking back and forth', d: 'Momentum replaces the back muscles.' },
             { t: 'Shrugging the shoulders', d: 'Keep them down and back through the whole rep.' }],
        ar: [{ t: 'الترجيح لورا وقدام', d: 'الزخم بيحل محل عضلات الظهر.' },
             { t: 'رفع الكتفين', d: 'خليهم لتحت وللخلف طول التكرار.' }]
      },
      safety: { en: 'Do not round the lower back at the stretch — stop the rep while your spine is still neutral.', ar: 'متقوّسش أسفل ظهرك في التمدد — وقف التكرار وعمودك الفقري لسه محايد.' }
    },
    {
      id: 'pull-ups', name: { en: 'Pull-ups', ar: 'عقلة (بول أب)' },
      muscle: 'back', secondary: ['biceps', 'abs'], equipment: 'bodyweight', difficulty: 'advanced', type: 'compound',
      demo: 'back',
      steps: {
        en: ['Hang from the bar with an overhand grip slightly wider than your shoulders.',
             'Pull your shoulder blades down before you bend the arms.',
             'Pull until your chin passes the bar, elbows driving to your ribs.',
             'Lower under control all the way to a straight-arm hang.'],
        ar: ['اتعلّق بالبار بقبضة من فوق أوسع شوية من كتفيك.',
             'اسحب لوح الكتف لتحت قبل ما تثني ذراعيك.',
             'اسحب لحد ما دقنك تعدّي البار والكوعين تتجه لأضلاعك.',
             'انزل بتحكم لحد التعليق بذراعين مستقيمين.']
      },
      breathing: { en: 'Exhale as you pull up, inhale as you lower.', ar: 'اطلع النفس وانت بتطلع، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Kipping to get reps', d: 'Swinging the legs turns it into a different exercise.' },
             { t: 'Stopping the range short', d: 'Dead-hang at the bottom is part of the rep.' }],
        ar: [{ t: 'المرجحة لزيادة التكرارات', d: 'ترجيح الرجلين بيحوّله لتمرين تاني.' },
             { t: 'مدى ناقص', d: 'التعليق الكامل في القاع جزء من التكرار.' }]
      },
      safety: { en: 'If you cannot control the lowering, use a band or the assisted machine first.', ar: 'لو مش قادر تتحكم في النزول، استخدم مطاط أو جهاز مساعد الأول.' }
    },
    {
      id: 'chest-supported-row', name: { en: 'Chest-Supported Row', ar: 'سحب بدعم الصدر' },
      muscle: 'back', secondary: ['biceps', 'shoulders'], equipment: 'dumbbell', difficulty: 'intermediate', type: 'compound',
      demo: 'back',
      steps: {
        en: ['Set an incline bench to about 30° and lie chest-down with a dumbbell in each hand.',
             'Let the arms hang straight down and keep the chest on the pad.',
             'Row the dumbbells to your ribs, squeezing the shoulder blades together.',
             'Lower slowly until the arms are straight again.'],
        ar: ['اضبط بنش مائل على ٣٠ درجة واتمدد وصدرك على البنش وفي كل إيد دامبل.',
             'سيب ذراعيك تتدلى لتحت وخلي صدرك على الوسادة.',
             'اسحب الدامبلات لأضلاعك واضغط لوح الكتف مع بعض.',
             'انزل ببطء لحد ما ذراعيك تستقيم تاني.']
      },
      breathing: { en: 'Exhale on the row, inhale on the lowering.', ar: 'اطلع النفس في السحب، وخد نفس في النزول.' },
      mistakes: {
        en: [{ t: 'Lifting the chest off the pad', d: 'That is the point of this exercise — stay pinned.' },
             { t: 'Pulling with the arms only', d: 'Start the pull from the shoulder blades.' }],
        ar: [{ t: 'رفع الصدر عن الوسادة', d: 'ده سبب استخدام التمرين — فضل ملزوق.' },
             { t: 'السحب بالذراعين بس', d: 'ابدأ السحب من لوح الكتف.' }]
      },
      safety: { en: 'This is the back exercise to choose if your lower back dislikes free rows.', ar: 'ده تمرين الظهر اللي تختاره لو أسفل ظهرك بيتضايق من السحب الحر.' }
    },

    {
      id: 'dumbbell-shoulder-press', name: { en: 'Dumbbell Shoulder Press', ar: 'ضغط أكتاف بالدامبل' },
      muscle: 'shoulders', secondary: ['triceps'], equipment: 'dumbbell', difficulty: 'intermediate', type: 'compound',
      demo: 'shoulders',
      steps: {
        en: ['Sit on an upright bench with a dumbbell at shoulder height in each hand.',
             'Brace the abs and keep the ribs down.',
             'Press the weights up until the arms are straight, without shrugging.',
             'Lower until the elbows are just below shoulder height.'],
        ar: ['اقعد على بنش عمودي وفي كل إيد دامبل عند مستوى كتفك.',
             'شدّ البطن وخلي الأضلاع لتحت.',
             'اضغط لفوق لحد ما ذراعيك تستقيم من غير ما ترفع كتفك.',
             'انزل لحد ما الكوعين ينزلوا شوية تحت مستوى الكتف.']
      },
      breathing: { en: 'Exhale as you press up, inhale on the way down.', ar: 'اطلع النفس وانت بتضغط، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Arching the lower back', d: 'It turns a shoulder press into an incline press.' },
             { t: 'Pressing behind the head', d: 'The path should stay over the shoulders.' }],
        ar: [{ t: 'تقويس أسفل الظهر', d: 'بيحوّل التمرين لبنش مائل.' },
             { t: 'الضغط ورا الراس', d: 'المسار يفضل فوق الكتفين.' }]
      },
      safety: { en: 'If pressing overhead hurts the shoulder, switch to a neutral grip or an incline press.', ar: 'لو الضغط لفوق بيوجع كتفك، حوّل لقبضة محايدة أو بنش مائل.' }
    },
    {
      id: 'lateral-raises', name: { en: 'Lateral Raises', ar: 'رفرفة جانبية' },
      muscle: 'shoulders', secondary: [], equipment: 'dumbbell', difficulty: 'beginner', type: 'isolation',
      demo: 'shoulders',
      steps: {
        en: ['Stand tall with light dumbbells at your sides and a soft bend in the elbows.',
             'Raise the arms out to the sides until they are level with your shoulders.',
             'Lead with the elbows, not the hands.',
             'Lower slowly over two to three seconds.'],
        ar: ['قف مستقيم ودامبلات خفيفة على جنبيك وكوعين منحنيين انحناءة خفيفة.',
             'ارفع ذراعيك للجنبين لحد ما يبقوا في مستوى كتفك.',
             'خلي الكوع هو اللي يقود، مش الإيد.',
             'انزل ببطء في تلات ثواني.']
      },
      breathing: { en: 'Exhale as you raise, inhale as you lower.', ar: 'اطلع النفس وانت بترفع، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Using too much weight', d: 'The body swings and the side delt stops working.' },
             { t: 'Shrugging as you lift', d: 'Keeps the traps dominant; keep the shoulders down.' }],
        ar: [{ t: 'وزن كبير', d: 'الجسم بيترجح والعضلة الجانبية بتبطّل تشتغل.' },
             { t: 'رفع الكتفين مع الحركة', d: 'بيخلي الترابيس هي المسيطرة؛ خلي الكتف لتحت.' }]
      },
      safety: { en: 'Stopping at shoulder height is enough. Raising above it loads the joint with no extra benefit.', ar: 'الوصول لمستوى الكتف كفاية. الرفع أعلى منه بيحمّل المفصل بدون فايدة زيادة.' }
    },
    {
      id: 'rear-delt-fly', name: { en: 'Rear Delt Fly', ar: 'رفرفة خلفية' },
      muscle: 'shoulders', secondary: ['back'], equipment: 'dumbbell', difficulty: 'beginner', type: 'isolation',
      demo: 'shoulders',
      steps: {
        en: ['Hinge forward at the hips until your chest is close to parallel with the floor.',
             'Let the dumbbells hang below your chest with a small elbow bend.',
             'Raise the arms out to the sides until they line up with your torso.',
             'Lower slowly and keep the neck relaxed.'],
        ar: ['ميّل من الحوض لقدام لحد ما صدرك يقرب يكون موازي للأرض.',
             'سيب الدامبلات تتدلى تحت صدرك مع انحناءة صغيرة في الكوع.',
             'ارفع ذراعيك للجنبين لحد ما يتماشوا مع جذعك.',
             'انزل ببطء وخلي رقبتك مرتخية.']
      },
      breathing: { en: 'Exhale as you lift, inhale on the return.', ar: 'اطلع النفس وانت بترفع، وخد نفس وانت راجع.' },
      mistakes: {
        en: [{ t: 'Standing too upright', d: 'The traps take over; hinge properly.' },
             { t: 'Swinging the weights', d: 'Light weights and a slow tempo work better here.' }],
        ar: [{ t: 'الوقوف مستقيم أوي', d: 'الترابيس بتاخد الشغل؛ ميل صح.' },
             { t: 'مرجحة الأوزان', d: 'أوزان خفيفة وإيقاع بطيء أفضل هنا.' }]
      },
      safety: { en: 'Keep the lower back neutral in the hinge — bend the knees slightly and brace.', ar: 'خلي أسفل ظهرك محايد في الميل — اثني الركبة شوية وشدّ البطن.' }
    },

    {
      id: 'dumbbell-curl', name: { en: 'Dumbbell Curl', ar: 'بايسبس دامبل' },
      muscle: 'biceps', secondary: [], equipment: 'dumbbell', difficulty: 'beginner', type: 'isolation',
      demo: 'biceps',
      steps: {
        en: ['Stand with a dumbbell in each hand, palms forward, elbows close to your sides.',
             'Curl one or both weights up without moving the upper arm.',
             'Squeeze at the top, then lower over two to three seconds.',
             'Stop just short of locking the elbows at the bottom.'],
        ar: ['قف وفي كل إيد دامبل والكفين لقدام والكوعين قريبين من جنبيك.',
             'ارفع الوزن من غير ما العضد يتحرك.',
             'اضغط في الأعلى، وبعدين انزل في تلات ثواني.',
             'وقف قبل ما تقفل الكوع تمامًا في القاع.']
      },
      breathing: { en: 'Exhale as you curl, inhale as you lower.', ar: 'اطلع النفس وانت بترفع، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Swinging the body', d: 'The hips are doing the lift, not the biceps.' },
             { t: 'Elbows drifting forward', d: 'Keep the upper arm still and vertical.' }],
        ar: [{ t: 'ترجيح الجسم', d: 'الحوض هو اللي بيرفع مش البايسبس.' },
             { t: 'تقدّم الكوعين', d: 'خلي العضد ثابت وعمودي.' }]
      },
      safety: { en: 'If the elbow tendon aches, reduce the weight and slow the lowering.', ar: 'لو وتر الكوع بيوجع، قلّل الوزن وبطّئ النزول.' }
    },
    {
      id: 'hammer-curl', name: { en: 'Hammer Curl', ar: 'هامر كيرل' },
      muscle: 'biceps', secondary: [], equipment: 'dumbbell', difficulty: 'beginner', type: 'isolation',
      demo: 'biceps',
      steps: {
        en: ['Hold the dumbbells with a neutral grip — palms facing each other.',
             'Keep the elbows pinned to your sides.',
             'Curl up without rotating the wrist.',
             'Lower under control to a straight arm.'],
        ar: ['امسك الدامبلات بقبضة محايدة — الكفين متقابلين.',
             'خلي الكوعين ملزوقين في جنبيك.',
             'ارفع من غير ما تلف الرسغ.',
             'انزل بتحكم لحد استقامة الذراع.']
      },
      breathing: { en: 'Exhale on the way up, inhale on the way down.', ar: 'اطلع النفس وانت بتطلع، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Leaning back to finish the rep', d: 'A sign the weight is too heavy.' },
             { t: 'Letting the elbows travel forward', d: 'Keeps the upper arm vertical instead.' }],
        ar: [{ t: 'الميل لورا لإكمال التكرار', d: 'علامة إن الوزن تقيل.' },
             { t: 'سفر الكوعين لقدام', d: 'خلي العضد عمودي.' }]
      },
      safety: { en: 'This grip is usually kinder on the elbow than a straight bar curl.', ar: 'القبضة دي عادة أرحم على الكوع من البار المستقيم.' }
    },
    {
      id: 'ez-bar-curl', name: { en: 'EZ-Bar Curl', ar: 'بايسبس بار متعرج' },
      muscle: 'biceps', secondary: [], equipment: 'barbell', difficulty: 'beginner', type: 'isolation',
      demo: 'biceps',
      steps: {
        en: ['Grip the EZ bar on the angled sections with your elbows at your sides.',
             'Curl the bar up without letting the elbows drift forward.',
             'Pause briefly at the top.',
             'Lower over two to three seconds until the arms are almost straight.'],
        ar: ['امسك البار المتعرج من الأجزاء المائلة والكوعين في جنبيك.',
             'ارفع البار من غير ما الكوعين يتقدموا.',
             'استنى لحظة في الأعلى.',
             'انزل في تلات ثواني لحد ما ذراعيك يقربوا يستقيموا.']
      },
      breathing: { en: 'Exhale as you curl up, inhale as you lower.', ar: 'اطلع النفس وانت بترفع، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Gripping too wide', d: 'Wide grips shift work to the inner elbow.' },
             { t: 'Bouncing at the bottom', d: 'It removes the hardest part of the rep.' }],
        ar: [{ t: 'القبضة واسعة أوي', d: 'القبضة الواسعة بتنقل الشغل لمفصل الكوع الداخلي.' },
             { t: 'الترديد في القاع', d: 'بيشيل أصعب جزء من التكرار.' }]
      },
      safety: { en: 'The angled grip reduces wrist strain — keep the wrists straight, not curled.', ar: 'القبضة المتعرجة بتقلل شد الرسغ — خلي رسغك مستقيم مش مثني.' }
    },

    {
      id: 'triceps-pushdown', name: { en: 'Triceps Pushdown', ar: 'ترايسبس كابل (دفع لتحت)' },
      muscle: 'triceps', secondary: [], equipment: 'cable', difficulty: 'beginner', type: 'isolation',
      demo: 'triceps',
      steps: {
        en: ['Set the pulley above shoulder height and grip the rope or bar.',
             'Keep the elbows pinned to your sides and stand tall.',
             'Push the handle down until the arms are straight.',
             'Let the handle rise until the elbows reach about 90°.'],
        ar: ['اضبط البكرة أعلى من كتفك وامسك الحبل أو البار.',
             'خلي الكوعين ملزوقين في جنبيك وقف مستقيم.',
             'ادفع المقبض لتحت لحد ما ذراعيك تستقيم.',
             'سيب المقبض يرجع لفوق لحد ما الكوعين يوصلوا ٩٠ درجة.']
      },
      breathing: { en: 'Exhale as you push down, inhale as you return.', ar: 'اطلع النفس وانت بتدفع، وخد نفس وانت بترجّع.' },
      mistakes: {
        en: [{ t: 'Elbows flaring out', d: 'Keep them tucked; that is the whole exercise.' },
             { t: 'Leaning over the handle', d: 'Use body weight and it becomes a push, not a triceps extension.' }],
        ar: [{ t: 'فتح الكوعين', d: 'خليهم ملزوقين؛ ده أصل التمرين.' },
             { t: 'الميل على المقبض', d: 'استخدام وزن الجسم بيحوّله لدفع مش تمديد ترايسبس.' }]
      },
      safety: { en: 'Keep the wrists neutral. If the elbow aches, use a rope and a lighter weight.', ar: 'خلي رسغك محايد. لو الكوع بيوجع، استخدم حبل ووزن أخف.' }
    },
    {
      id: 'overhead-triceps-extension', name: { en: 'Overhead Triceps Extension', ar: 'تمديد ترايسبس فوق الراس' },
      muscle: 'triceps', secondary: ['shoulders'], equipment: 'dumbbell', difficulty: 'intermediate', type: 'isolation',
      demo: 'triceps',
      steps: {
        en: ['Hold one dumbbell overhead with both hands, or one in each hand.',
             'Keep the elbows pointing forward and close to your head.',
             'Lower the weight behind your head until you feel a stretch.',
             'Extend the arms back to the top without flaring the elbows.'],
        ar: ['امسك دامبل واحد فوق راسك بالاتنين، أو واحد في كل إيد.',
             'خلي الكوعين لقدام وقريبين من راسك.',
             'نزّل الوزن ورا راسك لحد ما تحس بتمدد.',
             'مدّد ذراعيك لفوق تاني من غير ما الكوعين يفتحوا.']
      },
      breathing: { en: 'Inhale as you lower behind the head, exhale as you extend.', ar: 'خد نفس وانت بتنزل ورا الراس، واطلع النفس وانت بتمدّد.' },
      mistakes: {
        en: [{ t: 'Elbows pointing out to the sides', d: 'That turns it into a shoulder movement.' },
             { t: 'Arching the back to press', d: 'Brace the abs and keep the ribs down.' }],
        ar: [{ t: 'الكوعين للجنبين', d: 'ده بيحوّله لحركة كتف.' },
             { t: 'تقويس الظهر للضغط', d: 'شدّ البطن وخلي الأضلاع لتحت.' }]
      },
      safety: { en: 'If overhead positions bother your shoulder, use a cable version at a lower angle.', ar: 'لو الوضع فوق الراس بيضايق كتفك، استخدم نسخة الكابل بزاوية أقل.' }
    },
    {
      id: 'close-grip-push-ups', name: { en: 'Close-Grip Push-ups', ar: 'ضغط بقبضة ضيقة' },
      muscle: 'triceps', secondary: ['chest', 'abs'], equipment: 'bodyweight', difficulty: 'beginner', type: 'compound',
      demo: 'triceps',
      steps: {
        en: ['Start in a plank with the hands directly under your shoulders, index fingers almost touching.',
             'Keep the body in one line and the elbows close to your ribs.',
             'Lower until the chest is a fist from the floor.',
             'Press up until the arms are straight.'],
        ar: ['ابدأ بلانك وإيديك تحت كتفيك مباشرة، والسَّبّابتين قريبين من بعض.',
             'خلي جسمك خط واحد والكوعين قريبين من أضلاعك.',
             'انزل لحد ما صدرك يبقى على مسافة قبضة من الأرض.',
             'اضغط لفوق لحد ما ذراعيك تستقيم.']
      },
      breathing: { en: 'Inhale as you lower, exhale as you press.', ar: 'خد نفس وانت بتنزل، واطلع النفس وانت بتضغط.' },
      mistakes: {
        en: [{ t: 'Elbows flaring wide', d: 'That targets the chest, not the triceps.' },
             { t: 'Hips rising first', d: 'Keep the body moving as one piece.' }],
        ar: [{ t: 'فتح الكوعين', d: 'ده بيستهدف الصدر مش الترايسبس.' },
             { t: 'رفع الحوض الأول', d: 'خلي الجسم يتحرك كقطعة واحدة.' }]
      },
      safety: { en: 'If your wrists hurt, use push-up handles or fists to keep them straight.', ar: 'لو رسغك بيوجع، استخدم مقابض أو قبضات تخليه مستقيم.' }
    },

    {
      id: 'squats', name: { en: 'Squats', ar: 'سكوات' },
      muscle: 'legs', secondary: ['abs', 'back'], equipment: 'barbell', difficulty: 'intermediate', type: 'compound',
      demo: 'legs',
      steps: {
        en: ['Set the bar on your upper back and stand with feet shoulder-width apart.',
             'Brace the abs, keep the chest up and push the hips back and down.',
             'Descend until the thighs are at least parallel to the floor.',
             'Drive through the whole foot to stand back up.'],
        ar: ['حط البار على أعلى ظهرك وقف وقدميك بعرض الكتف.',
             'شدّ البطن وارفع صدرك ودفّ الحوض لورا ولتحت.',
             'انزل لحد ما الفخذ يوصل موازي للأرض على الأقل.',
             'ادفع بالقدم كاملة وانت بترجع تقف.']
      },
      breathing: { en: 'Inhale and brace at the top, hold through the descent, exhale as you stand.', ar: 'خد نفس وشدّ في الأعلى، احبس وانت بتنزل، واطلع النفس وانت بتقف.' }
      ,
      mistakes: {
        en: [{ t: 'Knees collapsing inward', d: 'Push them out over the toes as you stand.' },
             { t: 'Heels lifting', d: 'Signals ankle stiffness or too much weight.' }],
        ar: [{ t: 'دخول الركبة لجوّه', d: 'دفّها لبرّه فوق اتجاه أصابعك وانت بتقف.' },
             { t: 'رفع الكعب', d: 'علامة على تيبس الكاحل أو وزن تقيل.' }]
      },
      safety: { en: 'Use safety pins in a rack when you train heavy. If your knees hurt, reduce depth and load.', ar: 'استخدم أمان الحامل لما تشتغل بأوزان تقيلة. لو ركبك بتوجع، قلّل العمق والوزن.' }
    },
    {
      id: 'leg-press', name: { en: 'Leg Press', ar: 'دفع الأرجل (ليج برس)' },
      muscle: 'legs', secondary: [], equipment: 'machine', difficulty: 'beginner', type: 'compound',
      demo: 'legs',
      steps: {
        en: ['Sit in the machine with your feet flat, shoulder-width apart on the platform.',
             'Release the safeties and lower the platform until your knees reach about 90°.',
             'Keep the lower back and hips on the seat.',
             'Press back up without locking the knees hard.'],
        ar: ['اقعد في الجهاز وقدميك مستوية بعرض الكتف على المنصة.',
             'حرّر أمان الجهاز وانزل بالمنصة لحد ما ركبك توصل ٩٠ درجة.',
             'خلي أسفل ظهرك وحوضك على المقعد.',
             'اضغط لفوق من غير ما تقفل الركبة بعنف.']
      },
      breathing: { en: 'Inhale as you lower, exhale as you press.', ar: 'خد نفس وانت بتنزل، واطلع النفس وانت بتدفع.' },
      mistakes: {
        en: [{ t: 'Lowering until the hips lift off the seat', d: 'That is the classic way to load the lower back.' },
             { t: 'Locking the knees at the top', d: 'Keep a small bend and the tension on the muscle.' }],
        ar: [{ t: 'النزول لحد ما الحوض يطلع عن المقعد', d: 'ده أشهر سبب لتحميل أسفل الظهر.' },
             { t: 'قفل الركبة في الأعلى', d: 'سيب انحناءة صغيرة والشد على العضلة.' }]
      },
      safety: { en: 'Never lower so far that your tailbone lifts. Keep the safeties set.', ar: 'متنزلش لدرجة إن عجب الذنب يترفع. خلي أمان الجهاز مضبوط.' }
    },
    {
      id: 'leg-curl', name: { en: 'Leg Curl', ar: 'ثني الرجل الخلفي (ليج كيرل)' },
      muscle: 'legs', secondary: [], equipment: 'machine', difficulty: 'beginner', type: 'isolation',
      demo: 'legs',
      steps: {
        en: ['Adjust the machine so the pad sits just above your heels.',
             'Lie face down with your knees just off the end of the bench.',
             'Curl the pad towards your glutes.',
             'Lower slowly until the legs are almost straight.'],
        ar: ['اضبط الجهاز عشان الوسادة تبقى فوق كعبك بشوية.',
             'اتمدد على وشك وركبك عند حرف البنش.',
             'اسحب الوسادة ناحية عضلة المؤخرة.',
             'انزل ببطء لحد ما رجلك تقرب تستقيم.']
      },
      breathing: { en: 'Exhale on the curl, inhale on the lowering.', ar: 'اطلع النفس في الثني، وخد نفس في النزول.' },
      mistakes: {
        en: [{ t: 'Lifting the hips off the bench', d: 'Keeps the hamstring from doing the work.' },
             { t: 'Too much weight', d: 'The range shortens and the lower back takes over.' }],
        ar: [{ t: 'رفع الحوض عن البنش', d: 'بيمنع عضلة الفخذ الخلفية من الشغل.' },
             { t: 'وزن كبير', d: 'المدى بيقصر وأسفل الظهر بياخد الشغل.' }]
      },
      safety: { en: 'Stop if you feel cramp behind the knee; reduce the weight and slow down.', ar: 'وقف لو حسيت بتشنج ورا الركبة؛ قلّل الوزن وبطّئ.' }
    },
    {
      id: 'leg-extension', name: { en: 'Leg Extension', ar: 'تمديد الرجل الأمامي (ليج إكستنشن)' },
      muscle: 'legs', secondary: [], equipment: 'machine', difficulty: 'beginner', type: 'isolation',
      demo: 'legs',
      steps: {
        en: ['Sit with your knees lined up with the machine pivot and the pad on your shins.',
             'Hold the handles and keep the hips down in the seat.',
             'Extend the knees until the legs are almost straight.',
             'Lower over two to three seconds.'],
        ar: ['اقعد وخلي ركبك على خط محور الجهاز والوسادة على قصبة رجلك.',
             'امسك المقابض وخلي حوضك لتحت في المقعد.',
             'مدّد الركبة لحد ما رجلك تقرب تستقيم.',
             'انزل في تلات ثواني.']
      },
      breathing: { en: 'Exhale as you extend, inhale as you lower.', ar: 'اطلع النفس وانت بتمدّد، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Snapping into full lockout', d: 'Loads the knee joint with no muscle tension.' },
             { t: 'Hips lifting', d: 'Shortens the range and shifts the load.' }],
        ar: [{ t: 'القفل بعنف في النهاية', d: 'بيحمّل مفصل الركبة بدون شد عضلي.' },
             { t: 'رفع الحوض', d: 'بيقصّر المدى وينقل الحمل.' }]
      },
      safety: { en: 'Use moderate weight — this one is easy to overload, and knee pain is the usual result.', ar: 'استخدم وزن متوسط — التمرين ده سهل تزوّد فيه، والنتيجة عادة وجع ركبة.' }
    },
    {
      id: 'calf-raises', name: { en: 'Calf Raises', ar: 'رفع السمانة' },
      muscle: 'legs', secondary: [], equipment: 'machine', difficulty: 'beginner', type: 'isolation',
      demo: 'legs',
      steps: {
        en: ['Stand with the balls of your feet on a step and the heels free.',
             'Let the heels drop until you feel a stretch in the calves.',
             'Press up onto your toes as high as you can.',
             'Pause at the top, then lower slowly.'],
        ar: ['قف على مقدمة قدميك على درجة والكعب حر.',
             'سيب الكعب ينزل لحد ما تحس بتمدد في السمانة.',
             'اطلع على أطراف أصابعك لأعلى نقطة.',
             'استنى في الأعلى، وبعدين انزل ببطء.']
      },
      breathing: { en: 'Exhale as you rise, inhale as you lower.', ar: 'اطلع النفس وانت بتطلع، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Bouncing the reps', d: 'The stretch at the bottom is where most of the work is.' },
             { t: 'Tiny range of motion', d: 'Full stretch to full contraction.' }],
        ar: [{ t: 'الترديد في التكرارات', d: 'التمدد في القاع هو أهم جزء.' },
             { t: 'مدى صغير', d: 'من التمدد الكامل للانقباض الكامل.' }]
      },
      safety: { en: 'Hold something for balance. If the Achilles is sore, skip the deep stretch.', ar: 'امسك حاجة للتوازن. لو وتر أكيليس بيوجع، استغنى عن التمدد العميق.' }
    },

    {
      id: 'plank', name: { en: 'Plank', ar: 'بلانك' },
      muscle: 'abs', secondary: ['shoulders', 'back'], equipment: 'bodyweight', difficulty: 'beginner', type: 'core',
      demo: 'abs',
      steps: {
        en: ['Set your elbows under your shoulders with forearms on the floor.',
             'Extend the legs and lift the hips so the body is one straight line.',
             'Squeeze the glutes and pull the ribs down towards the hips.',
             'Hold for time without letting the hips sag or rise.'],
        ar: ['حط كوعيك تحت كتفيك والساعدين على الأرض.',
             'مدّد رجليك وارفع الحوض لحد ما جسمك يبقى خط مستقيم.',
             'اضغط عضلة المؤخرة واسحب الأضلاع لتحت ناحية الحوض.',
             'استمر لوقت من غير ما الحوض ينهار أو يطلع.']
      },
      breathing: { en: 'Breathe steadily throughout — short breaths into the ribs, never hold your breath.', ar: 'اتنفس بانتظام طول الوقت — نفس قصير في الأضلاع، ومتحبسش نفسك.' },
      mistakes: {
        en: [{ t: 'Hips sagging', d: 'The lower back takes the load instead of the abs.' },
             { t: 'Holding the breath', d: 'It raises blood pressure and you fatigue faster.' }],
        ar: [{ t: 'انهيار الحوض', d: 'أسفل الظهر بياخد الحمل بدل البطن.' },
             { t: 'حبس النفس', d: 'بيرفع ضغط الدم وبيتعبك أسرع.' }]
      },
      safety: { en: 'Stop when you can no longer hold the line — extra seconds with a sagging back do nothing.', ar: 'وقف لما متقدرش تحافظ على الخط — الثواني الزيادة بظهر منهار ملهاش فايدة.' }
    },
    {
      id: 'crunches', name: { en: 'Crunches', ar: 'كرانش' },
      muscle: 'abs', secondary: [], equipment: 'bodyweight', difficulty: 'beginner', type: 'core',
      demo: 'abs',
      steps: {
        en: ['Lie on your back with knees bent and feet flat.',
             'Place your hands lightly beside your head — do not pull the neck.',
             'Curl the ribs towards the hips, lifting the shoulder blades off the floor.',
             'Lower slowly until the shoulder blades touch again.'],
        ar: ['اتمدد على ضهرك وركبك منحنية وقدماك مستوية.',
             'حط إيديك خفيف على جنب راسك — متسحبش رقبتك.',
             'اسحب الأضلاع ناحية الحوض وارفع لوح الكتف عن الأرض.',
             'انزل ببطء لحد ما لوح الكتف يلمس تاني.']
      },
      breathing: { en: 'Exhale as you curl up, inhale as you lower.', ar: 'اطلع النفس وانت بتطلع، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Pulling the head with the hands', d: 'Neck strain with no extra ab work.' },
             { t: 'Sitting all the way up', d: 'That becomes a hip-flexor exercise.' }],
        ar: [{ t: 'سحب الراس بالإيدين', d: 'شد في الرقبة بدون فايدة للبطن.' },
             { t: 'القعدة الكاملة', d: 'ده بيحوّله لتمرين عضلات الحوض.' }]
      },
      safety: { en: 'If your neck aches, rest your tongue on the roof of your mouth and keep the chin slightly tucked.', ar: 'لو رقبتك بتوجع، حط لسانك على سقف حلقك وخلي دقنك مسحوبة شوية.' }
    },
    {
      id: 'hanging-knee-raises', name: { en: 'Hanging Knee Raises', ar: 'رفع الركب معلق' },
      muscle: 'abs', secondary: ['back'], equipment: 'bodyweight', difficulty: 'advanced', type: 'core',
      demo: 'abs',
      steps: {
        en: ['Hang from a bar with an overhand grip and the shoulders active.',
             'Keep the legs together and the body still.',
             'Raise the knees towards your chest by curling the pelvis.',
             'Lower slowly without swinging.'],
        ar: ['اتعلّق بالبار بقبضة من فوق وكتفك شغّال.',
             'خلي رجليك مع بعض وجسمك ثابت.',
             'ارفع ركبك ناحية صدرك بثني الحوض.',
             'انزل ببطء من غير مرجحة.']
      },
      breathing: { en: 'Exhale as you raise the knees, inhale as you lower them.', ar: 'اطلع النفس وانت بترفع، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Swinging into the next rep', d: 'Momentum replaces the abs.' },
             { t: 'Only lifting the legs', d: 'Curl the pelvis, or it becomes a hip-flexor exercise.' }],
        ar: [{ t: 'المرجحة للتكرار الجاي', d: 'الزخم بيحل محل البطن.' },
             { t: 'رفع الرجلين بس', d: 'اثني الحوض وإلا يبقى تمرين عضلات الحوض.' }]
      },
      safety: { en: 'If your grip fails before your abs, use straps or a captain’s chair instead.', ar: 'لو قبضتك بتضعف قبل بطنك، استخدم أحزمة أو كرسي الكابتن بدلًا منه.' }
    },
    {
      id: 'reverse-crunches', name: { en: 'Reverse Crunches', ar: 'كرانش عكسي' },
      muscle: 'abs', secondary: [], equipment: 'bodyweight', difficulty: 'beginner', type: 'core',
      demo: 'abs',
      steps: {
        en: ['Lie on your back with your knees bent at 90° and your arms by your sides.',
             'Press the lower back gently into the floor.',
             'Curl the pelvis and bring the knees towards your chest.',
             'Lower slowly until the feet return to the start.'],
        ar: ['اتمدد على ضهرك وركبك على ٩٠ درجة وإيديك على جنبيك.',
             'اضغط أسفل ظهرك بلطف على الأرض.',
             'اثني الحوض وهات ركبك ناحية صدرك.',
             'انزل ببطء لحد ما رجلك ترجع لوضع البداية.']
      },
      breathing: { en: 'Exhale as you bring the knees in, inhale as you lower.', ar: 'اطلع النفس وانت بتقرّب ركبك، وخد نفس وانت بتنزل.' },
      mistakes: {
        en: [{ t: 'Using momentum from the legs', d: 'Slow down; the pelvis does the work.' },
             { t: 'Arching the lower back at the bottom', d: 'Keep it pressed down.' }],
        ar: [{ t: 'استخدام زخم الرجلين', d: 'بطّئ؛ الحوض هو اللي يشتغل.' },
             { t: 'تقويس أسفل الظهر في القاع', d: 'خليه مضغوط على الأرض.' }]
      },
      safety: { en: 'This is the gentlest of the ab exercises here — a good choice if hanging hurts your shoulders.', ar: 'ده ألطف تمرين بطن هنا — اختيار كويس لو التعليق بيوجع كتفك.' }
    }
  ];

  /* --------------------------------------------------------------- helpers */
  function byId(id) {
    for (var i = 0; i < EXERCISES.length; i += 1) { if (EXERCISES[i].id === id) { return EXERCISES[i]; } }
    return null;
  }

  function name(ex) { return ex.name[window.IronI18n.lang()] || ex.name.en; }
  function video(ex) { return VIDEOS[ex.id] || null; }
  function demoImage(ex) { return 'images/demo-' + ex.demo + '.svg'; }

  /* The catalogue shows the video's own frame; the illustration is the fallback. */
  function thumb(ex) {
    var v = video(ex);
    return v ? 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg' : demoImage(ex);
  }

  /* ---------------------------------------------------------------- cards */
  function card(ex) {
    var v = video(ex);
    var a = document.createElement('a');
    a.className = 'ex-card';
    a.href = 'exercise-details.html?ex=' + ex.id;
    var alt = name(ex) + (v ? ' demonstration video thumbnail' : ' demonstration illustration');
    a.innerHTML =
      '<div class="ex-media">' +
        '<img src="' + thumb(ex) + '" alt="' + alt + '" loading="lazy" data-fallback="' + demoImage(ex) + '">' +
        '<span class="badge-demo">' + (v ? t('lib.videoBadge') : t('lib.demoLabel')) + '</span>' +
      '</div>' +
      '<div class="ex-body">' +
        '<h3>' + name(ex) + '</h3>' +
        '<div class="ex-meta">' +
          '<span class="badge accent">' + t('muscle.' + ex.muscle) + '</span>' +
          '<span class="badge">' + t('equip.' + ex.equipment) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="ex-foot"><span>' + t('course.' + ex.difficulty) + '</span><span>' + t('type.' + ex.type) + '</span></div>';
    return a;
  }

  /* -------------------------------------------------------------- library */
  var state = { query: '', muscle: 'all', equipment: 'all', difficulty: 'all', type: 'all' };

  function matches(ex) {
    if (state.muscle !== 'all' && ex.muscle !== state.muscle) { return false; }
    if (state.equipment !== 'all' && ex.equipment !== state.equipment) { return false; }
    if (state.difficulty !== 'all' && ex.difficulty !== state.difficulty) { return false; }
    if (state.type !== 'all' && ex.type !== state.type) { return false; }
    if (!state.query) { return true; }
    var hay = [ex.name.en, ex.name.ar, t('muscle.' + ex.muscle), ex.equipment, ex.id].join(' ').toLowerCase();
    return hay.indexOf(state.query.toLowerCase()) !== -1;
  }

  function wireFallbacks(scope) {
    (scope || document).querySelectorAll('.ex-media img[data-fallback]').forEach(function (img) {
      if (img.dataset.wired === '1') { return; }
      img.dataset.wired = '1';
      img.addEventListener('error', function () {
        img.src = img.getAttribute('data-fallback');
        var badge = img.parentNode.querySelector('.badge-demo');
        if (badge) { badge.textContent = t('lib.demoLabel'); }
      });
    });
  }

  function renderLibrary() {
    var grid = document.getElementById('libGrid');
    if (!grid) { return; }
    var list = EXERCISES.filter(matches);
    grid.innerHTML = '';
    list.forEach(function (ex) { grid.appendChild(card(ex)); });
    wireFallbacks(grid);
    var empty = document.getElementById('libEmpty');
    if (empty) { empty.hidden = list.length !== 0; }
    var count = document.getElementById('libCount');
    if (count) { count.textContent = list.length + ' / ' + EXERCISES.length; }
  }

  function wireLibrary() {
    if (!document.getElementById('libGrid')) { return; }
    renderLibrary();

    var search = document.getElementById('libSearch');
    if (search) { search.addEventListener('input', function () { state.query = search.value.trim(); renderLibrary(); }); }

    var muscles = document.getElementById('libMuscles');
    if (muscles) {
      muscles.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-muscle]');
        if (!btn) { return; }
        state.muscle = btn.getAttribute('data-muscle');
        muscles.querySelectorAll('[data-muscle]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        renderLibrary();
      });
    }

    [['libEquip', 'equipment'], ['libDiff', 'difficulty'], ['libType', 'type']].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) { el.addEventListener('change', function () { state[pair[1]] = el.value; renderLibrary(); }); }
    });

    function reset() {
      state = { query: '', muscle: 'all', equipment: 'all', difficulty: 'all', type: 'all' };
      if (search) { search.value = ''; }
      ['libEquip', 'libDiff', 'libType'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) { el.value = 'all'; }
      });
      if (muscles) {
        muscles.querySelectorAll('[data-muscle]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-muscle') === 'all'));
        });
      }
      renderLibrary();
    }

    ['libReset', 'libEmptyReset'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) { b.addEventListener('click', reset); }
    });

    document.addEventListener('ironfit:lang', renderLibrary);
  }

  /* ------------------------------------------------------ popular (home) */
  function renderPopular() {
    var wrap = document.getElementById('popularExercises');
    if (!wrap) { return; }
    var picks = ['barbell-bench-press', 'squats', 'pull-ups', 'dumbbell-shoulder-press'];
    wrap.innerHTML = '';
    picks.forEach(function (id) {
      var ex = byId(id);
      if (ex) { wrap.appendChild(card(ex)); }
    });
    wireFallbacks(wrap);
  }

  /* ------------------------------------------------------------- details */
  function renderDetails() {
    var nameEl = document.getElementById('detailName');
    if (!nameEl) { return; }

    var params = new URLSearchParams(window.location.search);
    var id = params.get('ex') || 'barbell-bench-press';
    var ex = byId(id);

    if (!ex) {
      nameEl.textContent = t('det.notFound');
      var sub = document.getElementById('detailSummary');
      if (sub) { sub.textContent = t('det.notFoundText'); }
      return;
    }

    var L = window.IronI18n.lang();
    document.title = name(ex) + ' — IRONFIT';
    nameEl.textContent = name(ex);

    var v = video(ex);
    var demoWrap = document.getElementById('detailDemo');
    var note = document.getElementById('detailMediaNote');
    if (v) {
      demoWrap.innerHTML =
        '<div class="media-frame">' +
          '<iframe src="https://www.youtube-nocookie.com/embed/' + v.id + '" title="' + name(ex) + ' demonstration"' +
          ' loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>' +
        '</div>';
      note.innerHTML = t('det.credit') + ' <a class="link-inline" href="https://www.youtube.com/watch?v=' + v.id +
        '" target="_blank" rel="noopener noreferrer">' + v.channel + '</a> · ' + t('det.watch');
    } else {
      demoWrap.innerHTML =
        '<div class="demo-frame">' +
          '<span class="media-flag"><i></i>' + t('lib.demoLabel') + '</span>' +
          '<img src="' + demoImage(ex) + '" alt="' + name(ex) + ' animated demonstration">' +
        '</div>';
      note.textContent = t('det.videoNote');
    }

    var sub2 = document.getElementById('detailSummary');
    if (sub2) {
      sub2.textContent = t('muscle.' + ex.muscle) + ' · ' + t('equip.' + ex.equipment) + ' · ' + t('course.' + ex.difficulty);
    }

    var facts = document.getElementById('detailFacts');
    facts.innerHTML =
      '<div class="kpi is-accent"><span>' + t('det.target') + '</span><b>' + t('muscle.' + ex.muscle) + '</b></div>' +
      '<div class="kpi"><span>' + t('det.secondary') + '</span><b>' + (ex.secondary.length ? ex.secondary.map(function (m) { return t('muscle.' + m); }).join(', ') : '—') + '</b></div>' +
      '<div class="kpi"><span>' + t('det.equipment') + '</span><b>' + t('equip.' + ex.equipment) + '</b></div>' +
      '<div class="kpi"><span>' + t('det.difficulty') + '</span><b>' + t('course.' + ex.difficulty) + '</b></div>';

    var steps = document.getElementById('detailSteps');
    steps.innerHTML = '';
    ex.steps[L].forEach(function (s) {
      var li = document.createElement('li');
      li.textContent = s;
      steps.appendChild(li);
    });

    document.getElementById('detailBreathing').textContent = ex.breathing[L];
    document.getElementById('detailSafety').textContent = ex.safety[L];

    var mistakes = document.getElementById('detailMistakes');
    mistakes.innerHTML = '';
    ex.mistakes[L].forEach(function (m) {
      var li = document.createElement('li');
      li.innerHTML = '<b>' + m.t + '</b><span>' + m.d + '</span>';
      mistakes.appendChild(li);
    });

    // sets and reps by goal (from the shared prescription table)
    var presets = window.IronPrescriptions || [];
    var tbody = document.querySelector('#detailSets tbody');
    tbody.innerHTML = '';
    presets.forEach(function (p) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + t('goal.' + p.goal) + '</td><td class="num">' + p.sets + '</td><td class="num">' + p.reps + '</td><td class="num">' + p.rest + '</td>';
      tbody.appendChild(tr);
    });

    var mediaCol = document.querySelector('.detail-media');
    if (mediaCol) {
      [document.getElementById('detailSets'), document.getElementById('detailRelated')].forEach(function (node) {
        if (!node) { return; }
        var block = node.closest('.technique-block');
        if (block && block.parentNode !== mediaCol) { mediaCol.appendChild(block); }
      });
    }

    var related = document.getElementById('detailRelated');
    related.innerHTML = '';
    EXERCISES.filter(function (other) { return other.muscle === ex.muscle && other.id !== ex.id; }).slice(0, 3).forEach(function (other) {
      var a = document.createElement('a');
      a.className = 'related-item';
      a.href = 'exercise-details.html?ex=' + other.id;
      a.innerHTML = '<img src="' + thumb(other) + '" alt="" loading="lazy" data-fallback="' + demoImage(other) + '"><div><b>' + name(other) + '</b><span>' + t('muscle.' + other.muscle) + '</span></div><span aria-hidden="true">→</span>';
      related.appendChild(a);
    });
    wireFallbacks(related);
  }

  function wireDetails() {
    if (!document.getElementById('detailName')) { return; }
    renderDetails();
    document.addEventListener('ironfit:lang', renderDetails);
  }

  function boot() {
    wireLibrary();
    renderPopular();
    wireDetails();
    document.addEventListener('ironfit:lang', renderPopular);
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }

  window.IronExercises = {
    all: EXERCISES,
    byId: byId,
    name: name,
    demo: demoImage,
    video: video,
    card: card
  };
})();
