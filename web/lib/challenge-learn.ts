import type { Locale } from "@/lib/i18n";

export type LearnKind = "simple" | "academic";
type Section = { title: string; body: string };
type Formula = { label: string; code: string; latex: string; meaning: string };

type Copy = {
  tabs: { simple: string; academic: string };
  readingTime: { simple: string; academic: string };
  back: string;
  labels: {
    oracle: string;
    classes: string;
    oldNew: string;
    takeaway: string;
    abstract: string;
    formal: string;
  };
  simple: {
    eyebrow: string;
    title: string;
    intro: string;
    oracle: string;
    sections: Section[];
    takeaway: string;
  };
  academic: {
    eyebrow: string;
    title: string;
    abstract: string;
    sections: Section[];
    formulas: Formula[];
    resultsTitle: string;
    results: { digit: number; label: string; score: string; old: boolean }[];
    resultsNote: string;
    refsTitle: string;
  };
  references: { label: string; url: string }[];
};

const references = [
  { label: "French, R. M. (1999). Catastrophic forgetting in connectionist networks. Trends in Cognitive Sciences.", url: "https://doi.org/10.1016/S1364-6613(99)01310-8" },
  { label: "Kirkpatrick, J., et al. (2017). Overcoming catastrophic forgetting in neural networks. PNAS.", url: "https://www.pnas.org/doi/10.1073/pnas.1611835114" },
  { label: "De Lange, M., et al. (2021). A continual learning survey: Defying forgetting in classification tasks.", url: "https://arxiv.org/abs/1909.08383" },
  { label: "Rolnick, D., et al. (2019). Experience replay for continual learning.", url: "https://arxiv.org/abs/1811.11682" },
  { label: "Finn, C., Abbeel, P., & Levine, S. (2017). Model-agnostic meta-learning.", url: "https://arxiv.org/abs/1703.03400" },
];

