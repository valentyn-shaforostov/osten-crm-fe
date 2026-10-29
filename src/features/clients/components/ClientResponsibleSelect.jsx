import { Select } from "@/components/ui/field";
import { userDisplayName } from "@/features/clients/utils/clientDisplay";

export function ClientResponsibleSelect({ users = [], currentUser, ...props }) {
  const options = [...users];
  if (currentUser?.id && !options.some((user) => user.id === currentUser.id)) options.push(currentUser);
  return <Select {...props}><option value="">Не призначено</option>{options.map((user) => <option key={user.id} value={user.id}>{userDisplayName(user)}{user.is_active === false ? " (неактивний)" : ""}</option>)}</Select>;
}
