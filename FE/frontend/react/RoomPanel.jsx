import React, { useState } from 'react';

const Btn = ({ children, className = 'btn--ghost', busy, ...props }) => <button type="button" className={`btn ${className}`} disabled={busy} {...props}>{children}</button>;

export default function RoomPanel({ view, actions }) {
  const [inviteCount, setInviteCount] = useState(1);
  const { room, rooms, foreignSource, canvasGridSize, sequence, connectionState, onlineMembers, presenceUnavailable, insights, ownershipEnabled,
    activityFilter, activityRows, nextActivityBefore, versions, versionDraft,
    inviteCode, inviteRole, inviteMaxUses, inviteId, invitations, inviteUrl, joinCodeFromLink, busy, hasPendingChanges } = view;
  if (!room) return foreignSource ? <>
    <h3>Room open in another editor</h3>
    <p className="pv-room__hint">Return to the editor page where you joined the room before opening another. Your local canvas on this page is safe.</p>
    <a className="btn btn--cyan" href={foreignSource}>Return to room</a>
  </> : <>
    <h3>Collaborate</h3>
    <p className="pv-room__hint">Create a room from this canvas or join with an invite code.</p>
    <form id="pv-room-create" className="pv-account__form" onSubmit={event => { event.preventDefault(); const fields = new FormData(event.currentTarget); actions.create(fields.get('title'), Number(fields.get('gridSize'))); }}>
      <label className="pv-account__field"><span>Room title</span><input name="title" maxLength="120" defaultValue="Shared artwork" required /></label>
      <label className="pv-account__field"><span>Room grid size</span><select key={canvasGridSize} name="gridSize" defaultValue={canvasGridSize} aria-label="Room grid size">{[16, 32, 64, 128].map(size => <option key={size} value={size}>{size} × {size}</option>)}</select></label>
      <p className="pv-room__hint">The Room uses this size for everyone. Smaller grids crop pixels from the right and bottom; your private canvas stays as it is.</p>
      <button className="btn btn--lime" type="submit" disabled={busy}>Create room</button>
    </form>
    <form id="pv-room-join" className="pv-account__form" onSubmit={event => { event.preventDefault(); actions.join(String(new FormData(event.currentTarget).get('code') || '').trim()); }}>
      <label className="pv-account__field"><span>Invitation code</span><input name="code" autoComplete="off" defaultValue={joinCodeFromLink || ''} required /></label>
      <button className="btn btn--ghost" type="submit" disabled={busy}>Join room</button>
    </form>
    <h3>Your rooms</h3><div id="pv-room-list" className="pv-account__list">
      {rooms.length ? rooms.map(entry => <Btn key={entry.id} className="btn--ghost pv-room__item" busy={busy} onClick={() => actions.open(entry.id)}>{entry.title} · {entry.role} · {entry.gridSize} × {entry.gridSize}</Btn>) : 'No rooms yet.'}
    </div>
  </>;
  return <>
    <h3 id="pv-room-title">{room.title}</h3>
    <p id="pv-room-details" className="pv-room__hint">{room.role.toUpperCase()} · {room.members.length} people · change {sequence}{room.role === 'viewer' ? ' · read only' : ''}</p>
    <p id="pv-room-connection" className="pv-room__connection" role="status">{connectionState || 'Connecting'} · {presenceUnavailable ? 'online status unavailable' : `${onlineMembers.length} online`}</p>
    <div id="pv-room-online" className="pv-room__online" aria-label="Artists online now">
      {onlineMembers.length ? onlineMembers.map(person => <span key={person.userId} className={`pv-room__online-person${person.drawing ? ' is-drawing' : ''}`}>
        {room.members.find(item => item.userId === person.userId)?.displayName || 'Artist'}{person.drawing ? ' · drawing' : ''}
      </span>) : presenceUnavailable ? 'Online status is temporarily unavailable.' : 'Checking who is online…'}
    </div>
    <div className="pv-account__actions" id="pv-room-actions">
      <Btn busy={busy} onClick={actions.refresh}>Refresh</Btn>
      <Btn busy={busy} className="btn--cyan" onClick={actions.replay}>Shared replay</Btn>
      {room.role !== 'viewer' && <Btn busy={busy || hasPendingChanges} onClick={actions.undo}>Undo my last stroke</Btn>}
      <Btn busy={busy} className="btn--danger" onClick={actions.leave}>{room.role === 'owner' ? 'End room for everyone' : 'Leave room'}</Btn>
    </div>
    <h3>Contributions</h3><p className="pv-room__note">Accepted changes count every applied cell event, including undo and restore. Visible pixels count the cells currently attributed to each person across all frames. Starting artwork is separate.</p>
    <div id="pv-room-stats" className="pv-room__stats">{!insights || insights.latestSeq !== sequence ? 'Loading contribution totals…' : <>
      {insights.people.map(person => <div key={person.userId} className="pv-room__stat"><i className="pv-room__swatch" style={{ background: actions.personColor(person.userId) }} /><span>{person.displayName}</span><strong>{person.acceptedChanges} accepted</strong><strong>{person.visiblePixels} visible</strong></div>)}
      <p className="pv-room__note">{insights.startingPixels} pixels from the starting artwork are unattributed.</p>
    </>}</div>
    <label className="pv-room__control"><input type="checkbox" id="pv-room-overlay" checked={ownershipEnabled} onChange={event => actions.overlay(event.target.checked)} /> Show contributor marks on the canvas</label>
    {ownershipEnabled && <p className="pv-room__note">Each artist has a different bordered corner mark. The rest of each pixel keeps its painted colour.</p>}
    <h3>Activity</h3><label className="pv-room__control">Show <select id="pv-room-filter" aria-label="Filter room activity by person" value={activityFilter} onChange={event => actions.filter(event.target.value)}>
      <option value="">Everyone</option>{(insights?.people || []).map(person => <option key={person.userId} value={person.userId}>{person.displayName}</option>)}
    </select></label>
    <div id="pv-room-activity" className="pv-room__activity">{activityRows.length ? activityRows.map((item, index) => <div className="pv-room__entry" key={`${item.startSeq}-${index}`}><span>
      {item.displayName} · {item.kind} · {item.changes} changes · frame {item.frameNumbers.join(', ')} · #{item.startSeq}{item.undo?.skipped ? ` · ${item.undo.reverted}/${item.undo.attempted} reverted; ${item.undo.skipped} protected` : ''}
    </span></div>) : insights ? 'No changes yet.' : 'Loading activity…'}</div>
    <div id="pv-room-more">{nextActivityBefore && <Btn busy={busy} onClick={actions.more}>Older activity</Btn>}</div>
    <h3>Versions</h3><p className="pv-room__note">A restore adds a new change to the room history. Only the owner can restore.</p>
    <div id="pv-room-create-version">{room.role !== 'viewer' && <form id="pv-room-version-form" className="pv-room__control" onSubmit={event => { event.preventDefault(); actions.saveVersion(new FormData(event.currentTarget).get('label')); }}>
      <input name="label" maxLength="80" placeholder="Version name" required aria-label="Version name" value={versionDraft} onChange={event => actions.versionDraft(event.target.value)} /><button className="btn btn--lime" type="submit" disabled={busy}>Save version</button>
    </form>}</div>
    <div id="pv-room-versions" className="pv-room__versions">{versions ? versions.map(version => <div className="pv-room__entry" key={version.id}><span>{version.label} · change {version.seq}</span>
      {room.role === 'owner' && <><Btn busy={busy} className="btn--ghost btn--sm" onClick={() => actions.restore(version.id)}>Restore as new version</Btn><Btn busy={busy} className="btn--sun btn--sm" onClick={() => actions.publish(version)}>Publish version</Btn></>}
    </div>) : 'Loading versions…'}</div>
    <h3>People in this room</h3><div id="pv-room-members" className="pv-room__members">{room.members.map(member => <div className="pv-room__member" key={member.userId}><span>{member.displayName} · {member.role}</span>
      {room.role === 'owner' && member.role !== 'owner' && <><select aria-label={`Role for ${member.displayName}`} value={member.role} disabled={busy} onChange={event => actions.role(member.userId, event.target.value)}><option value="editor">editor</option><option value="viewer">viewer</option></select><Btn busy={busy} className="btn--danger btn--sm" onClick={() => actions.remove(member.userId)}>Remove</Btn></>}
    </div>)}</div>
    <div id="pv-room-invite">{room.role === 'owner' && <><h3>Invite people</h3>
      <label className="pv-account__field"><span>How many people can join with this link? (1–20)</span><input id="pv-invite-count" type="number" min="1" max="20" step="1" value={inviteCount} onChange={event => setInviteCount(event.target.value)} /></label>
      <div className="pv-account__actions"><Btn busy={busy || !Number.isInteger(Number(inviteCount)) || Number(inviteCount) < 1 || Number(inviteCount) > 20} className="btn--lime" id="pv-invite-editor" onClick={() => actions.invite('editor', Number(inviteCount))}>Invite editors</Btn><Btn busy={busy || !Number.isInteger(Number(inviteCount)) || Number(inviteCount) < 1 || Number(inviteCount) > 20} id="pv-invite-viewer" onClick={() => actions.invite('viewer', Number(inviteCount))}>Invite viewers</Btn></div>
      {inviteCode && <div className="pv-room__invitation"><p className="pv-room__hint">{inviteRole === 'viewer' ? 'Viewer' : 'Editor'} invitation · {inviteMaxUses === 1 ? 'one person' : `up to ${inviteMaxUses} people`} · expires in 7 days</p><label className="pv-account__field"><span>Invitation code</span><input id="pv-invite-code" value={inviteCode} readOnly /></label><div className="pv-account__field"><span>Invitation link</span><a id="pv-invite-link" href={inviteUrl} target="_blank" rel="noopener noreferrer">{inviteUrl}</a></div><Btn busy={busy} className="btn--cyan" id="pv-share-invite" onClick={actions.shareInvite}>Share link + code</Btn></div>}
      {invitations.length > 0 && <><h3>Active invitations</h3><div id="pv-room-invitations" className="pv-room__members">{invitations.map(invitation => <div className="pv-room__member" key={invitation.id}><span>{invitation.role} · {invitation.uses}/{invitation.maxUses} joined{invitation.id === inviteId ? ' · current link' : ''}</span><Btn busy={busy} className="btn--danger btn--sm" onClick={() => actions.revokeInvite(invitation.id)}>Revoke</Btn></div>)}</div></>}
    </>}</div>
  </>;
}
