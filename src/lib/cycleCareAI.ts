import type { CycleSummary, DailyLog, UserSettings } from '../types/cycle';

export interface AIResponse {
  content: string;
  isSafetyAlert: boolean;
  source: 'local' | 'remote';
}

export const SUGGESTED_QUESTIONS = [
  'How can I reduce period cramps?',
  'Why am I feeling bloated?',
  'What should I eat during my period?',
  'Suggest some exercises for menstrual pain.',
  'Why is my period late?',
];

const RED_FLAG_PATTERNS: RegExp[] = [
  /\bfaint(ing|ed)?\b/i,
  /\bpass(ing)? out\b/i,
  /\bdizz(y|iness)\b.*\b(severe|stand|bleed)\b/i,
  /\bfever\b/i,
  /\bsoak(ing|ed)?\b.*\b(hour|pad|tampon)\b/i,
  /\bheavy bleeding\b.*\b(hour|clots|dizzy)\b/i,
  /\b(severe|unbearable|excruciating|worst)\b.*\b(pain|cramp)\b/i,
  /\bpregnant\b.*\b(pain|bleed|cramp)\b/i,
  /\bfoul[- ]smelling\b/i,
  /\bchest pain\b|\bshortness of breath\b/i,
];

export function detectSafetyRedFlags(query: string): boolean {
  return RED_FLAG_PATTERNS.some((rx) => rx.test(query));
}

function buildPersonalizationContext(
  summary: CycleSummary,
  dailyLogs: DailyLog[]
): string {
  const notes: string[] = [];

  if (summary.hasData && summary.currentPhase && summary.currentCycleDay) {
    notes.push(
      `Based on your local cycle log, you are currently on Day ${summary.currentCycleDay} (${summary.currentPhase} phase).`
    );
  }

  if (summary.irregularCount > 0) {
    notes.push(
      `You have ${summary.irregularCount} missed or irregular cycle entry logged.`
    );
  }

  const recentLogs = [...dailyLogs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 14);

  const symptomCounts = new Map<string, number>();
  for (const log of recentLogs) {
    for (const s of log.symptoms) {
      symptomCounts.set(s.name, (symptomCounts.get(s.name) ?? 0) + 1);
    }
  }

  const frequent = [...symptomCounts.entries()]
    .filter(([, count]) => count >= 2)
    .map(([name]) => name);

  if (frequent.length > 0) {
    notes.push(`Recently, you frequently logged: ${frequent.join(', ')}.`);
  }

  return notes.join(' ');
}

