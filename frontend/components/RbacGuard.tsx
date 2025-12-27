type Props = { roles: string[]; allow: string[]; children: any };

export function RbacGuard({ roles, allow, children }: Props) {
  const allowed = roles.some((r) => allow.includes(r));
  if (!allowed) return null;
  return children;
}
