export const PACKAGE_TYPES = {
  diamonds: { label: 'Diamonds', suffix: 'Diamonds', pattern: /diamond/i },
  weekly_pass: { label: 'Weekly Pass', suffix: 'Weekly Pass', pattern: /weekly|week\s*pass/i },
  elite_pass: { label: 'Elite Pass', suffix: 'Elite Pass', pattern: /elite\s*pass/i },
  monthly_pass: { label: 'Monthly Pass', suffix: 'Monthly Pass', pattern: /monthly|month\s*pass/i },
} as const;

type PackageType = keyof typeof PACKAGE_TYPES;

export function packageNameWithType(name: string, type: string): string {
  const normalizedName = name.trim();
  const packageType = PACKAGE_TYPES[type as PackageType] ?? PACKAGE_TYPES.diamonds;
  if (packageType.pattern.test(normalizedName)) return normalizedName.slice(0, 120);
  return `${normalizedName.slice(0, 119 - packageType.suffix.length)} ${packageType.suffix}`;
}