const en: Copy = {
  tabs: { simple: "Simple", academic: "Academic" },
  readingTime: { simple: "5 min", academic: "10 min" },
  back: "Back to the challenge",
  labels: {
    oracle: "ORACLE",
    classes: "4 classes · 2 lessons",
    oldNew: "0 and 1 are the old pair; 2 and 3 are the new pair.",
    takeaway: "Takeaway",
    abstract: "Abstract",
    formal: "Formal setup",
  },
  simple: {
    eyebrow: "THE FORGETTING · EXPLAINED SIMPLY",
    title: "Why did ORACLE forget?",
    intro: "ORACLE learned 0 and 1. Then it learned 2 and 3. When we asked about 0 and 1 again, both were gone.",
    oracle: "I didn't delete a file. The new lesson changed the same weights.",
    sections: [
      { title: "Two lessons, one brain", body: "The model is not four separate brains. It is one small network with one set of weights. Lesson A writes 0 and 1 into those weights. Lesson B writes 2 and 3 into the same weights." },
      { title: "The old pair disappeared", body: "We kept the model between lessons. The test for 0 and 1 was never shown during Lesson B. After Lesson B, 0 and 1 scored 0%. The new pair still scored 100%." },
      { title: "Why it happens", body: "The weights are shared. Lesson B changes them to fit 2 and 3. Nothing in that lesson protects the old 0 and 1 features. This is called catastrophic forgetting: new learning overwrites part of the old." },
      { title: "It is not a broken model", body: "The model is good at what it just learned. That is exactly the problem. High accuracy on the new pair does not prove that the old pair survived." },
      { title: "What can help", body: "Replay means showing a few old examples while learning the new ones. Joint training means studying all four digits together. Both help, but they cost memory or require keeping old data." },
    ],
    takeaway: "Forgetting is not a file being deleted. It is interference in shared weights.",
  },
  academic: {
    eyebrow: "THE FORGETTING · ACADEMIC NOTE",
    title: "Catastrophic Forgetting in a Two-Task Digit Classifier",
    abstract: "A small classifier is trained on digits 0 and 1, then fine-tuned on 2 and 3. The old pair collapses while the new pair remains accurate. This note states the protocol, the forgetting metric, the mechanism and the limits of the demonstration.",
    sections: [
      { title: "Protocol", body: "Disjoint tasks: task A trains on {0,1}; task B trains on {2,3}. The same four-output model, optimiser and weights are used. 15 training and 5 test images per class. No task label is available at test time. Three rounds: task A, task B, replay repair." },
      { title: "Why both old classes collapse", body: "All classes share the same parameters. Task B contains no 0 or 1 examples, so nothing preserves their decision regions. Gradient updates for 2 and 3 change the same representations, and softmax competition pushes the old logits down." },
      { title: "Mechanism is not file deletion", body: "There is no discrete record for class 0 or 1. Knowledge is distributed across weights. Forgetting is a change in those weights, not the removal of a stored row." },
      { title: "Mitigations", body: "Replay mixes old examples into the new task. EWC penalises changes to important weights. LwF distils old outputs. Parameter isolation gives tasks separate capacity. Joint training is the upper bound but requires all data." },
      { title: "Limits", body: "This is a small MLP on MNIST-style digits, not a benchmark. The test set has 5 images per class. Results depend on the digit set, the data, the model and the seed. The challenge reports a demonstration, not a precise estimate." },
    ],
    formulas: [
      { label: "Task A", code: "θ_A = argmin_θ  E_(x,y)~D_A [ −log f(y | x; θ) ]", latex: "\\theta_A = \\arg\\min_{\\theta} \\; \\mathbb{E}_{(x,y)\\sim\\mathcal{D}_A}\\left[-\\log f(y\\mid x;\\theta)\\right]", meaning: "Fit the model to 0 and 1." },
      { label: "Task B", code: "θ_B = argmin_θ  E_(x,y)~D_B [ −log f(y | x; θ) ]\ninitialised at θ_A", latex: "\\theta_B = \\arg\\min_{\\theta} \\; \\mathbb{E}_{(x,y)\\sim\\mathcal{D}_B}\\left[-\\log f(y\\mid x;\\theta)\\right]", meaning: "Continue the same weights on 2 and 3, starting from θ_A." },
      { label: "Forgetting", code: "F = Acc(θ_A, D_old) − Acc(θ_B, D_old)", latex: "F = \\mathrm{Acc}(\\theta_A, \\mathcal{D}_{old}) - \\mathrm{Acc}(\\theta_B, \\mathcal{D}_{old})", meaning: "How much old accuracy was lost." },
    ],
    resultsTitle: "What the challenge measured",
    results: [
      { digit: 0, label: "Old pair", score: "0%", old: true },
      { digit: 1, label: "Old pair", score: "0%", old: true },
      { digit: 2, label: "New pair", score: "100%", old: false },
      { digit: 3, label: "New pair", score: "100%", old: false },
    ],
    resultsNote: "One natural-handwriting run; the test set is a live demonstration, not a benchmark.",
    refsTitle: "References",
  },
  references,
};

