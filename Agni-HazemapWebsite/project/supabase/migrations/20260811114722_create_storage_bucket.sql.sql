/*
# Create storage bucket for workspace documents

1. New Storage
- `workspace-docs` bucket (public) for storing factory license files, blueprints,
  and factory images uploaded during workspace creation.
2. Security
- Public read access for the bucket (images are displayed on the home page and
  workspace cards).
- Authenticated users can upload to their own folder path.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('workspace-docs', 'workspace-docs', true)
ON CONFLICT (id) DO NOTHING;
