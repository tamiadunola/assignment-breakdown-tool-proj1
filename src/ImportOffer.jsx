// Shown once per account, after logging in, when this browser has guest
// assignments. Nothing is imported unless the person clicks Import.
function ImportOffer({ count, onImport, onSkip }) {
  return (
    <section className="import-offer" aria-label="Import from this browser">
      <h2>Bring your assignments with you?</h2>
      <p>
        This browser has {count} assignment{count === 1 ? '' : 's'} you made as a
        guest. Import {count === 1 ? 'it' : 'them'} into your account so{' '}
        {count === 1 ? 'it follows' : 'they follow'} you to other devices?
      </p>
      <p className="import-note">
        Anything you already have with the same name and deadline is skipped. The
        copy in this browser stays as it is.
      </p>
      <div className="import-actions">
        <button type="button" onClick={onImport}>
          Import {count} assignment{count === 1 ? '' : 's'}
        </button>
        <button type="button" className="secondary" onClick={onSkip}>
          Don’t import
        </button>
      </div>
    </section>
  )
}

export default ImportOffer