const fr: Copy = {
  tabs: { simple: "Simple", academic: "Académique" },
  readingTime: { simple: "5 min", academic: "10 min" },
  back: "Retour au défi",
  labels: {
    oracle: "ORACLE",
    classes: "4 classes · 2 leçons",
    oldNew: "0 et 1 forment l’ancienne paire ; 2 et 3 la nouvelle.",
    takeaway: "À retenir",
    abstract: "Résumé",
    formal: "Cadre formel",
  },
  simple: {
    eyebrow: "L’OUBLI · EXPLIQUÉ SIMPLEMENT",
    title: "Pourquoi ORACLE a-t-il oublié ?",
    intro: "ORACLE a appris 0 et 1. Puis il a appris 2 et 3. Quand on lui a reparlé de 0 et 1, les deux avaient disparu.",
    oracle: "Je n’ai pas supprimé un fichier. La nouvelle leçon a modifié les mêmes poids.",
    sections: [
      { title: "Deux leçons, un seul cerveau", body: "Le modèle n’a pas quatre cerveaux séparés. C’est un petit réseau avec un seul jeu de poids. La leçon A y écrit 0 et 1. La leçon B y écrit 2 et 3." },
      { title: "L’ancienne paire a disparu", body: "On a gardé le modèle entre les leçons. Les tests de 0 et 1 n’ont jamais été montrés pendant la leçon B. Après, 0 et 1 tombaient à 0 %. La nouvelle paire restait à 100 %." },
      { title: "Pourquoi cela arrive", body: "Les poids sont partagés. La leçon B les modifie pour apprendre 2 et 3. Rien dans cette leçon ne protège les caractéristiques de 0 et 1. C’est l’oubli catastrophique : le nouvel apprentissage écrase une partie de l’ancien." },
      { title: "Le modèle n’est pas cassé", body: "Le modèle est bon sur ce qu’il vient d’apprendre. C’est justement le problème. Une bonne précision sur la nouvelle paire ne prouve pas que l’ancienne a survécu." },
      { title: "Ce qui peut aider", body: "Le rejeu consiste à remontrer quelques anciens exemples pendant la nouvelle leçon. L’entraînement joint consiste à étudier les quatre chiffres ensemble. Les deux aident, mais coûtent de la mémoire ou exigent de garder les anciennes données." },
    ],
    takeaway: "L’oubli n’est pas un fichier supprimé. C’est une interférence dans des poids partagés.",
  },
  academic: {
    eyebrow: "L’OUBLI · NOTE ACADÉMIQUE",
    title: "Oubli catastrophique dans un classifieur de chiffres à deux tâches",
    abstract: "Un petit classifieur est entraîné sur 0 et 1, puis affiné sur 2 et 3. L’ancienne paire s’effondre tandis que la nouvelle reste précise. Cette note présente le protocole, la mesure de l’oubli, le mécanisme et les limites de la démonstration.",
    sections: [
      { title: "Protocole", body: "Tâches disjointes : la tâche A porte sur {0,1}, la tâche B sur {2,3}. Même modèle à quatre sorties, même optimiseur, mêmes poids. 15 images d’entraînement et 5 de test par classe. Aucune étiquette de tâche au test. Trois manches : A, B, réparation par rejeu." },
      { title: "Pourquoi les deux anciennes classes s’effondrent", body: "Toutes les classes partagent les mêmes paramètres. La tâche B ne contient aucun exemple de 0 ou 1 : rien ne préserve leurs régions de décision. Les gradients de 2 et 3 modifient les mêmes représentations, et la compétition softmax fait baisser les anciens logits." },
      { title: "Ce n’est pas une suppression de fichier", body: "Il n’existe pas d’enregistrement discret pour la classe 0 ou 1. La connaissance est répartie dans les poids. L’oubli est un changement de ces poids, pas la suppression d’une ligne stockée." },
      { title: "Remèdes", body: "Le rejeu mélange d’anciens exemples à la nouvelle tâche. EWC pénalise les changements de poids importants. LwF distille les anciennes sorties. L’isolation des paramètres donne de la capacité séparée. L’entraînement joint est la borne haute, mais exige toutes les données." },
      { title: "Limites", body: "C’est un petit MLP sur des chiffres de type MNIST, pas un benchmark. Le test contient 5 images par classe. Les résultats dépendent du jeu de chiffres, des données, du modèle et de la graine. Le défi montre une démonstration, pas une estimation précise." },
    ],
    formulas: [
      { label: "Tâche A", code: "θ_A = argmin_θ  E_(x,y)~D_A [ −log f(y | x; θ) ]", latex: "\\theta_A = \\arg\\min_{\\theta} \\; \\mathbb{E}_{(x,y)\\sim\\mathcal{D}_A}\\left[-\\log f(y\\mid x;\\theta)\\right]", meaning: "Ajuster le modèle à 0 et 1." },
      { label: "Tâche B", code: "θ_B = argmin_θ  E_(x,y)~D_B [ −log f(y | x; θ) ]\ninitialisé à θ_A", latex: "\\theta_B = \\arg\\min_{\\theta} \\; \\mathbb{E}_{(x,y)\\sim\\mathcal{D}_B}\\left[-\\log f(y\\mid x;\\theta)\\right]", meaning: "Continuer les mêmes poids sur 2 et 3, en partant de θ_A." },
      { label: "Oubli", code: "F = Acc(θ_A, D_old) − Acc(θ_B, D_old)", latex: "F = \\mathrm{Acc}(\\theta_A, \\mathcal{D}_{old}) - \\mathrm{Acc}(\\theta_B, \\mathcal{D}_{old})", meaning: "La précision ancienne perdue." },
    ],
    resultsTitle: "Ce que le défi a mesuré",
    results: [
      { digit: 0, label: "Ancienne paire", score: "0 %", old: true },
      { digit: 1, label: "Ancienne paire", score: "0 %", old: true },
      { digit: 2, label: "Nouvelle paire", score: "100 %", old: false },
      { digit: 3, label: "Nouvelle paire", score: "100 %", old: false },
    ],
    resultsNote: "Une manche en écriture naturelle ; le test est une démonstration, pas un benchmark.",
    refsTitle: "Références",
  },
  references,
};

