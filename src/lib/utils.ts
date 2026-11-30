import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getPasswordStrength(password: string): {
  score: number; // 0-4
  label: "Too short" | "Weak" | "Fair" | "Good" | "Strong";
  checks: {
    minLength: boolean;
    uppercase: boolean;
    number: boolean;
    special: boolean;
  };
} {
  const checks = {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password) && /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  if (!password || password.length < 6) {
    return { score: 0, label: "Too short", checks };
  }

  const passed = Object.values(checks).filter(Boolean).length;
  const labels: Record<number, "Too short" | "Weak" | "Fair" | "Good" | "Strong"> = {
    0: "Too short",
    1: "Weak",
    2: "Fair",
    3: "Good",
    4: "Strong",
  };

  return {
    score: passed,
    label: labels[passed] || "Weak",
    checks,
  };
}

export function proficiencyToScore(proficiency: string): number {
  switch (proficiency.toLowerCase()) {
    case "expert":
      return 92;
    case "advanced":
      return 78;
    case "intermediate":
      return 58;
    case "beginner":
    default:
      return 35;
  }
}

export function calculateSkillMatch(
  userSkillMap: Map<string, number>,
  requiredSkills: string[],
  niceToHaveSkills: string[] = []
): {
  matchScore: number;
  matchedSkills: string[];
  partialSkills: string[];
  missingSkills: string[];
} {
  if (requiredSkills.length === 0) {
    return { matchScore: 72, matchedSkills: [], partialSkills: [], missingSkills: [] };
  }

  const matchedSkills: string[] = [];
  const partialSkills: string[] = [];
  const missingSkills: string[] = [];

  let earnedPoints = 0;
  const totalRequiredPoints = requiredSkills.length * 100;

  for (const req of requiredSkills) {
    const key = req.toLowerCase().trim();
    let bestScore = userSkillMap.get(key) ?? 0;

    if (bestScore === 0) {
      for (const [uSkill, uScore] of userSkillMap.entries()) {
        if (uSkill.includes(key) || key.includes(uSkill)) {
          bestScore = Math.max(bestScore, uScore);
        }
      }
    }

    if (bestScore >= 65) {
      matchedSkills.push(req);
      earnedPoints += 100;
    } else if (bestScore > 0) {
      partialSkills.push(req);
      earnedPoints += Math.round((bestScore / 70) * 85);
    } else {
      missingSkills.push(req);
    }
  }

  let bonusPoints = 0;
  for (const nice of niceToHaveSkills) {
    const key = nice.toLowerCase().trim();
    if (userSkillMap.has(key)) {
      bonusPoints += 6;
    }
  }

  const rawScore = Math.round((earnedPoints / totalRequiredPoints) * 92) + Math.min(8, bonusPoints);
  return {
    matchScore: Math.max(12, Math.min(99, rawScore)),
    matchedSkills,
    partialSkills,
    missingSkills,
  };
}
