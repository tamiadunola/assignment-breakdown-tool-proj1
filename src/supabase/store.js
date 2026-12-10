import { getSupabase } from './client'
import { assignmentToRow, stepToRow, rowsToAssignments } from './mapping'

// Loading and saving assignments in the cloud. Row Level Security in the
// database makes sure these only ever see the logged-in person's own rows,
// so there's no "where user_id = me" here: the database adds it.

// Throws the Supabase error, if any, so callers can show a message.
function check({ error }) {
  if (error) throw error
}

export async function loadCloudAssignments() {
  const supabase = await getSupabase()
  const [assignments, steps] = await Promise.all([
    supabase
      .from('assignments')
      .select('id, name, description, deadline')
      .order('created_at', { ascending: true }),
    supabase
      .from('steps')
      .select('id, assignment_id, text, done, do_by, position'),
  ])
  check(assignments)
  check(steps)
  return rowsToAssignments(assignments.data, steps.data)
}

// Applies the changes from diffAssignments, in a safe order: assignments
// first (steps need them to exist), then steps, then deletions.
// Every step is an "upsert" (insert or update), so retrying after a failure
// is harmless.
export async function saveCloudChanges(diff) {
  const supabase = await getSupabase()

  if (diff.upsertAssignments.length > 0) {
    check(
      await supabase
        .from('assignments')
        .upsert(diff.upsertAssignments.map(assignmentToRow))
    )
  }
  if (diff.upsertSteps.length > 0) {
    check(await supabase.from('steps').upsert(diff.upsertSteps.map(stepToRow)))
  }
  if (diff.deleteStepIds.length > 0) {
    check(await supabase.from('steps').delete().in('id', diff.deleteStepIds))
  }
  if (diff.deleteAssignmentIds.length > 0) {
    check(
      await supabase.from('assignments').delete().in('id', diff.deleteAssignmentIds)
    )
  }
}
