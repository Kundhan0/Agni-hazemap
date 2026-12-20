/*
# Allow anonymous users to read reviews

The home page displays user reviews publicly to all visitors, including those
who are not signed in. The existing `select_reviews` policy only covers the
`authenticated` role, so anon-key requests (the default for logged-out visitors)
return zero rows. This adds a read-only SELECT policy for the `anon` role so
reviews render on the public home page. Writes remain restricted to the
authenticated owner via the existing insert/update/delete policies.

1. Security changes
- New policy `anon_select_reviews` on `reviews` for SELECT TO anon, authenticated
  with USING (true). Reading reviews is intentionally public; this does NOT
  open up any writes.
*/

DROP POLICY IF EXISTS "anon_select_reviews" ON reviews;
CREATE POLICY "anon_select_reviews"
ON reviews FOR SELECT
TO anon, authenticated USING (true);
