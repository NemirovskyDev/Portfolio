import { toolIcon } from '../../lib/toolIcons'

/** Decorative mark before a tool's name. The name next to it already says what the tool is, so the icon is hidden from screen readers. */
export function SkillIcon({ groupId, id }: { groupId: string; id: string }) {
  const icon = toolIcon(groupId, id)
  return (
    <svg className={`skill-icon skill-icon--${icon.kind}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {icon.kind === 'brand' ? (
        <path d={icon.path} fill="currentColor" />
      ) : (
        <path d={icon.path} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}
