export const DEFAULT_CAREERS_BREADCRUMB = 'Careers';

export function resolveCareersBreadcrumbLabel(value: unknown): string {
  return typeof value === 'string' && value.trim()
    ? value
    : DEFAULT_CAREERS_BREADCRUMB;
}
