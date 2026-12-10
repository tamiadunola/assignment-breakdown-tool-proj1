// Converts between the app's objects and the database's rows.
// App:      { id, name, description, deadline, subtasks: [{ id, text, done, doBy }] }
// Database: assignments(id, name, description, deadline)
//           steps(id, assignment_id, text, done, do_by, position)

export function assignmentToRow(a) {
  return {
    id: a.id,
    name: a.name,
    description: a.description ?? '',
    deadline: a.deadline,
  }
}

// `step` is one of the flattened steps from diffAssignments.
export function stepToRow(step) {
  return {
    id: step.id,
    assignment_id: step.assignmentId,
    text: step.text,
    done: step.done,
    do_by: step.doBy,
    position: step.position,
  }
}

export function rowsToAssignments(assignmentRows, stepRows) {
  const stepsByAssignment = new Map()
  for (const row of [...stepRows].sort((x, y) => x.position - y.position)) {
    const list = stepsByAssignment.get(row.assignment_id) ?? []
    list.push({
      id: row.id,
      text: row.text,
      done: row.done,
      ...(row.do_by ? { doBy: row.do_by } : {}),
    })
    stepsByAssignment.set(row.assignment_id, list)
  }
  return assignmentRows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    deadline: row.deadline,
    subtasks: stepsByAssignment.get(row.id) ?? [],
  }))
}
