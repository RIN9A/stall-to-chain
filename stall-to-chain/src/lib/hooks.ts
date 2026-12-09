import { api } from "@/lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActivity } from "../components/activity";
import { useEffect, useState } from 'react';


export const useGame = () => useQuery({ queryKey: ['state'], queryFn: api.state});

export function useGameMutation<TResult, TVars = void>(
  mutationFn: (vars: TVars) => Promise<TResult>,
  describe: (result: TResult, vars: TVars) => string,
) {
  const queryClient = useQueryClient();
  const {log} = useActivity();

  return useMutation({
    mutationFn,
    onSuccess: (result, vars) => {
      log(describe(result, vars), 'success');
      return queryClient.invalidateQueries();
    },
    onError: (error) => log(error.message, 'error'),
  });
}

export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}