function generateLocalResponse(
  query: string,
  summary: CycleSummary,
  dailyLogs: DailyLog[],
  allowPersonalization: boolean
): AIResponse {
  if (detectSafetyRedFlags(query)) {
    return {
      isSafetyAlert: true,
      source: 'local',
      content:
        'Your symptoms sound potentially concerning and go beyond typical menstrual discomfort. Please seek prompt medical attention from a doctor, gynecologist, or urgent care clinic—especially if you are experiencing severe or worsening pain, soaking through a pad or tampon every hour for 2+ hours, fever, fainting/dizziness, foul-smelling discharge, or possible pregnancy with pain or bleeding.\n\nCycleCare AI cannot diagnose conditions or prescribe medication. Please reach out to a healthcare professional for an in-person evaluation.',
    };
  }

  const q = query.toLowerCase();
  const personalNote = allowPersonalization
    ? buildPersonalizationContext(summary, dailyLogs)
    : '';
  const prefix = personalNote ? `${personalNote}\n\n` : '';

  if (q.includes('cramp') || q.includes('pain') || q.includes('heating pad')) {
    if (q.includes('exercise') || q.includes('yoga') || q.includes('stretch')) {
      return {
        isSafetyAlert: false,
        source: 'local',
        content: `${prefix}Gentle movement can ease pelvic tension and boost endorphins during your period:\n\n• **Child's Pose (Balasana):** Kneel and rest your forehead on a mat or pillow for 1–2 minutes to relax your lower back.\n• **Cat-Cow Stretch:** Slowly arch and round your spine with your breath for 6–8 rounds to release abdominal tension.\n• **Reclined Bound Angle (Supta Baddha Konasana):** Lie back with soles of your feet together and knees supported by cushions.\n• **Supine Knee-to-Chest or Gentle Twist:** Relieves lower-back tightness.\n\nKeep intensity low, stop if anything feels sharp, and pair stretching with warm hydration. If pain is severe or suddenly worsens, consult a clinician.`,
      };
    }

    return {
      isSafetyAlert: false,
      source: 'local',
      content: `${prefix}Here are practical, evidence-informed ways to ease menstrual cramps:\n\n• **Heating Pad:** Apply a warm heating pad or hot water bottle (wrapped in a cloth) to your lower abdomen or lower back for 15–20 minutes at a time to relax uterine muscles.\n• **Gentle Movement:** A short walk, Cat-Cow, or Child's Pose helps improve blood flow.\n• **Warm Hydration:** Sip warm water, ginger tea, or chamomile tea to stay hydrated and soothe spasms.\n• **Rest & Breathing:** Try slow 4-7-8 breathing to lower stress-related muscle tension.\n\nIf over-the-counter pain relief is something you're considering, check with a pharmacist or doctor for what is safe for you. Seek medical care if cramps are severe, don't improve, or come with fever or very heavy bleeding.`,
    };
  }

  if (q.includes('bloat')) {
    return {
      isSafetyAlert: false,
      source: 'local',
      content: `${prefix}Period-related bloating is very common and usually caused by progesterone and estrogen shifts before and during menstruation, which can cause temporary water retention and slower digestion.\n\n**What can help:**\n• **Steady Hydration:** Drinking water consistently actually helps your body release excess retained fluid.\n• **Lighter, Balanced Meals:** Favor potassium-rich foods (bananas, spinach, avocado) and smaller meals; ease up on very salty or carbonated foods for a few days.\n• **Gentle Movement:** A 15-minute walk or gentle supine twists can ease trapped gas and sluggish digestion.\n• **Peppermint or Ginger Tea:** Naturally soothing for digestive discomfort.\n\nIf bloating is persistent outside your cycle, painful, or accompanied by fever or vomiting, check in with a healthcare provider.`,
    };
  }

  if (q.includes('eat') || q.includes('diet') || q.includes('food') || q.includes('nutrition')) {
    return {
      isSafetyAlert: false,
      source: 'local',
      content: `${prefix}During your period, focus on nourishing, anti-inflammatory foods that replenish energy and iron:\n\n• **Iron-Rich Foods:** Lentils, spinach, chickpeas, tofu, lean meats, or fortified grains—paired with vitamin C (citrus, bell peppers) to boost absorption.\n• **Omega-3 & Healthy Fats:** Walnuts, chia seeds, flaxseed, or salmon may help calm inflammatory prostaglandins.\n• **Complex Carbs & Magnesium:** Oats, brown rice, dark chocolate (70%+), and bananas help stabilize energy and ease muscle tension.\n• **Hydration:** Water, herbal teas (ginger, chamomile), and water-rich fruits.\n\nLimiting excess caffeine, alcohol, and very salty snacks can also reduce cramping, breast tenderness, and bloating.`,
    };
  }

  if (q.includes('late') || q.includes('miss') || q.includes('irregular')) {
    return {
      isSafetyAlert: false,
      source: 'local',
      content: `${prefix}A period can be late or irregular for several common reasons:\n\n• **Stress or Travel:** Elevated cortisol can delay ovulation and push your period back.\n• **Sleep, Illness, or Routine Changes:** Recent illness, shift work, or sudden exercise/weight changes can temporarily affect cycle timing.\n• **Natural Cycle Variation:** Variations of a few days from month to month are common.\n• **Hormonal Factors:** Conditions like PCOS or thyroid shifts can cause ongoing irregularity.\n• **Pregnancy:** If there is any chance of pregnancy, taking a home pregnancy test is a helpful first step.\n\n**When to seek medical advice:** If you miss 3 or more periods in a row, have cycles consistently shorter than 21 days or longer than 35 days, or have severe pain or unusual bleeding, please consult a healthcare professional.`,
    };
  }

  if (q.includes('phase') || q.includes('cycle') || q.includes('ovulation') || q.includes('luteal') || q.includes('follicular')) {
    return {
      isSafetyAlert: false,
      source: 'local',
      content: `${prefix}A menstrual cycle has four main phases:\n\n1. **Menstrual Phase (Days 1–5 avg):** The uterine lining sheds. Energy is often lower—rest, warmth, and iron-rich foods help.\n2. **Follicular Phase (after bleeding to ~Day 13):** Estrogen rises as follicles mature; many people notice clearer focus and higher energy.\n3. **Ovulation Phase (~mid-cycle):** An egg is released. Mild one-sided twinges or cervical mucus changes can occur.\n4. **Luteal Phase (~last 14 days):** Progesterone rises, then drops if pregnancy doesn't occur. PMS symptoms like bloating, fatigue, breast tenderness, or mood shifts often appear late in this phase.\n\nLogging your start/end dates and daily symptoms helps CycleCare refine your personal phase estimates.`,
    };
  }

  if (q.includes('pms') || q.includes('mood') || q.includes('fatigue') || q.includes('tired') || q.includes('anxious') || q.includes('stress') || q.includes('breath')) {
    return {
      isSafetyAlert: false,
      source: 'local',
      content: `${prefix}Hormonal shifts in the late luteal phase can affect energy, sleep, and mood (PMS). Here are gentle ways to support yourself:\n\n• **4-7-8 Breathing:** Inhale for 4 seconds, hold for 7, exhale slowly for 8 (repeat 4 times) to calm your nervous system.\n• **Prioritize Sleep:** Aim for a consistent wind-down routine and dim screens 30 minutes before bed.\n• **Balanced Snacks:** Combine protein + complex carbs (e.g., yogurt with berries, or nut butter on whole-grain toast) to avoid blood-sugar dips that worsen fatigue and irritability.\n• **Light Movement & Sunlight:** Even 10–15 minutes outdoors can lift mood.\n\nIf mood changes feel overwhelming or severely disrupt daily life every cycle, consider talking with a clinician about PMDD or tailored support.`,
    };
  }

  if (q.includes('water') || q.includes('hydrat')) {
    return {
      isSafetyAlert: false,
      source: 'local',
      content: `${prefix}Good hydration supports circulation, reduces bloating, and can ease headaches and fatigue during your cycle:\n\n• Sip water steadily throughout the day rather than all at once.\n• Try warm water or caffeine-free herbal teas (ginger, peppermint, chamomile) if cold water feels uncomfortable during cramps.\n• Use CycleCare's **Hydration Reminders** in Settings to set gentle 30m–2h nudges during your waking hours.`,
    };
  }

  return {
    isSafetyAlert: false,
    source: 'local',
    content: `${prefix}I'm **Red Light AI**, your menstrual wellness companion. I can share general educational information and self-care ideas for:\n\n• **Cramps & Pain:** Heating pad tips, gentle yoga/stretches, and rest\n• **Bloating, Fatigue & Mood:** Nutrition, hydration, and breathing exercises\n• **Cycle Phases & Late Periods:** Understanding Menstrual, Follicular, Ovulation, and Luteal phases\n\n*Note: I provide general wellness education only—not medical diagnoses or prescriptions. For severe pain, very heavy bleeding, fever, or fainting, please seek medical care.*`,
  };
}

export async function askCycleCareAI(
  query: string,
  summary: CycleSummary,
  dailyLogs: DailyLog[],
  settings: UserSettings
): Promise<AIResponse> {
  // Always run local safety check first so red-flag symptoms are caught immediately
  if (detectSafetyRedFlags(query)) {
    return generateLocalResponse(query, summary, dailyLogs, settings.aiPersonalizationAllowed);
  }

  const endpoint = settings.aiEndpointUrl.trim();
  if (endpoint) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const payload: Record<string, unknown> = {
        message: query,
      };
      // Never transmit personal period history externally without explicit user consent
      if (settings.aiPersonalizationAllowed) {
        payload.context = buildPersonalizationContext(summary, dailyLogs);
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as { reply?: string };
        if (data.reply && typeof data.reply === 'string') {
          return {
            content: data.reply,
            isSafetyAlert: false,
            source: 'remote',
          };
        }
      }
    } catch {
      // Graceful fallback to local engine when offline or endpoint unavailable
    }
  }

  return generateLocalResponse(
    query,
    summary,
    dailyLogs,
    settings.aiPersonalizationAllowed
  );
}
