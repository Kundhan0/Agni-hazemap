ALTER TABLE public.companies
ADD COLUMN IF NOT EXISTS data_operator_user_id uuid
REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS companies_data_operator_user_id_key
ON public.companies (data_operator_user_id)
WHERE data_operator_user_id IS NOT NULL;

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cameras ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company owners manage their company"
ON public.companies
FOR ALL
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Workspace owners manage their workspaces"
ON public.workspaces
FOR ALL
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Workspace owners manage their sensors"
ON public.sensors
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = sensors.workspace_id
          AND workspace.user_id = auth.uid()
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = sensors.workspace_id
          AND workspace.user_id = auth.uid()
    )
);

CREATE POLICY "Workspace owners manage their cameras"
ON public.cameras
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = cameras.workspace_id
          AND workspace.user_id = auth.uid()
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = cameras.workspace_id
          AND workspace.user_id = auth.uid()
    )
);

CREATE POLICY "Data operators read parent workspaces"
ON public.workspaces
FOR SELECT
TO authenticated
USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'data_operator'
    AND user_id::text = (auth.jwt() -> 'app_metadata' ->> 'parent_user_id')
);

CREATE POLICY "Data operators update parent employee counts"
ON public.workspaces
FOR UPDATE
TO authenticated
USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'data_operator'
    AND user_id::text = (auth.jwt() -> 'app_metadata' ->> 'parent_user_id')
)
WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'data_operator'
    AND user_id::text = (auth.jwt() -> 'app_metadata' ->> 'parent_user_id')
);

CREATE POLICY "Data operators read parent sensors"
ON public.sensors
FOR SELECT
TO authenticated
USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'data_operator'
    AND EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = sensors.workspace_id
          AND workspace.user_id::text = (auth.jwt() -> 'app_metadata' ->> 'parent_user_id')
    )
);

CREATE POLICY "Restrict company access to its owner"
ON public.companies
AS RESTRICTIVE
FOR ALL
TO public
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Restrict workspace access to owner or assigned operator"
ON public.workspaces
AS RESTRICTIVE
FOR ALL
TO public
USING (
    user_id = auth.uid()
    OR (
        (auth.jwt() -> 'app_metadata' ->> 'role') = 'data_operator'
        AND user_id::text = (auth.jwt() -> 'app_metadata' ->> 'parent_user_id')
    )
)
WITH CHECK (
    user_id = auth.uid()
    OR (
        (auth.jwt() -> 'app_metadata' ->> 'role') = 'data_operator'
        AND user_id::text = (auth.jwt() -> 'app_metadata' ->> 'parent_user_id')
    )
);

CREATE POLICY "Restrict sensor access to owner or assigned operator"
ON public.sensors
AS RESTRICTIVE
FOR ALL
TO public
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = sensors.workspace_id
          AND (
              workspace.user_id = auth.uid()
              OR (
                  (auth.jwt() -> 'app_metadata' ->> 'role') = 'data_operator'
                  AND workspace.user_id::text = (auth.jwt() -> 'app_metadata' ->> 'parent_user_id')
              )
          )
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = sensors.workspace_id
          AND workspace.user_id = auth.uid()
    )
);

CREATE POLICY "Restrict camera access to workspace owner"
ON public.cameras
AS RESTRICTIVE
FOR ALL
TO public
USING (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = cameras.workspace_id
          AND workspace.user_id = auth.uid()
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.workspaces AS workspace
        WHERE workspace.id = cameras.workspace_id
          AND workspace.user_id = auth.uid()
    )
);

CREATE OR REPLACE FUNCTION public.enforce_data_operator_workspace_updates()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
    IF (auth.jwt() -> 'app_metadata' ->> 'role') = 'data_operator' THEN
        IF (to_jsonb(NEW) - 'employees_working_today' - 'updated_at')
            IS DISTINCT FROM (to_jsonb(OLD) - 'employees_working_today' - 'updated_at') THEN
            RAISE EXCEPTION 'Data operators may only update employees working today'
                USING ERRCODE = '42501';
        END IF;

        IF NEW.employees_working_today IS NOT NULL
            AND (
                NEW.employees_working_today < 0
                OR NEW.employees_working_today > COALESCE(NEW.num_employees, 0)
            ) THEN
            RAISE EXCEPTION 'Employees working today must be between 0 and the workspace employee total'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

CREATE TRIGGER enforce_data_operator_workspace_updates
BEFORE UPDATE ON public.workspaces
FOR EACH ROW
EXECUTE FUNCTION public.enforce_data_operator_workspace_updates();
