import { useCallback, useEffect, useState } from "react";

import { createMember, deleteMember, listMembers } from "../../lib/api";
import type { Member, NewMemberInput } from "../../types/member";

interface MembersState {
  members: Member[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addMember: (input: NewMemberInput) => Promise<void>;
  removeMember: (id: number) => Promise<void>;
}

export function useMembers(): MembersState {
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setMembers(await listMembers());
      setError(null);
    } catch (cause) {
      console.error(cause);
      setError("No pudimos cargar los miembros.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addMember = useCallback(
    async (input: NewMemberInput) => {
      await createMember(input);
      await refresh();
    },
    [refresh],
  );

  const removeMember = useCallback(
    async (id: number) => {
      await deleteMember(id);
      await refresh();
    },
    [refresh],
  );

  return { members, isLoading, error, refresh, addMember, removeMember };
}