const ar: Copy = {
  tabs: { simple: "مبسّط", academic: "أكاديمي" },
  readingTime: { simple: "5 دقائق", academic: "10 دقائق" },
  back: "العودة إلى التحدي",
  labels: {
    oracle: "ORACLE",
    classes: "4 فئات · درسان",
    oldNew: "0 و1 هما الزوج القديم؛ 2 و3 هما الزوج الجديد.",
    takeaway: "الخلاصة",
    abstract: "الملخص",
    formal: "الإطار الرسمي",
  },
  simple: {
    eyebrow: "النسيان · شرح مبسّط",
    title: "لماذا نسي ORACLE؟",
    intro: "تعلّم ORACLE الرقمين 0 و1. ثم تعلّم 2 و3. وعندما سألناه عن 0 و1 مجددًا، كانا قد اختفيا.",
    oracle: "لم أحذف ملفًا. الدرس الجديد غيّر الأوزان نفسها.",
    sections: [
      { title: "درسان، عقل واحد", body: "النموذج ليس أربعة عقول منفصلة. إنه شبكة صغيرة واحدة بمجموعة أوزان واحدة. الدرس أ يكتب 0 و1 في هذه الأوزان، والدرس ب يكتب 2 و3 في الأوزان نفسها." },
      { title: "الزوج القديم اختفى", body: "أبقينا النموذج بين الدرسين. لم تُعرض صور اختبار 0 و1 أثناء الدرس ب. بعد الدرس ب، هبط 0 و1 إلى 0%، بينما بقي الزوج الجديد عند 100%." },
      { title: "لماذا يحدث ذلك", body: "الأوزان مشتركة. الدرس ب يغيّرها لتناسب 2 و3، ولا شيء في ذلك الدرس يحمي خصائص 0 و1. هذا هو النسيان الكارثي: التعلّم الجديد يطغى على جزء من القديم." },
      { title: "النموذج ليس معطلًا", body: "النموذج جيد فيما تعلّمه للتو، وهذه هي المشكلة بالضبط. الدقة العالية على الزوج الجديد لا تثبت أن الزوج القديم نجا." },
      { title: "ما الذي يساعد", body: "إعادة العرض تعني إظهار بعض الأمثلة القديمة أثناء تعلّم الجديد. التدريب المشترك يعني دراسة الأرقام الأربعة معًا. كلاهما يساعد، لكنه يكلّف ذاكرة أو يتطلب الاحتفاظ بالبيانات القديمة." },
    ],
    takeaway: "النسيان ليس حذف ملف. إنه تداخل في الأوزان المشتركة.",
  },
  academic: {
    eyebrow: "النسيان · ملاحظة أكاديمية",
    title: "النسيان الكارثي في مصنّف أرقام بدرسين",
    abstract: "يُدرَّب مصنّف صغير على الرقمين 0 و1، ثم يُضبط على 2 و3. ينهار الزوج القديم بينما يبقى الزوج الجديد دقيقًا. توضّح هذه الملاحظة البروتوكول ومقياس النسيان والآلية وحدود العرض.",
    sections: [
      { title: "البروتوكول", body: "مهمتان منفصلتان: المهمة أ على {0,1}، والمهمة ب على {2,3}. النموذج نفسه بأربعة مخرجات، والمُحسِّن نفسه، والأوزان نفسها. 15 صورة تدريب و5 صور اختبار لكل فئة. لا تُعطى تسمية المهمة عند الاختبار. ثلاث جولات: أ، ب، إصلاح بإعادة العرض." },
      { title: "لماذا ينهار الزوجان القديمان", body: "تتشارك كل الفئات المعاملات نفسها. لا تحتوي المهمة ب على أي مثال للرقمين 0 أو 1، لذا لا شيء يحافظ على مناطق قرارهما. تحديثات 2 و3 تغيّر التمثيلات نفسها، وتنافس softmax يخفض اللوغاريتمات القديمة." },
      { title: "الآلية ليست حذف ملف", body: "لا يوجد سجل منفصل للفئة 0 أو 1. المعرفة موزّعة في الأوزان. النسيان تغيّر في هذه الأوزان، لا حذف لسطر مخزّن." },
      { title: "العلاجات", body: "إعادة العرض تخلط أمثلة قديمة مع المهمة الجديدة. EWC يعاقب تغيير الأوزان المهمة. LwF يقطّر المخرجات القديمة. عزل المعاملات يمنح المهام قدرة منفصلة. التدريب المشترك هو الحد الأعلى لكنه يتطلب كل البيانات." },
      { title: "الحدود", body: "هذا MLP صغير على أرقام بأسلوب MNIST، وليس اختبارًا معياريًا. مجموعة الاختبار فيها 5 صور لكل فئة. تعتمد النتائج على مجموعة الأرقام والبيانات والنموذج والبذرة. التحدي عرض توضيحي وليس تقديرًا دقيقًا." },
    ],
    formulas: [
      { label: "المهمة أ", code: "θ_A = argmin_θ  E_(x,y)~D_A [ −log f(y | x; θ) ]", latex: "\\theta_A = \\arg\\min_{\\theta} \\; \\mathbb{E}_{(x,y)\\sim\\mathcal{D}_A}\\left[-\\log f(y\\mid x;\\theta)\\right]", meaning: "ملاءمة النموذج للرقمين 0 و1." },
      { label: "المهمة ب", code: "θ_B = argmin_θ  E_(x,y)~D_B [ −log f(y | x; θ) ]\nالبدء من θ_A", latex: "\\theta_B = \\arg\\min_{\\theta} \\; \\mathbb{E}_{(x,y)\\sim\\mathcal{D}_B}\\left[-\\log f(y\\mid x;\\theta)\\right]", meaning: "متابعة الأوزان نفسها على 2 و3، بدءًا من θ_A." },
      { label: "النسيان", code: "F = Acc(θ_A, D_old) − Acc(θ_B, D_old)", latex: "F = \\mathrm{Acc}(\\theta_A, \\mathcal{D}_{old}) - \\mathrm{Acc}(\\theta_B, \\mathcal{D}_{old})", meaning: "مقدار الدقة القديمة المفقودة." },
    ],
    resultsTitle: "ما قاسه التحدي",
    results: [
      { digit: 0, label: "الزوج القديم", score: "0%", old: true },
      { digit: 1, label: "الزوج القديم", score: "0%", old: true },
      { digit: 2, label: "الزوج الجديد", score: "100%", old: false },
      { digit: 3, label: "الزوج الجديد", score: "100%", old: false },
    ],
    resultsNote: "جولة واحدة بخط طبيعي؛ الاختبار عرض توضيحي وليس اختبارًا معياريًا.",
    refsTitle: "المراجع",
  },
  references,
};

const copies = { en, fr, ar };

export function challengeLearn(locale: Locale): Copy {
  return copies[locale];
}
