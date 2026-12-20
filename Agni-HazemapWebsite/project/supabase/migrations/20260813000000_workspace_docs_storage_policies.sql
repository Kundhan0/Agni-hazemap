/* Allow each signed-in user to manage files only in their own workspace-docs folder.
   Files are uploaded with paths such as <user-id>/blueprint-<timestamp>.png. */

CREATE POLICY "Users upload their own workspace documents"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'workspace-docs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users update their own workspace documents"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'workspace-docs'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'workspace-docs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users delete their own workspace documents"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'workspace-docs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
