import React, { useRef } from 'react';

function GoogleSection({ user, config, actions }) {
  if (!config.googleClientId) return null;
  const lanAddress = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)\d+\.\d+\.\d+$/.test(location.hostname);
  const localBridge = location.origin !== 'http://localhost:5173' && ['localhost', '127.0.0.1'].includes(location.hostname);
  return <div className="pv-account__google">
    <span>{user ? user.googleLinked ? 'Google sign-in connected' : 'Connect Google sign-in to this account' : 'or continue with Google'}</span>
    {(!user || !user.googleLinked) && (lanAddress
      ? <p>Use email sign-in on this local network. Google sign-in needs an authorized site address.</p>
      : localBridge
        ? <button type="button" className="btn btn--ghost" onClick={actions.googleBridge}>{user ? 'Link with Google' : 'Sign in with Google'}</button>
        : <div id="pv-google-button" />)}
  </div>;
}

function SignedOut({ mode, config, actions }) {
  const heading = mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Recover password' : mode === 'reset' ? 'New password' : mode === 'verify' ? 'Verify email' : mode === 'transfer' ? 'Finishing Google sign-in' : 'Sign in';
  return <><h3>{heading}</h3>
    {!['verify', 'transfer'].includes(mode) ? <form id="pv-account-form" className="pv-account__form" onSubmit={actions.submit}>
      {mode === 'register' && <label className="pv-account__field"><span>Display name</span><input name="name" type="text" minLength="2" maxLength="80" autoComplete="name" required /></label>}
      {mode !== 'reset' && <label className="pv-account__field"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>}
      {mode !== 'forgot' && <label className="pv-account__field"><span>Password</span><input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? undefined : 12} required /></label>}
      <button className="btn btn--lime btn--wide" type="submit" disabled={mode === 'register' && !config.emailRegistration}>{mode === 'register' ? 'Sign up' : mode === 'forgot' ? 'Send reset link' : mode === 'reset' ? 'Reset password' : 'Sign in'}</button>
    </form> : <p>Please wait…</p>}
    <div className="pv-account__links">{mode === 'login' ? <><button className="btn btn--ghost btn--sm" onClick={() => actions.setMode('register')}>Sign up</button><button className="btn btn--ghost btn--sm" onClick={() => actions.setMode('forgot')}>Forgot password?</button></> : <button className="btn btn--ghost btn--sm" onClick={() => actions.setMode('login')}>Back to sign in</button>}</div>
    {mode === 'register' && !config.emailRegistration && <p className="pv-account__hint">Email registration is unavailable until the API email sender is configured.</p>}
    {!['reset', 'verify', 'transfer'].includes(mode) && <GoogleSection config={config} actions={actions} />}
  </>;
}

function ProjectRow({ project, actions }) {
  return <div className="pv-account__project-row"><button type="button" className="btn btn--ghost pv-account__project" onClick={() => actions.openProject(project)}><strong>{project.title}</strong><small>{project.frames} frame{project.frames === 1 ? '' : 's'} · {project.gridSize} × {project.gridSize}</small></button><button type="button" className="btn btn--ghost pv-account__project-delete" title="Delete from cloud" aria-label={`Delete ${project.title} from cloud`} onClick={() => actions.deleteProject(project)}>×</button></div>;
}

function SignedIn({ user, config, galleryOnly, projects, selectedId, title, importDraft, recoveries, actions }) {
  const fileRef = useRef(null);
  return <><h3>Your account</h3><p className="pv-account__identity"><strong>{user.displayName}</strong><span>{user.email}</span></p>
    {!galleryOnly && <>
      <label className="pv-account__field"><span>Project title</span><input key={selectedId || 'new'} id="pv-project-title" maxLength="120" defaultValue={title} onInput={event => actions.setTitle(event.target.value)} /></label>
      <div className="pv-account__actions"><button className="btn btn--lime" id="pv-cloud-save" onClick={actions.saveCloud}>{selectedId ? 'Save changes to cloud' : 'Save to cloud'}</button><button className="btn btn--ghost" id="pv-cloud-new" onClick={actions.saveAsNew}>Save as new</button></div>
      <h3>Bring an older project</h3><div className="pv-account__actions"><button className="btn btn--ghost" type="button" id="pv-import-pick" onClick={() => fileRef.current?.click()}>Choose project .json</button><input ref={fileRef} id="pv-import-file" type="file" accept=".json,application/json" hidden onChange={event => actions.importFile(event.target.files?.[0])} /></div>
      {importDraft && <div id="pv-import-preview" className="pv-account__identity"><span>{importDraft.frames} frame{importDraft.frames === 1 ? '' : 's'} · {importDraft.gridSize} × {importDraft.gridSize} · Replay {importDraft.history ? 'included' : 'unavailable'}</span><input defaultValue={importDraft.title} maxLength="120" aria-label="Imported project title" onInput={event => actions.setImportTitle(event.target.value)} /><button type="button" className="btn btn--lime" onClick={actions.confirmImport}>Import to cloud</button></div>}
      <h3 id="pv-project-heading">Your cloud projects <span className="pv-account__count" id="pv-project-count">({projects.length})</span></h3>
      <div id="pv-project-list" className={`pv-account__list${projects.length > 3 ? ' is-scrollable' : ''}`} role="region" aria-labelledby="pv-project-heading" tabIndex={projects.length > 3 ? 0 : undefined}>{projects.length ? projects.map(project => <ProjectRow project={project} actions={actions} key={project.id} />) : 'No cloud projects yet.'}</div>
      <h3 id="pv-recovery-heading">Local recovery copies <span className="pv-account__count" id="pv-recovery-count">({recoveries.length})</span></h3>
      <div id="pv-recovery-list" className={`pv-account__list${recoveries.length > 3 ? ' is-scrollable' : ''}`} role="region" aria-labelledby="pv-recovery-heading" tabIndex={recoveries.length > 3 ? 0 : undefined}>{recoveries.length ? recoveries.map(copy => <button key={copy.slot} type="button" className="btn btn--ghost pv-account__project" onClick={() => actions.restoreBackup(copy)}><strong>Restore {copy.frames} frame{copy.frames === 1 ? '' : 's'} · {copy.gridSize} × {copy.gridSize}</strong><small>{copy.savedAt ? new Date(copy.savedAt).toLocaleString() : 'Earlier local copy'}</small></button>) : 'No recovery copies yet. Opening a cloud project creates one here.'}</div>
    </>}
    <div className="pv-account__actions"><button className="btn btn--cyan" id="pv-open-profile" onClick={actions.profile}>View my profile</button><button className="btn btn--ghost" id="pv-password-email" onClick={actions.passwordEmail}>Set or reset password</button><button className="btn btn--danger" id="pv-logout" onClick={actions.logout}>Sign out</button></div>
    <GoogleSection user={user} config={config} actions={actions} />
  </>;
}

export default function AccountContent({ user, mode, config, galleryOnly, projects, selectedId, title, importDraft, recoveries, actions }) {
  return user ? <SignedIn user={user} config={config} galleryOnly={galleryOnly} projects={projects} selectedId={selectedId} title={title} importDraft={importDraft} recoveries={recoveries} actions={actions} /> : <SignedOut mode={mode} config={config} actions={actions} />;
}
