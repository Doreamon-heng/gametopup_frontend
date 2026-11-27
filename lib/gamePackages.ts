export const PACKAGE_TYPES = {
  diamonds: { label: 'Diamonds', suffix: 'Diamonds', pattern: /diamond/i },
  uc: { label: 'UC', suffix: 'UC', pattern: /\bUC\b/i },
  weekly_pass: { label: 'Weekly Pass', suffix: 'Weekly Pass', pattern: /weekly|week\s*pass/i },
  elite_pass: { label: 'Elite Pass', suffix: 'Elite Pass', pattern: /elite\s*pass/i },
  monthly_pass: { label: 'Monthly Pass', suffix: 'Monthly Pass', pattern: /monthly|month\s*pass/i },
  other: { label: 'Other (enter full package name)', suffix: '', pattern: null },
} as const;

type PackageType = keyof typeof PACKAGE_TYPES;

export function getDefaultPackageType(gameName: string): PackageType {
  if (/\bpubg\b/i.test(gameName)) return 'uc';
  if (/free\s*fire|mobile\s*legends?/i.test(gameName)) return 'diamonds';
  return 'other';
}

export function packageNameWithType(name: string, type: string, gameName: string): string {
  const normalizedName = name.trim();
  const selectedType = type === 'game_default'
    ? getDefaultPackageType(gameName)
    : type in PACKAGE_TYPES
      ? type as PackageType
      : getDefaultPackageType(gameName);

  if (selectedType === 'other') return normalizedName.slice(0, 120);

  const packageType = PACKAGE_TYPES[selectedType];
  if (packageType.pattern?.test(normalizedName)) return normalizedName.slice(0, 120);
  return `${normalizedName.slice(0, 119 - packageType.suffix.length)} ${packageType.suffix}`;
}

export function packageNameForGame(name: string, gameName: string): string {
  if (getDefaultPackageType(gameName) === 'uc') {
    return name.replace(/\s+diamonds?$/i, ' UC');
  }

  return name;
}
